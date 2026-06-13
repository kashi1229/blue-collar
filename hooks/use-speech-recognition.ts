'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

// ─── Web Speech API Types ────────────────────────────────
// The Web Speech API (SpeechRecognition) is not in all TS lib types.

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

interface UseSpeechRecognitionOptions {
  readonly language?: string;
  readonly continuous?: boolean;
  readonly interimResults?: boolean;
}

interface UseSpeechRecognitionReturn {
  readonly isSupported: boolean;
  readonly isListening: boolean;
  readonly transcript: string;
  readonly interimTranscript: string;
  readonly error: string | null;
  readonly start: () => void;
  readonly stop: () => void;
  readonly abort: () => void;
  readonly reset: () => void;
}

// ─── Hook Implementation ─────────────────────────────────

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionReturn {
  const {
    language = 'en-US',
    continuous = true,
    interimResults = true,
  } = options;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const finalTranscriptRef = useRef('');

  // Check browser support
  const isSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  // Create recognition instance
  const getRecognition = useCallback((): SpeechRecognition | null => {
    if (!isSupported) return null;

    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionClass();

    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.lang = language;

    return recognition;
  }, [isSupported, continuous, interimResults, language]);

  // Handle recognition results
  const handleResult = useCallback((event: SpeechRecognitionEvent) => {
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
  }, []);

  // Handle recognition errors
  const handleError = useCallback((event: Event & { error: string }) => {
    const { error: errorType } = event;

    switch (errorType) {
      case 'no-speech':
        // No speech detected — not a real error, just continue
        break;
      case 'audio-capture':
        setError('No microphone found. Please connect a microphone.');
        break;
      case 'not-allowed':
        setError('Microphone access denied. Please allow microphone access in your browser settings.');
        break;
      case 'network':
        setError('Network error. Speech recognition requires an internet connection.');
        break;
      case 'aborted':
        // Aborted intentionally — not an error
        break;
      default:
        setError(`Speech recognition error: ${errorType}`);
    }
  }, []);

  // Handle recognition end
  const handleEnd = useCallback(() => {
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  // Start listening
  const start = useCallback(() => {
    if (!isSupported) {
      setError('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    setError(null);
    setInterimTranscript('');

    const recognition = getRecognition();
    if (!recognition) return;

    recognition.onresult = handleResult;
    recognition.onerror = handleError;
    recognition.onend = handleEnd;
    recognition.onstart = () => setIsListening(true);

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (err) {
      // Already started — ignore
      console.warn('Speech recognition already started:', err);
    }
  }, [isSupported, getRecognition, handleResult, handleError, handleEnd]);

  // Stop listening
  const stop = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  // Abort listening (no final result)
  const abort = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  // Reset transcript
  const reset = useCallback(() => {
    finalTranscriptRef.current = '';
    setTranscript('');
    setInterimTranscript('');
    setError(null);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    error,
    start,
    stop,
    abort,
    reset,
  };
}
