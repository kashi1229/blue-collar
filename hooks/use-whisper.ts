'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

// ─── Types ──────────────────────────────────────────────

type WhisperModel = 'tiny' | 'base' | 'small' | 'medium';
type WhisperDevice = 'webgpu' | 'wasm';
type WhisperLanguage = 'en' | 'ur';

interface UseWhisperOptions {
  model?: WhisperModel;
  language?: WhisperLanguage;
}

interface UseWhisperReturn {
  isModelLoaded: boolean;
  isLoadingModel: boolean;
  loadProgress: number;
  device: WhisperDevice | null;
  transcribe: (audioBlob: Blob) => Promise<string>;
  error: string | null;
  preload: () => Promise<void>;
}

// ─── Model Config ───────────────────────────────────────

const MODEL_MAP: Record<WhisperModel, string> = {
  tiny: 'onnx-community/whisper-tiny',
  base: 'onnx-community/whisper-base',
  small: 'onnx-community/whisper-small',
  medium: 'onnx-community/whisper-medium',
};

// Default to 'base' — best speed/accuracy tradeoff for production
const DEFAULT_MODEL: WhisperModel = 'base';
const DEFAULT_LANGUAGE: WhisperLanguage = 'en';

// ─── WebGPU Detection ──────────────────────────────────
// Checks if WebGPU is available AND supports fp16.
// Some adapters have WebGPU but lack fp16 support.

async function detectWebGPUWithFP16(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gpu = (navigator as any).gpu;
  if (!gpu) return false;
  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) return false;
    // Check if adapter explicitly supports fp16 via shader-f16 feature
    if (adapter.features) {
      return adapter.features.has('shader-f16');
    }
    // If features API not available, assume no fp16 support (safer)
    return false;
  } catch {
    return false;
  }
}

// ─── Singleton Transcriber ──────────────────────────────

let transcriberInstance: ((audio: Float32Array, options: Record<string, unknown>) => Promise<{ text: string }>) | null = null;
let currentModelKey: string | null = null;
let preloadPromise: Promise<void> | null = null;
let resolvedDevice: WhisperDevice | null = null;

async function initializeTranscriber(
  modelId: string,
  language: WhisperLanguage,
  onProgress?: (progress: number) => void,
): Promise<typeof transcriberInstance> {
  const cacheKey = `${modelId}:${language}`;
  if (transcriberInstance && currentModelKey === cacheKey) {
    return transcriberInstance;
  }

  const { pipeline } = await import('@huggingface/transformers');

  const progressCb = onProgress ? (progress: { status: string; progress?: number }) => {
    if (progress.status === 'progress' && typeof progress.progress === 'number') {
      onProgress(progress.progress);
    }
  } : undefined;

  // Try WebGPU with fp16 first, fall back to WASM fp32
  const hasWebGPUFP16 = await detectWebGPUWithFP16();

  if (hasWebGPUFP16) {
    try {
      const pipe = await pipeline(
        'automatic-speech-recognition',
        modelId,
        {
          device: 'webgpu',
          dtype: 'fp16',
          progress_callback: progressCb,
        },
      );
      transcriberInstance = pipe as typeof transcriberInstance;
      currentModelKey = cacheKey;
      resolvedDevice = 'webgpu';
      return transcriberInstance;
    } catch (err) {
      console.warn('[Whisper] WebGPU fp16 failed, falling back to WASM:', err);
      // Fall through to WASM
    }
  }

  // WASM fallback (always works)
  const pipe = await pipeline(
    'automatic-speech-recognition',
    modelId,
    {
      dtype: 'fp32',
      progress_callback: progressCb,
    },
  );

  transcriberInstance = pipe as typeof transcriberInstance;
  currentModelKey = cacheKey;
  resolvedDevice = 'wasm';
  return transcriberInstance;
}

// ─── Audio Conversion ───────────────────────────────────
// Convert any audio format to 16kHz mono Float32Array

async function convertAudioToFloat32(blob: Blob): Promise<Float32Array> {
  const audioContext = new AudioContext({ sampleRate: 16000 });
  const arrayBuffer = await blob.arrayBuffer();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
  const channelData = audioBuffer.getChannelData(0);
  await audioContext.close();
  return channelData;
}

// ─── Preload (call on app mount) ────────────────────────
// Starts downloading the model in the background so the first
// transcription is fast.

export function preloadWhisperModel(
  model: WhisperModel = DEFAULT_MODEL,
  language: WhisperLanguage = DEFAULT_LANGUAGE,
): Promise<void> {
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    try {
      const modelId = MODEL_MAP[model];
      await initializeTranscriber(modelId, language);
      console.log(`[Whisper] Model preloaded: ${model} on ${resolvedDevice}`);
    } catch (err) {
      console.warn('[Whisper] Preload failed (will retry on first transcription):', err);
      preloadPromise = null; // Allow retry
    }
  })();

  return preloadPromise;
}

// ─── Standalone Function ────────────────────────────────

export async function transcribeWithLocalWhisper(
  audioBlob: Blob,
  options: UseWhisperOptions = {},
): Promise<string> {
  const { model = DEFAULT_MODEL, language = DEFAULT_LANGUAGE } = options;
  const modelId = MODEL_MAP[model];

  // Retry logic: try up to 2 times
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const pipe = await initializeTranscriber(modelId, language);
      if (!pipe) throw new Error('Failed to initialize Whisper');

      const audioData = await convertAudioToFloat32(audioBlob);

      const result = await pipe(audioData, {
        language: language === 'ur' ? 'urdu' : 'english',
        return_timestamps: false,
      });

      return result.text || '';
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Transcription failed';
      console.warn(`[Whisper] Transcription attempt ${attempt + 1} failed:`, message);

      // Reset singleton on failure so next call re-initializes
      transcriberInstance = null;
      currentModelKey = null;

      if (attempt === 0) {
        // Wait briefly before retry
        await new Promise(r => setTimeout(r, 500));
        continue;
      }

      throw new Error(`Transcription failed: ${message}`);
    }
  }

  return '';
}

// ─── Hook ───────────────────────────────────────────────

export function useWhisper(options: UseWhisperOptions = {}): UseWhisperReturn {
  const { model = DEFAULT_MODEL, language = DEFAULT_LANGUAGE } = options;

  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [device, setDevice] = useState<WhisperDevice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);

  const modelId = MODEL_MAP[model];

  // Check if already preloaded
  useEffect(() => {
    if (transcriberInstance && currentModelKey === `${modelId}:${language}`) {
      setIsModelLoaded(true);
      setDevice(resolvedDevice);
    }
  }, [modelId, language]);

  const preload = useCallback(async () => {
    if (transcriberInstance && currentModelKey === `${modelId}:${language}`) {
      setIsModelLoaded(true);
      return;
    }
    if (loadingRef.current) return;

    loadingRef.current = true;
    setIsLoadingModel(true);
    setLoadProgress(0);
    setError(null);

    try {
      await initializeTranscriber(modelId, language, (progress) => {
        setLoadProgress(progress);
      });
      setIsModelLoaded(true);
      setDevice(resolvedDevice);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load model';
      console.error('[Whisper] Load error:', message);
      setError(message);
    } finally {
      setIsLoadingModel(false);
      loadingRef.current = false;
    }
  }, [modelId, language]);

  const transcribe = useCallback(async (audioBlob: Blob): Promise<string> => {
    setError(null);

    try {
      // Lazy-load if not preloaded
      if (!transcriberInstance || currentModelKey !== `${modelId}:${language}`) {
        if (loadingRef.current) return '';
        loadingRef.current = true;

        setIsLoadingModel(true);
        setLoadProgress(0);

        await initializeTranscriber(modelId, language, (progress) => {
          setLoadProgress(progress);
        });

        setIsLoadingModel(false);
        setIsModelLoaded(true);
        setDevice(resolvedDevice);
        loadingRef.current = false;
      }

      const audioData = await convertAudioToFloat32(audioBlob);

      const pipe = transcriberInstance;
      if (!pipe) throw new Error('Whisper not initialized');

      const result = await pipe(audioData, {
        language: language === 'ur' ? 'urdu' : 'english',
        return_timestamps: false,
      });

      return result.text || '';
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Transcription failed';
      console.error('[Whisper] Transcription error:', message);
      setError(message);

      // Reset for retry on next call
      transcriberInstance = null;
      currentModelKey = null;

      return '';
    }
  }, [modelId, language]);

  return {
    isModelLoaded,
    isLoadingModel,
    loadProgress,
    device,
    transcribe,
    error,
    preload,
  };
}
