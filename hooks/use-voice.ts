'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { transcribeWithLocalWhisper } from '@/hooks/use-whisper';
import type { VoiceRecording } from '@/types';

// ─── Web Speech API Types (for live interim display only) ─

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  readonly isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event & { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

// ─── Hook Interface ──────────────────────────────────────

interface UseVoiceReturn {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  audioLevel: number;
  frequencyData: number[];
  transcript: string;
  interimTranscript: string;
  isSpeechSupported: boolean;
  isTranscribing: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<VoiceRecording | null>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  cancelRecording: () => void;
  transcribeWithWhisper: (audioBlob: Blob) => Promise<string>;
  error: string | null;
  mediaStream: MediaStream | null;
}

// ─── Hook Implementation ─────────────────────────────────

export function useVoice(): UseVoiceReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [frequencyData, setFrequencyData] = useState<number[]>(new Array(12).fill(0));
  const [error, setError] = useState<string | null>(null);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const finalTranscriptRef = useRef('');

  // Web Speech API is used ONLY for live interim transcript display during recording.
  // Final transcription always uses local Whisper.
  const isSpeechSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const updateAudioLevel = useCallback(() => {
    if (!analyserRef.current) return;
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
    setAudioLevel(average / 255);

    const binCount = dataArray.length;
    const bars: number[] = [];
    for (let i = 0; i < 12; i++) {
      const startIndex = Math.floor((i / 12) * binCount);
      const endIndex = Math.floor(((i + 1) / 12) * binCount);
      let sum = 0;
      for (let j = startIndex; j < endIndex; j++) {
        sum += dataArray[j];
      }
      bars.push(sum / ((endIndex - startIndex) * 255));
    }
    setFrequencyData(bars);

    animationRef.current = requestAnimationFrame(updateAudioLevel);
  }, []);

  // ─── Web Speech API: Live interim display only ──────────
  // This is a bonus — if it works, user sees live text while recording.
  // If it fails, no problem — Whisper handles the real transcription.

  const startSpeechRecognition = useCallback(() => {
    if (!isSpeechSupported) return;

    try {
      const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognitionClass();

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0].transcript;

          if (result.isFinal) {
            final += text;
          } else {
            interim += text;
          }
        }

        if (final) {
          finalTranscriptRef.current += final;
          setTranscript(finalTranscriptRef.current);
        }

        setInterimTranscript(interim);
      };

      // Silently handle errors — we don't depend on this
      recognition.onerror = () => {
        // Silently ignore — Whisper is the real transcription engine
      };

      recognition.onend = () => {
        // Restart if still recording (best effort)
        if (recognitionRef.current && isRecording) {
          try {
            recognition.start();
          } catch {
            // Already started or not supported — ignore
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      // Web Speech API not available — Whisper will handle everything
    }
  }, [isSpeechSupported, isRecording]);

  const stopSpeechRecognition = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setInterimTranscript('');
  }, []);

  // ─── Media Recording ───────────────────────────────────

  const startRecording = useCallback(async () => {
    try {
      setError(null);
      finalTranscriptRef.current = '';
      setTranscript('');
      setInterimTranscript('');

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      setMediaStream(stream);

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm',
      });

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setDuration(0);

      timerRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);

      updateAudioLevel();

      // Start Web Speech API for live interim display (best effort)
      startSpeechRecognition();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('NotAllowedError') || msg.includes('Permission')) {
        setError('Microphone access denied. Please allow microphone access in your browser settings.');
      }
      console.error('Recording error:', err);
    }
  }, [updateAudioLevel, startSpeechRecognition]);

  const stopRecording = useCallback(async (): Promise<VoiceRecording | null> => {
    stopSpeechRecognition();

    return new Promise((resolve) => {
      if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
        resolve(null);
        return;
      }

      const recorder = mediaRecorderRef.current;

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        const recording: VoiceRecording = {
          blob,
          duration,
          mimeType: recorder.mimeType,
        };
        resolve(recording);
      };

      recorder.stop();

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }

      mediaStream?.getTracks().forEach(track => track.stop());

      setIsRecording(false);
      setIsPaused(false);
      setAudioLevel(0);
      setMediaStream(null);
      analyserRef.current = null;
    });
  }, [duration, mediaStream, stopSpeechRecognition]);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'paused') {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
      updateAudioLevel();
      startSpeechRecognition();
    }
  }, [updateAudioLevel, startSpeechRecognition]);

  const cancelRecording = useCallback(() => {
    stopSpeechRecognition();

    if (mediaRecorderRef.current?.state !== 'inactive') {
      mediaRecorderRef.current?.stop();
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    mediaStream?.getTracks().forEach(track => track.stop());

    setIsRecording(false);
    setIsPaused(false);
    setDuration(0);
    setAudioLevel(0);
    setMediaStream(null);
    setTranscript('');
    setInterimTranscript('');
    finalTranscriptRef.current = '';
    chunksRef.current = [];
    analyserRef.current = null;
  }, [mediaStream, stopSpeechRecognition]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }
    };
  }, []);

  // Local Whisper: primary transcription engine
  const transcribeWithWhisper = useCallback(async (audioBlob: Blob): Promise<string> => {
    setIsTranscribing(true);
    try {
      const result = await transcribeWithLocalWhisper(audioBlob, { model: 'base', language: 'en' });
      return result;
    } catch (err) {
      console.error('[useVoice] Whisper failed:', err);
      return '';
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  return {
    isRecording,
    isPaused,
    duration,
    audioLevel,
    frequencyData,
    transcript,
    interimTranscript,
    isSpeechSupported,
    isTranscribing,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    cancelRecording,
    transcribeWithWhisper,
    error,
    mediaStream,
  };
}
