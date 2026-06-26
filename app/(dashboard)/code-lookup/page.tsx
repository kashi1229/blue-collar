'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Mic, MicOff, Bookmark, BookmarkCheck,
  Copy, CheckCircle2, Clock, Sparkles,
  ArrowRight, Loader2, Trash2, RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useVoice } from '@/hooks/use-voice';
import { useAI } from '@/hooks/use-ai';
import { useAuth } from '@/hooks/use-auth';
import { PlanGate } from '@/components/ui/plan-gate';
import { createCodeLookup, getCodeLookups, deleteCodeLookup } from '@/lib/database';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { CodeLookup } from '@/types';

interface CodeResult extends CodeLookup {
  saved: boolean;
  confidence: 'high' | 'medium' | 'low';
}

export default function CodeLookupPage() {
  const { user } = useAuth();
  const { lookupCode } = useAI();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CodeResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);

  const {
    isRecording, transcript, startRecording, stopRecording,
    transcribeWithWhisper, isTranscribing,
  } = useVoice();

  // Ref to hold the latest transcript to avoid stale closures in handleVoiceSearch
  const transcriptRef = useRef('');
  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  // ─── Load history from Appwrite ──────────────────────────
  useEffect(() => {
    async function fetchHistory() {
      if (!user?.$id) return;
      try {
        // Load bookmarked IDs from localStorage
        let bookmarkedIds: string[] = [];
        try {
          const stored = localStorage.getItem('code-lookup-bookmarks');
          if (stored) bookmarkedIds = JSON.parse(stored);
        } catch { /* localStorage unavailable */ }

        const result = await getCodeLookups(user.$id);
        const lookups = (result.documents as unknown as CodeLookup[]).map(l => ({
          ...l,
          saved: bookmarkedIds.includes(l.$id),
          confidence: 'high' as const,
        }));
        setResults(lookups);
      } catch (error) {
        console.error('Failed to fetch code lookups:', error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchHistory();
  }, [user?.$id]);

  // ─── Real AI search ──────────────────────────────────────
  const handleSearch = useCallback(async (searchQuery?: string) => {
    const q = searchQuery || query;
    if (!q.trim()) return;
    if (isSearching) return;

    setIsSearching(true);
    setVoiceStatus(null);

    try {
      const aiResult = await lookupCode(q.trim());

      const newResult: CodeResult = {
        $id: crypto.randomUUID(),
        userId: user?.$id || '',
        question: q.trim(),
        answer: aiResult.answer,
        codeReference: aiResult.codeReference,
        section: aiResult.section || '',
        saved: false,
        confidence: aiResult.confidence,
        createdAt: new Date().toISOString(),
      };

      let finalResult = newResult;

      // Save to Appwrite
      if (user?.$id) {
        try {
          const saved = await createCodeLookup({
            userId: user.$id,
            question: q.trim(),
            answer: aiResult.answer,
            codeReference: aiResult.codeReference,
            section: aiResult.section || '',
          });
          finalResult = { ...newResult, $id: saved.$id, saved: true };
        } catch (saveError) {
          console.error('Failed to save code lookup:', saveError);
        }
      }

      setResults(prev => [finalResult, ...prev]);
      setQuery('');
      toast.success('Code reference found!');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Code lookup failed';
      console.error('Code lookup error:', message);
      toast.error(message);
    } finally {
      setIsSearching(false);
    }
  }, [query, user, lookupCode, isSearching]);

  // ─── Voice search with robust transcription ───────────────
  const handleVoiceSearch = useCallback(async () => {
    if (isRecording) {
      // Stop recording and transcribe
      setVoiceStatus('Stopping recording...');

      try {
        // Capture transcript BEFORE stopping (avoids race condition)
        const liveTranscript = transcriptRef.current.trim();

        const recording = await stopRecording();
        if (!recording) {
          toast.error('No audio recorded. Please try again.');
          setVoiceStatus(null);
          return;
        }

        // Use live transcript if available, otherwise try Whisper
        let finalText = liveTranscript;

        if (!finalText) {
          setVoiceStatus('Transcribing audio...');
          // transcribeWithWhisper manages isTranscribing state internally
          finalText = await transcribeWithWhisper(recording.blob);
        }

        if (!finalText) {
          toast.error('Could not understand the audio. Please type your question instead.');
          setVoiceStatus(null);
          return;
        }

        setVoiceStatus('Searching...');
        setQuery(finalText);
        // Auto-search with the transcribed text (pass directly to avoid stale query)
        await handleSearch(finalText);
      } catch (error) {
        console.error('Voice search error:', error);
        toast.error('Voice search failed. Please type your question.');
      } finally {
        setVoiceStatus(null);
      }
    } else {
      // Start recording
      setVoiceStatus(null);
      await startRecording();
    }
  }, [isRecording, startRecording, stopRecording, transcribeWithWhisper, handleSearch]);

  // ─── Delete a single lookup ──────────────────────────────
  const handleDelete = useCallback(async (id: string) => {
    setDeletingId(id);
    try {
      await deleteCodeLookup(id);
      setResults(prev => prev.filter(r => r.$id !== id));
      toast.success('Removed from history');
    } catch (error) {
      console.error('Failed to delete code lookup:', error);
      toast.error('Failed to delete');
    } finally {
      setDeletingId(null);
    }
  }, []);

  // ─── Clear all history ───────────────────────────────────
  const handleClearHistory = useCallback(async () => {
    if (!user?.$id) return;
    const savedItems = results.filter(r => r.saved);
    if (savedItems.length === 0) return;

    try {
      await Promise.all(
        savedItems.map(r => deleteCodeLookup(r.$id))
      );
      setResults([]);
      toast.success('History cleared');
    } catch (error) {
      console.error('Failed to clear history:', error);
      toast.error('Failed to clear history');
    }
  }, [user?.$id, results]);

  // ─── Bookmark toggle ──────────────────────────────────────
  const toggleSave = useCallback((id: string) => {
    setResults(prev => {
      const updated = prev.map(r =>
        r.$id === id ? { ...r, saved: !r.saved } : r
      );
      // Persist bookmarked IDs to localStorage
      const bookmarkedIds = updated.filter(r => r.saved).map(r => r.$id);
      try {
        localStorage.setItem('code-lookup-bookmarks', JSON.stringify(bookmarkedIds));
      } catch { /* localStorage unavailable */ }
      return updated;
    });
    toast.success('Updated bookmarks');
  }, []);

  // ─── Copy to clipboard ───────────────────────────────────
  const copyToClipboard = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success('Copied to clipboard');
  }, []);

  // ─── Ask follow-up ───────────────────────────────────────
  const handleFollowUp = useCallback((question: string) => {
    setQuery(`Follow-up: ${question}`);
    setShowHistory(false);
  }, []);

  // ─── Confidence badge color ───────────────────────────────
  const getConfidenceColor = (confidence: string) => {
    switch (confidence) {
      case 'high': return 'bg-green-500/10 text-green-600 dark:text-green-400';
      case 'medium': return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
      case 'low': return 'bg-red-500/10 text-red-600 dark:text-red-400';
      default: return 'bg-neutral-100 text-neutral-600';
    }
  };

  const savedResults = results.filter(r => r.saved);
  const displayedResults = showHistory ? savedResults : results;

  // Determine if voice action is in progress
  const isVoiceBusy = isRecording || isTranscribing;

  // ─── Loading skeleton ─────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="h-12 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        {[1, 2].map(i => (
          <div key={i} className="h-32 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <PlanGate requiredPlan="starter" feature="Code Lookup">
    <div className="space-y-6 max-w-4xl mx-auto">
      <ScrollAnimate>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Code Lookup</h1>
          <p className="text-neutral-500 text-sm mt-1">Get instant answers to building code questions.</p>
        </div>
      </ScrollAnimate>

      <ScrollAnimate delay={0.1}>
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !isSearching && handleSearch()}
              placeholder="e.g., What is the NEC code for 20-amp circuits in a bathroom?"
              disabled={isSearching || isVoiceBusy}
              className="w-full h-12 pl-10 pr-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors disabled:opacity-50"
            />
          </div>
          <Button
            onClick={handleVoiceSearch}
            variant={isRecording ? 'destructive' : 'secondary'}
            size="lg"
            className="px-4"
            disabled={isSearching || isTranscribing}
          >
            {isTranscribing ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : isRecording ? (
              <MicOff className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </Button>
          <Button onClick={() => handleSearch()} size="lg" disabled={!query.trim() || isSearching || isVoiceBusy}>
            {isSearching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Search
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>

        {/* Voice status indicator */}
        <AnimatePresence>
          {voiceStatus && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 mt-2 text-xs text-neutral-500"
            >
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>{voiceStatus}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recording indicator */}
        <AnimatePresence>
          {isRecording && !isTranscribing && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 mt-2"
            >
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                </span>
                <span className="text-xs text-red-500 font-medium">Recording</span>
              </div>
              {transcript && (
                <span className="text-xs text-neutral-400 truncate max-w-[200px]">
                  &ldquo;{transcript}&rdquo;
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex gap-2 mt-3">
          <button
            onClick={() => setShowHistory(false)}
            className={`text-sm px-3 py-1.5 rounded-lg transition-colors ${
              !showHistory ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400' : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            All Results ({results.length})
          </button>
          <button
            onClick={() => setShowHistory(true)}
            className={`text-sm px-3 py-1.5 rounded-lg transition-colors ${
              showHistory ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400' : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5 inline mr-1" />
            Saved ({savedResults.length})
          </button>
          {showHistory && savedResults.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="text-sm px-3 py-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors ml-auto"
            >
              <Trash2 className="h-3.5 w-3.5 inline mr-1" />
              Clear All
            </button>
          )}
        </div>
      </ScrollAnimate>

      {isSearching && (
        <Card className="text-center py-12">
          <Sparkles className="h-8 w-8 text-brand-500 animate-pulse mx-auto mb-3" />
          <p className="text-sm text-neutral-500">Looking up NEC codes...</p>
        </Card>
      )}

      <AnimatePresence>
        {displayedResults.map((result, i) => (
          <motion.div
            key={result.$id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <Badge className={getConfidenceColor(result.confidence)}>
                  {result.confidence} confidence
                </Badge>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => toggleSave(result.$id)}
                    className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    title={result.saved ? 'Remove from saved' : 'Save to bookmarks'}
                  >
                    {result.saved ? (
                      <BookmarkCheck className="h-4 w-4 text-brand-500" />
                    ) : (
                      <Bookmark className="h-4 w-4 text-neutral-400" />
                    )}
                  </button>
                  <button
                    onClick={() => copyToClipboard(result.answer, result.$id)}
                    className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    title="Copy answer to clipboard"
                  >
                    {copiedId === result.$id ? (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4 text-neutral-400" />
                    )}
                  </button>
                  <button
                    onClick={() => handleDelete(result.$id)}
                    disabled={deletingId === result.$id}
                    className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-neutral-400 hover:text-red-500 transition-colors disabled:opacity-50"
                    title="Delete from history"
                  >
                    {deletingId === result.$id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <p className="text-xs text-neutral-400 mb-2 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {result.createdAt ? formatDate(result.createdAt) : ''}
              </p>

              <h3 className="text-sm font-medium text-neutral-500 dark:text-neutral-400 mb-2">
                Q: {result.question}
              </h3>

              <p className="text-sm text-neutral-900 dark:text-neutral-100 leading-relaxed mb-3">
                {result.answer}
              </p>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {result.codeReference ? (
                    <Badge variant="info">
                      {result.codeReference}
                    </Badge>
                  ) : (
                    <Badge variant="info">
                      NEC Reference
                    </Badge>
                  )}
                  {result.section && result.section !== 'N/A' && (
                    <span className="text-xs text-neutral-500">{result.section}</span>
                  )}
                </div>
                <button
                  onClick={() => handleFollowUp(result.question)}
                  className="text-xs text-brand-500 hover:text-brand-600 dark:hover:text-brand-400 flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="h-3 w-3" />
                  Follow-up
                </button>
              </div>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>

      {!isSearching && displayedResults.length === 0 && (
        <Card className="text-center py-16">
          <Search className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
            {showHistory ? 'No Saved Lookups' : 'Search Building Codes'}
          </h3>
          <p className="text-sm text-neutral-500 max-w-sm mx-auto">
            {showHistory
              ? 'Bookmark code lookups to save them for quick reference later.'
              : 'Ask any NEC or building code question. Get instant answers with section references.'}
          </p>
          {!showHistory && (
            <div className="flex flex-wrap gap-2 justify-center mt-6">
              {['GFCI requirements', 'Wire gauge for 50A', 'Panel spacing', 'Bathroom circuits'].map(q => (
                <button
                  key={q}
                  onClick={() => handleSearch(q)}
                  className="text-xs px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
    </PlanGate>
  );
}
