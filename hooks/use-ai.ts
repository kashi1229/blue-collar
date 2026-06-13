'use client';

import { useCallback } from 'react';
import { authFetch } from '@/lib/auth-fetch';
import type { AIQuoteResult, AICodeResult, AIPartResult, AIMessageResult } from '@/types';

interface UseAIReturn {
  generateQuote: (transcription: string) => Promise<AIQuoteResult>;
  lookupCode: (question: string) => Promise<AICodeResult>;
  findParts: (description: string) => Promise<AIPartResult[]>;
  generateMessageResponse: (message: string, context?: string) => Promise<AIMessageResult>;
  transcribeAudio: (audioBlob: Blob) => Promise<string>;
}

export function useAI(): UseAIReturn {
  const generateQuote = useCallback(async (transcription: string): Promise<AIQuoteResult> => {
    const response = await authFetch('/api/ai/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcription }),
    });

    if (!response.ok) {
      throw new Error('Failed to generate quote');
    }

    const result = await response.json();
    return result.data;
  }, []);

  const lookupCode = useCallback(async (question: string): Promise<AICodeResult> => {
    const response = await authFetch('/api/ai/code-lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });

    if (!response.ok) {
      throw new Error('Failed to lookup code');
    }

    const result = await response.json();
    return result.data;
  }, []);

  const findParts = useCallback(async (description: string): Promise<AIPartResult[]> => {
    const response = await authFetch('/api/ai/parts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description }),
    });

    if (!response.ok) {
      throw new Error('Failed to find parts');
    }

    const result = await response.json();
    return result.data;
  }, []);

  const generateMessageResponse = useCallback(async (message: string, context?: string): Promise<AIMessageResult> => {
    const response = await authFetch('/api/ai/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, context }),
    });

    if (!response.ok) {
      throw new Error('Failed to generate message response');
    }

    const result = await response.json();
    return result.data;
  }, []);

  const transcribeAudio = useCallback(async (audioBlob: Blob): Promise<string> => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');

    const response = await authFetch('/api/transcribe', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Failed to transcribe audio');
    }

    const result = await response.json();
    return result.data.text;
  }, []);

  return {
    generateQuote,
    lookupCode,
    findParts,
    generateMessageResponse,
    transcribeAudio,
  };
}
