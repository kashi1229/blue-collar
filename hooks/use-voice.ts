'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { transcribeWithLocalWhisper } from '@/hooks/use-whisper';
import type { VoiceRecording } from '@/types';

// ─── Web Speech API Types ────────────────────────────────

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

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const finalTranscriptRef = useRef('');
  const speechFailedRef = useRef(false);

  // Check browser support for speech recognition
  const isSpeechSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const updateAudioLevel = useCallback(() => {
    if (!analyserRef.current) return;
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
    setAudioLevel(average / 255);

    // Sample 12 evenly-spaced frequency bins for the waveform bars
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

  // ─── Speech Recognition ────────────────────────────────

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

      recognition.onerror = (event: Event & { error: string }) => {
        const err = event.error;

        // 'no-speech' and 'aborted' are expected — not real errors
        if (err === 'no-speech' || err === 'aborted') return;

        // Network error: Google speech servers unreachable (firewall, region, offline)
        if (err === 'network') {
          console.warn('Speech recognition: network error — Google servers unreachable. Will fall back to local Whisper.');
          speechFailedRef.current = true;
          setError('Speech recognition unavailable (network). Recording still works — transcription will use local processing.');
          return;
        }

        // 'not-allowed': microphone permission denied
        if (err === 'not-allowed') {
          setError('Microphone access denied. Please allow microphone access in your browser settings.');
          speechFailedRef.current = true;
          return;
        }

        // 'audio-capture': no microphone found
        if (err === 'audio-capture') {
          setError('No microphone found. Please connect a microphone.');
          speechFailedRef.current = true;
          return;
        }

        // Other errors
        console.warn('Speech recognition error:', err);
        speechFailedRef.current = true;
      };

      recognition.onend = () => {
        // Restart if still recording AND speech recognition hasn't failed
        if (recognitionRef.current && isRecording && !speechFailedRef.current) {
          try {
            recognition.start();
          } catch {
            // Already started
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Failed to start speech recognition:', err);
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
      speechFailedRef.current = false;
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

      // Start speech recognition in parallel
      startSpeechRecognition();
    } catch (err) {
      setError('Microphone access denied. Please allow microphone access.');
      console.error('Recording error:', err);
    }
  }, [updateAudioLevel, startSpeechRecognition]);

  const stopRecording = useCallback(async (): Promise<VoiceRecording | null> => {
    // Stop speech recognition first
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
      // Pause speech recognition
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
      // Resume speech recognition
      startSpeechRecognition();
    }
  }, [updateAudioLevel, startSpeechRecognition]);

  const cancelRecording = useCallback(() => {
    // Stop speech recognition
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

  // Local Whisper fallback: run Whisper in-browser when Web Speech API is unavailable
  const transcribeWithWhisper = useCallback(async (audioBlob: Blob): Promise<string> => {
    return transcribeWithLocalWhisper(audioBlob, { model: 'small', language: 'en' });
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
