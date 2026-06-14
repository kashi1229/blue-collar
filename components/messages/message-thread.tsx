'use client';

import { useRef, useEffect } from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ClientMessage } from '@/types';

interface MessageThreadProps {
  messages: readonly ClientMessage[];
  isGenerating: boolean;
  onDeleteMessage: (messageId: string) => void;
}

function formatTimestamp(isoString: string | undefined): string {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function formatDateSeparator(isoString: string | undefined): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const msgDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffDays = Math.floor((today.getTime() - msgDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '';
  }
}

function shouldShowDateSeparator(messages: readonly ClientMessage[], index: number): boolean {
  if (index === 0) return true;
  const current = messages[index];
  const previous = messages[index - 1];
  if (!current.sentAt || !previous.sentAt) return false;

  const currentDate = new Date(current.sentAt);
  const previousDate = new Date(previous.sentAt);
  return (
    currentDate.getFullYear() !== previousDate.getFullYear() ||
    currentDate.getMonth() !== previousDate.getMonth() ||
    currentDate.getDate() !== previousDate.getDate()
  );
}

export function MessageThread({ messages, isGenerating, onDeleteMessage }: MessageThreadProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isGenerating]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-sm text-neutral-500">No messages yet. Start the conversation!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-1">
      {messages.map((msg, index) => {
        const showDate = shouldShowDateSeparator(messages, index);
        const isOutbound = msg.direction === 'outbound';

        return (
          <div key={msg.$id}>
            {showDate && (
              <div className="flex items-center justify-center py-3">
                <span className="text-[11px] text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-3 py-1 rounded-full">
                  {formatDateSeparator(msg.sentAt)}
                </span>
              </div>
            )}
            <div className={cn('flex group', isOutbound ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[75%] relative', isOutbound ? 'order-1' : 'order-1')}>
                <div className={cn(
                  'rounded-2xl px-4 py-2.5 text-sm',
                  isOutbound
                    ? 'bg-brand-500 text-white rounded-br-md'
                    : 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-bl-md'
                )}>
                  <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  <div className={cn(
                    'flex items-center gap-1.5 mt-1 text-[10px]',
                    isOutbound ? 'text-brand-100 justify-end' : 'text-neutral-400'
                  )}>
                    {msg.aiGenerated && (
                      <span className="inline-flex items-center gap-0.5">
                        <Sparkles className="h-2.5 w-2.5" />
                        <span className="text-[9px]">AI</span>
                      </span>
                    )}
                    <span>{formatTimestamp(msg.sentAt)}</span>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteMessage(msg.$id)}
                  className={cn(
                    'absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-700',
                    isOutbound ? '-left-8' : '-right-8'
                  )}
                  title="Delete message"
                >
                  <Trash2 className="h-3 w-3 text-neutral-400" />
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {isGenerating && (
        <div className="flex justify-start">
          <div className="bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-2xl rounded-bl-md px-4 py-3">
            <div className="flex gap-1">
              <div className="h-2 w-2 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="h-2 w-2 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="h-2 w-2 bg-brand-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
}
