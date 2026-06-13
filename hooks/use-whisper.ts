'use client';

import { useState, useRef, useCallback } from 'react';

// ─── Types ──────────────────────────────────────────────

type WhisperModel = 'tiny' | 'base' | 'small' | 'medium';

interface UseWhisperOptions {
  model?: WhisperModel;
  language?: string;
}

interface UseWhisperReturn {
  isModelLoaded: boolean;
  isLoadingModel: boolean;
  loadProgress: number;
  transcribe: (audioBlob: Blob) => Promise<string>;
  error: string | null;
}

// ─── Model Mapping ──────────────────────────────────────
// Maps short names to Hugging Face model IDs

const MODEL_MAP: Record<WhisperModel, string> = {
  tiny: 'onnx-community/whisper-tiny',
  base: 'onnx-community/whisper-base',
  small: 'onnx-community/whisper-small',
  medium: 'onnx-community/whisper-medium',
};

// ─── Singleton Transcriber ──────────────────────────────
// Keep one pipeline instance alive for reuse

let transcriberInstance: unknown = null;
let currentModelId: string | null = null;

async function getTranscriber(
  modelId: string,
): Promise<unknown> {
  if (transcriberInstance && currentModelId === modelId) {
    return transcriberInstance;
  }

  const { pipeline } = await import('@huggingface/transformers');

  const pipe = await pipeline(
    'automatic-speech-recognition',
    modelId,
    {
      // Use WASM by default (WebGPU if available)
      dtype: 'fp32',
    },
  );

  transcriberInstance = pipe;
  currentModelId = modelId;

  return pipe;
}

// ─── Audio Conversion ───────────────────────────────────
// Convert any audio format to the format Whisper expects:
// 16kHz mono Float32Array

async function convertAudioToFloat32(blob: Blob): Promise<Float32Array> {
  const audioContext = new AudioContext({ sampleRate: 16000 });
  const arrayBuffer = await blob.arrayBuffer();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

  // Get mono channel
  const channelData = audioBuffer.getChannelData(0);

  await audioContext.close();

  return channelData;
}

// ─── Standalone Function ────────────────────────────────
// Can be called from anywhere (e.g., useVoice hook) without the React hook.

export async function transcribeWithLocalWhisper(
  audioBlob: Blob,
  options: UseWhisperOptions = {},
): Promise<string> {
  const { model = 'small', language = 'en' } = options;
  const modelId = MODEL_MAP[model];

  try {
    const pipe = await getTranscriber(modelId);
    const audioData = await convertAudioToFloat32(audioBlob);

    const transcribe = pipe as {
      (audio: Float32Array, options: Record<string, unknown>): Promise<{ text: string }>;
    };

    const result = await transcribe(audioData, {
      language,
      return_timestamps: false,
    });

    return result.text || '';
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Transcription failed';
    console.error('Local Whisper error:', message);
    throw new Error(`Local transcription failed: ${message}`);
  }
}

// ─── Hook ───────────────────────────────────────────────

export function useWhisper(options: UseWhisperOptions = {}): UseWhisperReturn {
  const { model = 'small', language = 'en' } = options;

  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const loadingRef = useRef(false);

  const modelId = MODEL_MAP[model];

  const transcribe = useCallback(async (audioBlob: Blob): Promise<string> => {
    setError(null);

    try {
      // Lazy-load the model on first transcription
      if (!transcriberInstance || currentModelId !== modelId) {
        if (loadingRef.current) return '';
        loadingRef.current = true;

        setIsLoadingModel(true);
        setLoadProgress(0);

        await getTranscriber(modelId);

        setIsLoadingModel(false);
        setIsModelLoaded(true);
        loadingRef.current = false;
      }

      // Convert audio to Float32Array
      const audioData = await convertAudioToFloat32(audioBlob);

      // Run transcription
      const pipe = transcriberInstance as {
        (audio: Float32Array, options: Record<string, unknown>): Promise<{ text: string }>;
      };

      const result = await pipe(audioData, {
        language,
        return_timestamps: false,
      });

      return result.text || '';
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Transcription failed';
      console.error('Whisper transcription error:', message);
      setError(message);
      return '';
    }
  }, [modelId, language]);

  return {
    isModelLoaded,
    isLoadingModel,
    loadProgress,
    transcribe,
    error,
  };
}
