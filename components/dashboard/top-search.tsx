'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Loader2, FileText, Package, MessageSquare, Clock } from 'lucide-react';
import { useSearch, type SearchResult } from '@/hooks/use-search';

// ─── Helpers ─────────────────────────────────────────────

function getTypeIcon(type: SearchResult['type']) {
  switch (type) {
    case 'job': return <Clock className="h-3.5 w-3.5" />;
    case 'invoice': return <FileText className="h-3.5 w-3.5" />;
    case 'code_lookup': return <Search className="h-3.5 w-3.5" />;
    case 'part': return <Package className="h-3.5 w-3.5" />;
    case 'message': return <MessageSquare className="h-3.5 w-3.5" />;
    default: return <FileText className="h-3.5 w-3.5" />;
  }
}

function getTypeLabel(type: SearchResult['type']) {
  switch (type) {
    case 'job': return 'Jobs';
    case 'invoice': return 'Invoices';
    case 'code_lookup': return 'Code';
    case 'part': return 'Parts';
    case 'message': return 'Messages';
    default: return 'Results';
  }
}

// ─── Component ───────────────────────────────────────────

export function TopSearch() {
  const router = useRouter();
  const { results, isLoading, query, search, clearSearch } = useSearch();
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Expand on click
  const handleExpand = useCallback(() => {
    setIsExpanded(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  // Collapse and clear
  const handleCollapse = useCallback(() => {
    setIsExpanded(false);
    setInputValue('');
    clearSearch();
  }, [clearSearch]);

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

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleCollapse();
      }
    }
    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isExpanded, handleCollapse]);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') handleCollapse();
    }
    if (isExpanded) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isExpanded, handleCollapse]);

  const handleSelect = useCallback((result: SearchResult) => {
    router.push(result.href);
    handleCollapse();
  }, [router, handleCollapse]);

  // Collapsed state — show button
  if (!isExpanded) {
    return (
      <button
        onClick={handleExpand}
        className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-500 text-sm hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
      >
        <Search className="h-4 w-4" />
        <span>Search...</span>
        <kbd className="ml-2 text-xs bg-neutral-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
      </button>
    );
  }

  // Expanded state — show input with dropdown
  const groupedResults = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    if (!acc[r.type]) acc[r.type] = [];
    acc[r.type].push(r);
    return acc;
  }, {});

  return (
    <div ref={containerRef} className="relative">
      {/* Input */}
      <div className="flex items-center gap-2 h-9 px-3 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500 transition-all w-64 sm:w-80">
        {isLoading ? (
          <Loader2 className="h-4 w-4 text-neutral-400 animate-spin shrink-0" />
        ) : (
          <Search className="h-4 w-4 text-neutral-400 shrink-0" />
        )}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          placeholder="Search jobs, invoices, parts..."
          className="flex-1 bg-transparent text-sm text-neutral-900 dark:text-white placeholder-neutral-400 outline-none"
        />
        <button
          onClick={handleCollapse}
          className="p-0.5 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Dropdown */}
      {(query.trim() || isLoading) && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-neutral-900 rounded-lg shadow-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden z-50 max-h-[50vh] overflow-y-auto">
          {isLoading && results.length === 0 && (
            <div className="px-4 py-6 text-center">
              <Loader2 className="h-5 w-5 text-neutral-400 animate-spin mx-auto" />
              <p className="text-xs text-neutral-500 mt-2">Searching...</p>
            </div>
          )}

          {!isLoading && results.length === 0 && query.trim() && (
            <div className="px-4 py-6 text-center">
              <Search className="h-6 w-6 text-neutral-300 dark:text-neutral-600 mx-auto mb-2" />
              <p className="text-sm text-neutral-500">No results found</p>
              <p className="text-xs text-neutral-400 mt-1">Try a different search term</p>
            </div>
          )}

          {Object.entries(groupedResults).map(([type, typeResults]) => (
            <div key={type} className="border-b border-neutral-100 dark:border-neutral-800 last:border-0">
              <div className="px-3 py-1.5 bg-neutral-50 dark:bg-neutral-800/50">
                <span className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider">
                  {getTypeLabel(type as SearchResult['type'])}
                </span>
              </div>
              {typeResults.map((result) => (
                <button
                  key={result.id}
                  onClick={() => handleSelect(result)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
                >
                  <div className="p-1 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 shrink-0">
                    {getTypeIcon(result.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">
                      {result.title}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {result.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
