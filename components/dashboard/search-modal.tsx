'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, FileText, Mic, Package, MessageSquare, Clock, Loader2 } from 'lucide-react';
import { useSearch, type SearchResult } from '@/hooks/use-search';
import { cn } from '@/lib/utils';

// ─── Types ───────────────────────────────────────────────

interface SearchModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

// ─── Helpers ─────────────────────────────────────────────

function getTypeIcon(type: SearchResult['type']) {
  switch (type) {
    case 'job': return <Clock className="h-4 w-4" />;
    case 'invoice': return <FileText className="h-4 w-4" />;
    case 'code_lookup': return <Search className="h-4 w-4" />;
    case 'part': return <Package className="h-4 w-4" />;
    case 'message': return <MessageSquare className="h-4 w-4" />;
    default: return <FileText className="h-4 w-4" />;
  }
}

function getTypeLabel(type: SearchResult['type']) {
  switch (type) {
    case 'job': return 'Jobs';
    case 'invoice': return 'Invoices';
    case 'code_lookup': return 'Code Lookups';
    case 'part': return 'Parts';
    case 'message': return 'Messages';
    default: return 'Results';
  }
}

function getStatusColor(status?: string) {
  switch (status) {
    case 'completed':
    case 'paid':
    case 'accepted':
    case 'in_stock': return 'text-green-500';
    case 'overdue':
    case 'declined':
    case 'out_of_stock': return 'text-red-500';
    case 'in_progress':
    case 'sent':
    case 'limited': return 'text-amber-500';
    default: return 'text-neutral-500';
  }
}

// ─── Component ───────────────────────────────────────────

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const router = useRouter();
  const { results, isLoading, query, search, clearSearch } = useSearch();
  const [inputValue, setInputValue] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setInputValue('');
      clearSearch();
      setSelectedIndex(-1);
    }
  }, [isOpen, clearSearch]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputValue.trim()) {
        search(inputValue);
      } else {
        clearSearch();
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [inputValue, search, clearSearch]);

  // Group results by type
  const groupedResults = results.reduce<Record<string, SearchResult[]>>((acc, result) => {
    if (!acc[result.type]) acc[result.type] = [];
    acc[result.type].push(result);
    return acc;
  }, {});

  const handleSelect = useCallback((result: SearchResult) => {
    router.push(result.href);
    onClose();
  }, [router, onClose]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0 && results[selectedIndex]) {
      handleSelect(results[selectedIndex]);
    }
  }, [onClose, results, selectedIndex, handleSelect]);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex >= 0 && resultsRef.current) {
      const items = resultsRef.current.querySelectorAll('[data-search-item]');
      items[selectedIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  let itemIndex = -1;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[15vh]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg mx-4 bg-white dark:bg-neutral-900 rounded-xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
          {isLoading ? (
            <Loader2 className="h-5 w-5 text-neutral-400 animate-spin shrink-0" />
          ) : (
            <Search className="h-5 w-5 text-neutral-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={e => {
              setInputValue(e.target.value);
              setSelectedIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search jobs, invoices, codes, parts, messages..."
            className="flex-1 bg-transparent text-sm text-neutral-900 dark:text-white placeholder-neutral-400 outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center text-xs text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">
            ESC
          </kbd>
          <button
            onClick={onClose}
            className="p-1 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div
          ref={resultsRef}
          className="max-h-[60vh] overflow-y-auto"
        >
          {query && !isLoading && results.length === 0 && (
            <div className="px-4 py-8 text-center">
              <p className="text-sm text-neutral-500">No results found for &ldquo;{query}&rdquo;</p>
              <p className="text-xs text-neutral-400 mt-1">Try a different search term</p>
            </div>
          )}

          {!query && !isLoading && (
            <div className="px-4 py-8 text-center">
              <Search className="h-8 w-8 text-neutral-300 dark:text-neutral-600 mx-auto mb-3" />
              <p className="text-sm text-neutral-500">Search across all your data</p>
              <p className="text-xs text-neutral-400 mt-1">Jobs, invoices, code lookups, parts, and messages</p>
            </div>
          )}

          {Object.entries(groupedResults).map(([type, typeResults]) => (
            <div key={type} className="border-b border-neutral-100 dark:border-neutral-800 last:border-0">
              <div className="px-4 py-2 bg-neutral-50 dark:bg-neutral-800/50">
                <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
                  {getTypeLabel(type as SearchResult['type'])}
                </span>
              </div>
              {typeResults.map((result) => {
                itemIndex++;
                const isSelected = itemIndex === selectedIndex;
                return (
                  <button
                    key={result.id}
                    data-search-item
                    onClick={() => handleSelect(result)}
                    onMouseEnter={() => setSelectedIndex(itemIndex)}
                    className={cn(
                      'w-full flex items-start gap-3 px-4 py-3 text-left transition-colors',
                      isSelected
                        ? 'bg-brand-500/10 dark:bg-brand-500/10'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                    )}
                  >
                    <div className={cn(
                      'mt-0.5 p-1.5 rounded-lg shrink-0',
                      isSelected
                        ? 'bg-brand-500/20 text-brand-600 dark:text-brand-400'
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                    )}>
                      {getTypeIcon(result.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">
                        {result.title}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                        {result.description}
                      </div>
                    </div>
                    {result.status && (
                      <span className={cn(
                        'text-xs font-medium capitalize mt-0.5 shrink-0',
                        getStatusColor(result.status)
                      )}>
                        {result.status.replace('_', ' ')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer */}
        {query && results.length > 0 && (
          <div className="px-4 py-2 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/30">
            <p className="text-xs text-neutral-400">
              {results.length} result{results.length !== 1 ? 's' : ''} found
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
