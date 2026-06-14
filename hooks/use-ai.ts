'use client';

import { useCallback } from 'react';
import { authFetch } from '@/lib/auth-fetch';
import type { AIQuoteResult, AICodeResult, AIPartResult, AIMessageResult } from '@/types';

export interface MessageContext {
  clientName?: string;
  jobTitle?: string;
  recentMessages?: string[];
}

interface UseAIReturn {
  generateQuote: (transcription: string) => Promise<AIQuoteResult>;
  lookupCode: (question: string) => Promise<AICodeResult>;
  findParts: (description: string) => Promise<AIPartResult[]>;
  generateMessageResponse: (message: string, context?: MessageContext) => Promise<AIMessageResult>;
  transcribeAudio: (audioBlob: Blob) => Promise<string>;
}

export function useAI(): UseAIReturn {
  const generateQuote = useCallback(async (transcription: string): Promise<AIQuoteResult> => {
    const response = await authFetch('/api/ai/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcription }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Failed to generate quote');
    }

    return result.data;
  }, []);

  const lookupCode = useCallback(async (question: string): Promise<AICodeResult> => {
    const response = await authFetch('/api/ai/code-lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Code lookup failed');
    }

    return result.data;
  }, []);

  const findParts = useCallback(async (description: string): Promise<AIPartResult[]> => {
    const response = await authFetch('/api/ai/parts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Failed to find parts');
    }

    return result.data;
  }, []);

  const generateMessageResponse = useCallback(async (message: string, context?: MessageContext): Promise<AIMessageResult> => {
    const response = await authFetch('/api/ai/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, context: context || undefined }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Failed to generate message response');
    }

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
