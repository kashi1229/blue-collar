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
  }, []);

  // Collapse and clear
  const handleCollapse = useCallback(() => {
    setIsExpanded(false);
    setInputValue('');
    clearSearch();
  }, [clearSearch]);

  // Focus input after expand animation
  useEffect(() => {
    if (isExpanded) {
      const timer = setTimeout(() => inputRef.current?.focus(), 150);
      return () => clearTimeout(timer);
    }
  }, [isExpanded]);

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

  // Group results by type
  const groupedResults = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    if (!acc[r.type]) acc[r.type] = [];
    acc[r.type].push(r);
    return acc;
  }, {});

  const showDropdown = isExpanded && (query.trim() || isLoading);

  return (
    <div ref={containerRef} className="relative">
      {/* Search Container — animated expand/collapse */}
      <div
        onClick={!isExpanded ? handleExpand : undefined}
        className={`
          flex items-center gap-2 h-9 rounded-lg border transition-all duration-300 ease-in-out overflow-hidden cursor-pointer
          ${isExpanded
            ? 'w-64 sm:w-80 px-3 bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-600 focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500 cursor-text'
            : 'w-36 sm:w-44 px-3 bg-neutral-100 dark:bg-neutral-800 border-transparent hover:bg-neutral-200 dark:hover:bg-neutral-700'
          }
        `}
      >
        {/* Icon — spins on expand */}
        <Search className={`h-4 w-4 shrink-0 transition-transform duration-300 ${isExpanded ? 'text-neutral-400 rotate-0' : 'text-neutral-500'}`} />

        {/* Collapsed label */}
        <span className={`
          text-sm whitespace-nowrap transition-all duration-300
          ${isExpanded ? 'w-0 opacity-0 -ml-1' : 'w-auto opacity-100 text-neutral-500'}
        `}>
          Search...
        </span>

        {/* Keyboard shortcut — fades out on expand */}
        <kbd className={`
          text-xs px-1.5 py-0.5 rounded font-mono transition-all duration-300
          ${isExpanded
            ? 'w-0 opacity-0 ml-0 border-0 p-0 overflow-hidden'
            : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500 ml-auto'
          }
        `}>
          ⌘K
        </kbd>

        {/* Input — fades in on expand */}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          placeholder="Search jobs, invoices, parts..."
          className={`
            flex-1 bg-transparent text-sm text-neutral-900 dark:text-white placeholder-neutral-400 outline-none
            transition-all duration-300
            ${isExpanded ? 'w-full opacity-100' : 'w-0 opacity-0'}
          `}
          readOnly={!isExpanded}
          tabIndex={isExpanded ? 0 : -1}
        />

        {/* Close button — fades in on expand */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleCollapse();
          }}
          className={`
            p-0.5 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-all duration-300 shrink-0
            ${isExpanded ? 'opacity-100 scale-100' : 'opacity-0 scale-75 w-0 overflow-hidden'}
          `}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Dropdown — animate in/out */}
      <div className={`
        absolute top-full left-0 right-0 mt-1 bg-white dark:bg-neutral-900 rounded-lg shadow-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden z-50 max-h-[50vh] overflow-y-auto
        transition-all duration-200 ease-out
        ${showDropdown
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 -translate-y-2 scale-95 pointer-events-none'
        }
      `}>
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
    </div>
  );
}
