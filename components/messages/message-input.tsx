'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const SMS_CHAR_LIMIT = 160;

interface MessageInputProps {
  onSend: (message: string) => void;
  onAISuggest: () => Promise<string | undefined>;
  onToggleVoice: () => void;
  isGenerating: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  voiceText: string;
  disabled?: boolean;
}

export function MessageInput({
  onSend,
  onAISuggest,
  onToggleVoice,
  isGenerating,
  isRecording,
  isTranscribing,
  voiceText,
  disabled,
}: MessageInputProps) {
  const [message, setMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const charCount = message.length;
  const isOverLimit = charCount > SMS_CHAR_LIMIT;

  // Populate message from voice transcription
  useEffect(() => {
    if (voiceText.trim()) {
      setMessage(prev => {
        const trimmed = prev.trim();
        if (trimmed) {
          return trimmed + ' ' + voiceText.trim();
        }
        return voiceText.trim();
      });
    }
  }, [voiceText]);

  const handleSend = useCallback(() => {
    if (!message.trim() || isOverLimit) return;
    onSend(message.trim());
    setMessage('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [message, isOverLimit, onSend]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  const handleInput = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }, []);

  const handleAISuggest = useCallback(async () => {
    const suggestion = await onAISuggest();
    if (suggestion) {
      setMessage(suggestion);
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
      }
    }
  }, [onAISuggest]);

  return (
    <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-3">
      <div className="flex gap-2 items-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleVoice}
          disabled={disabled || isTranscribing}
          className={cn(
            'flex-shrink-0',
            isRecording && 'text-error-500 hover:text-error-600'
          )}
          title={isRecording ? 'Stop recording' : 'Voice input'}
        >
          {isTranscribing ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-brand-500" />
          ) : isRecording ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleAISuggest}
          disabled={disabled || isGenerating}
          className="flex-shrink-0"
          title="AI Suggest"
        >
          {isGenerating ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-brand-500" />
          ) : (
            <Sparkles className="h-4 w-4 text-brand-500" />
          )}
        </Button>

        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            disabled={disabled}
            className={cn(
              'w-full px-3 py-2 rounded-lg border bg-neutral-50 dark:bg-neutral-900 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-brand-500 min-h-[40px] max-h-[120px]',
              isOverLimit
                ? 'border-error-500 dark:border-error-500'
                : 'border-neutral-200 dark:border-neutral-700'
            )}
          />
          <div className="flex justify-end mt-1">
            <span className={cn(
              'text-[10px] tabular-nums',
              isOverLimit ? 'text-error-500 font-medium' : charCount > SMS_CHAR_LIMIT * 0.8 ? 'text-warning-500' : 'text-neutral-400'
            )}>
              {charCount}/{SMS_CHAR_LIMIT}
            </span>
          </div>
        </div>

        <Button
          size="sm"
          onClick={handleSend}
          disabled={!message.trim() || isOverLimit || disabled}
          className="flex-shrink-0"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
