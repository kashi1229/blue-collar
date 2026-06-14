'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Search, Mic, MicOff, X, ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useVoice } from '@/hooks/use-voice';
import toast from 'react-hot-toast';

export type SortOption = 'newest' | 'oldest' | 'highest' | 'client';

interface FilterBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  sort: SortOption;
  onSortChange: (value: SortOption) => void;
  activeFilter: string;
  onFilterChange: (value: string) => void;
}

const STATUS_FILTERS = ['All', 'Draft', 'Quoted', 'Active', 'Completed', 'Invoiced', 'Paid'];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'highest', label: 'Highest Value' },
  { value: 'client', label: 'Client Name' },
];

export function FilterBar({
  search,
  onSearchChange,
  sort,
  onSortChange,
  activeFilter,
  onFilterChange,
}: FilterBarProps) {
  const [showSort, setShowSort] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
  const {
    isRecording,
    isTranscribing,
    startRecording,
    stopRecording,
    transcribeWithWhisper,
  } = useVoice();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setShowSort(false);
      }
    }
    if (showSort) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showSort]);

  const handleVoiceSearch = useCallback(async () => {
    if (isRecording) {
      try {
        const recording = await stopRecording();
        if (recording?.blob) {
          const text = await transcribeWithWhisper(recording.blob);
          if (text.trim()) {
            onSearchChange(text.trim());
            toast.success('Voice search applied');
          } else {
            toast.error('Could not understand the audio');
          }
        }
      } catch {
        toast.error('Voice transcription failed');
      }
    } else {
      await startRecording();
    }
  }, [isRecording, stopRecording, startRecording, transcribeWithWhisper, onSearchChange]);

  return (
    <div className="space-y-3">
      {/* Search + Sort Row */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            value={search}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Search jobs by title, client, address..."
            className="w-full h-10 pl-9 pr-9 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          {search && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleVoiceSearch}
          disabled={isTranscribing}
          className={cn(
            'h-10 w-10 p-0 flex-shrink-0',
            isRecording && 'text-error-500 hover:text-error-600'
          )}
          title={isRecording ? 'Stop recording' : 'Voice search'}
        >
          {isTranscribing ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-brand-500" />
          ) : isRecording ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </Button>

        <div className="relative" ref={sortRef}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowSort(!showSort)}
            className="h-10 gap-1.5"
          >
            <ArrowUpDown className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">Sort</span>
          </Button>
          {showSort && (
            <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-lg z-20 py-1">
              {SORT_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => { onSortChange(opt.value); setShowSort(false); }}
                  className={cn(
                    'w-full text-left px-3 py-2 text-sm transition-colors',
                    sort === opt.value
                      ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 font-medium'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {STATUS_FILTERS.map(f => (
          <button
            key={f}
            onClick={() => onFilterChange(f)}
            className={cn(
              'text-sm px-4 py-2 rounded-lg transition-colors',
              activeFilter === f
                ? 'bg-brand-500 text-white'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
            )}
          >
            {f}
          </button>
        ))}
      </div>
    </div>
  );
}
