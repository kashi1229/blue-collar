'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Package, Search, Mic, MicOff, MapPin,
  Clock, Plus, Trash2, ExternalLink, Filter,
  Loader2, ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useVoice } from '@/hooks/use-voice';
import { useAI } from '@/hooks/use-ai';
import { useAuth } from '@/hooks/use-auth';
import { PlanGate } from '@/components/ui/plan-gate';
import {
  createPartLookup, getPartLookups, deletePartLookup, getJobs,
} from '@/lib/database';
import {
  formatCurrency, formatDate, getStatusColor,
} from '@/lib/utils';
import toast from 'react-hot-toast';
import type { PartLookup, Job } from '@/types';

const tabs = ['All Results', 'History'] as const;
type Tab = typeof tabs[number];

const availabilityFilters = ['all', 'in_stock', 'limited', 'out_of_stock', 'unknown'] as const;
const supplierFilters = ['all', 'Home Depot', 'Lowes', 'Supply House', 'Amazon'] as const;

export default function PartsPage() {
  const { user } = useAuth();
  const { findParts } = useAI();
  const { isRecording, startRecording, stopRecording, transcript, isTranscribing } = useVoice();

  // ── Data ──
  const [results, setResults] = useState<PartLookup[]>([]);
  const [history, setHistory] = useState<PartLookup[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);

  // ── UI state ──
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('All Results');
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isTranscribingVoice, setIsTranscribingVoice] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  // ── Filters ──
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('all');
  const [supplierFilter, setSupplierFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  // ── Add to Job modal ──
  const [showAddToJob, setShowAddToJob] = useState(false);
  const [addToJobPart, setAddToJobPart] = useState<PartLookup | null>(null);
  const [selectedJobId, setSelectedJobId] = useState('');

  // ── Refs ──
  const queryRef = useRef(query);
  const hasSearchedRef = useRef(false);

  // Keep ref in sync
  useEffect(() => { queryRef.current = query; }, [query]);

  // ── Fetch history + jobs on mount ──
  useEffect(() => {
    if (!user?.$id) return;
    let cancelled = false;
    (async () => {
      try {
        const [historyResult, jobsResult] = await Promise.all([
          getPartLookups(user.$id),
          getJobs(user.$id),
        ]);
        if (!cancelled) {
          setHistory(historyResult.documents as unknown as PartLookup[]);
          setJobs(jobsResult.documents as unknown as Job[]);
        }
      } catch {
        toast.error('Failed to load data');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  // ── Voice transcription effect ──
  useEffect(() => {
    if (!isTranscribing && isTranscribingVoice) {
      setIsTranscribingVoice(false);
      if (transcript.trim()) {
        setQuery(transcript.trim());
        handleSearch(transcript.trim());
      } else {
        toast.error('Could not transcribe audio. Please try again or type your search.');
      }
    }
  }, [isTranscribing, isTranscribingVoice, transcript]);

  // ── Search handler ──
  const handleSearch = async (searchQuery?: string) => {
    const q = searchQuery || queryRef.current;
    if (!q.trim() || isSearching) return;

    setIsSearching(true);
    try {
      const partResults = await findParts(q.trim());

      if (!partResults || partResults.length === 0) {
        toast.error('No parts found. Try a different description.');
        setIsSearching(false);
        return;
      }

      // Save each part to Appwrite and add to results
      const savedParts: PartLookup[] = [];
      for (const part of partResults) {
        try {
          const saved = await createPartLookup({
            userId: user!.$id,
            description: q.trim(),
            partNumber: part.partNumber,
            name: part.name,
            supplier: part.supplier,
            price: part.price,
            availability: part.availability,
            url: '',
          });
          savedParts.push({
            ...part,
            $id: saved.$id,
            userId: user!.$id,
            description: q.trim(),
            url: '',
            createdAt: new Date().toISOString(),
          });
        } catch (saveErr) {
          console.error('Failed to save part lookup:', saveErr);
          // Still show the result even if save fails
          savedParts.push({
            ...part,
            $id: Math.random().toString(36).substring(2, 15),
            userId: user!.$id,
            description: q.trim(),
            url: '',
            createdAt: new Date().toISOString(),
          });
        }
      }

      setResults(prev => [...savedParts, ...prev]);
      setHistory(prev => [...savedParts, ...prev]);
      hasSearchedRef.current = true;
      toast.success(`Found ${savedParts.length} part${savedParts.length > 1 ? 's' : ''}!`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Parts lookup failed';
      toast.error(message);
    } finally {
      setIsSearching(false);
    }
  };

  // ── Voice search ──
  const handleVoice = async () => {
    if (isRecording) {
      const rec = await stopRecording();
      if (rec) {
        setIsTranscribingVoice(true);
        // Whisper transcription happens via useVoice hook
      }
    } else {
      setQuery('');
      await startRecording();
    }
  };

  // ── Delete single part from history ──
  const handleDeletePart = async (partId: string) => {
    setActionId(partId);
    try {
      await deletePartLookup(partId);
      setHistory(prev => prev.filter(p => p.$id !== partId));
      setResults(prev => prev.filter(p => p.$id !== partId));
      toast.success('Part removed');
    } catch {
      toast.error('Failed to remove part');
    } finally {
      setActionId(null);
    }
  };

  // ── Clear all history ──
  const handleClearAll = async () => {
    setActionId('clear-all');
    try {
      await Promise.all(history.map(p => deletePartLookup(p.$id)));
      setHistory([]);
      setResults([]);
      toast.success('History cleared');
    } catch {
      toast.error('Failed to clear history');
    } finally {
      setActionId(null);
    }
  };

  // ── Add to Job ──
  const handleAddToJob = (part: PartLookup) => {
    setAddToJobPart(part);
    setSelectedJobId('');
    setShowAddToJob(true);
  };

  const confirmAddToJob = () => {
    if (!selectedJobId || !addToJobPart) return;
    const job = jobs.find(j => j.$id === selectedJobId);

    // Persist part-to-job association in localStorage
    try {
      const key = `job-parts-${selectedJobId}`;
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      existing.push({
        partId: addToJobPart.$id,
        partName: addToJobPart.name,
        partNumber: addToJobPart.partNumber,
        supplier: addToJobPart.supplier,
        price: addToJobPart.price,
        addedAt: new Date().toISOString(),
      });
      localStorage.setItem(key, JSON.stringify(existing));
    } catch { /* localStorage unavailable */ }

    toast.success(`Added to job: ${job?.title || 'Selected job'}`);
    setShowAddToJob(false);
    setAddToJobPart(null);
    setSelectedJobId('');
  };

  // ── Filtered history ──
  const filteredHistory = history.filter(part => {
    if (availabilityFilter !== 'all' && part.availability !== availabilityFilter) return false;
    if (supplierFilter !== 'all' && part.supplier !== supplierFilter) return false;
    return true;
  });

  // ── Displayed results based on active tab ──
  const displayedParts = activeTab === 'All Results' ? results : filteredHistory;

  // ── Availability helpers ──
  const availabilityLabel = (a: string) => a.replace(/_/g, ' ');

  // ── Loading state ──
  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="h-24 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        {[1, 2, 3].map(i => (
          <div key={i} className="h-32 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <PlanGate requiredPlan="starter" feature="Parts Assistant">
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* ── Header ── */}
      <ScrollAnimate>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Parts Assistant</h1>
          <p className="text-neutral-500 text-sm mt-1">Find the right part, every time.</p>
        </div>
      </ScrollAnimate>

      {/* ── Search Input ── */}
      <ScrollAnimate delay={0.1}>
        <Card>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                placeholder="Describe the part you need... e.g., 20-amp GFCI outlet"
                disabled={isSearching}
                className="w-full h-12 pl-10 pr-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 disabled:opacity-50"
              />
            </div>
            <Button
              variant={isRecording ? 'destructive' : 'secondary'}
              size="lg"
              onClick={handleVoice}
              disabled={isSearching || isTranscribing}
            >
              {isRecording ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </Button>
            <Button
              size="lg"
              onClick={() => handleSearch()}
              disabled={!query.trim() || isSearching || isTranscribing}
            >
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Find Parts'
              )}
            </Button>
          </div>

          {/* ── Voice status ── */}
          {isRecording && (
            <div className="mt-3 flex items-center gap-2 text-sm text-red-500">
              <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              Recording... Tap mic when done
            </div>
          )}
          {isTranscribing && (
            <div className="mt-3 flex items-center gap-2 text-sm text-brand-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Transcribing audio...
            </div>
          )}

          {/* ── Suggestion chips ── */}
          <div className="flex gap-2 mt-3 flex-wrap">
            {['14 gauge THHN wire', '20-amp GFCI outlet', '200A main breaker panel', '30A double-pole breaker', '12/2 NM-B Romex'].map(suggestion => (
              <button
                key={suggestion}
                onClick={() => handleSearch(suggestion)}
                disabled={isSearching}
                className="text-xs px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </Card>
      </ScrollAnimate>

      {/* ── Tabs ── */}
      <ScrollAnimate delay={0.15}>
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            {tabs.map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`text-sm px-4 py-2 rounded-lg transition-colors ${
                  activeTab === tab
                    ? 'bg-brand-500 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                {tab}
                {tab === 'History' && history.length > 0 && (
                  <span className="ml-1.5 text-xs opacity-70">({history.length})</span>
                )}
              </button>
            ))}
          </div>

          {/* ── Filter toggle (History tab only) ── */}
          {activeTab === 'History' && history.length > 0 && (
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Filter className="h-4 w-4 mr-1" />
                Filters
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearAll}
                disabled={actionId === 'clear-all'}
              >
                {actionId === 'clear-all' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                )}
                Clear All
              </Button>
            </div>
          )}
        </div>
      </ScrollAnimate>

      {/* ── Filters (History tab) ── */}
      {activeTab === 'History' && showFilters && (
        <ScrollAnimate delay={0.2}>
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Filter className="h-4 w-4 text-neutral-500" />
              <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Filter History</span>
              {(availabilityFilter !== 'all' || supplierFilter !== 'all') && (
                <button
                  onClick={() => { setAvailabilityFilter('all'); setSupplierFilter('all'); }}
                  className="text-xs text-brand-500 hover:text-brand-600 ml-auto"
                >
                  Clear filters
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-500">Availability</label>
                <div className="flex flex-wrap gap-1.5">
                  {availabilityFilters.map(f => (
                    <button
                      key={f}
                      onClick={() => setAvailabilityFilter(f)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                        availabilityFilter === f
                          ? 'bg-brand-500 text-white border-brand-500'
                          : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {availabilityLabel(f)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-500">Supplier</label>
                <div className="flex flex-wrap gap-1.5">
                  {supplierFilters.map(f => (
                    <button
                      key={f}
                      onClick={() => setSupplierFilter(f)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                        supplierFilter === f
                          ? 'bg-brand-500 text-white border-brand-500'
                          : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </ScrollAnimate>
      )}

      {/* ── Searching indicator ── */}
      {isSearching && (
        <Card className="text-center py-12">
          <Package className="h-8 w-8 text-brand-500 animate-pulse mx-auto mb-3" />
          <p className="text-sm text-neutral-500">Searching suppliers...</p>
          <p className="text-xs text-neutral-400 mt-1">AI is finding matching parts with pricing</p>
        </Card>
      )}

      {/* ── Results ── */}
      {displayedParts.map((part, i) => (
        <ScrollAnimate key={part.$id} delay={i * 0.05}>
          <Card className="hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <h3 className="font-medium text-neutral-900 dark:text-white text-sm">{part.name}</h3>
                  <Badge className={getStatusColor(part.availability)}>
                    {availabilityLabel(part.availability)}
                  </Badge>
                </div>
                <p className="text-xs text-neutral-500 font-mono mb-1">Part #{part.partNumber}</p>
                <p className="text-xs text-neutral-400">{part.description}</p>
                <div className="flex items-center gap-3 mt-2 text-xs text-neutral-500 flex-wrap">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />{part.supplier}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />{part.createdAt ? formatDate(part.createdAt) : ''}
                  </span>
                  {part.url && (
                    <a
                      href={part.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-brand-500 hover:text-brand-600"
                    >
                      <ExternalLink className="h-3 w-3" />Supplier Link
                    </a>
                  )}
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-lg font-bold text-neutral-900 dark:text-white">{formatCurrency(part.price)}</p>
                <div className="flex flex-col gap-1 mt-2">
                  <Button size="sm" variant="ghost" onClick={() => handleAddToJob(part)}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add to Job
                  </Button>
                  {activeTab === 'History' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeletePart(part.$id)}
                      disabled={actionId === part.$id}
                    >
                      {actionId === part.$id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </ScrollAnimate>
      ))}

      {/* ── Empty states ── */}
      {!isSearching && activeTab === 'All Results' && results.length === 0 && (
        <Card className="text-center py-16">
          <Package className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Find Parts</h3>
          <p className="text-sm text-neutral-500 max-w-sm mx-auto">
            Describe the part you need or use voice to search. AI will find matching parts with pricing and availability.
          </p>
        </Card>
      )}

      {!isSearching && activeTab === 'History' && filteredHistory.length === 0 && history.length > 0 && (
        <Card className="text-center py-12">
          <Filter className="h-8 w-8 text-neutral-300 dark:text-neutral-700 mx-auto mb-3" />
          <p className="text-sm text-neutral-500">No parts match your filters.</p>
          <button
            onClick={() => { setAvailabilityFilter('all'); setSupplierFilter('all'); }}
            className="text-xs text-brand-500 hover:text-brand-600 mt-2"
          >
            Clear filters
          </button>
        </Card>
      )}

      {!isSearching && activeTab === 'History' && filteredHistory.length === 0 && history.length === 0 && (
        <Card className="text-center py-12">
          <Clock className="h-8 w-8 text-neutral-300 dark:text-neutral-700 mx-auto mb-3" />
          <p className="text-sm text-neutral-500">No search history yet.</p>
          <p className="text-xs text-neutral-400 mt-1">Parts you search for will appear here.</p>
        </Card>
      )}

      {/* ── Add to Job Modal ── */}
      <Modal isOpen={showAddToJob} onClose={() => setShowAddToJob(false)} title="Add to Job" size="sm">
        <div className="space-y-4">
          {addToJobPart && (
            <div className="p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
              <p className="text-sm font-medium text-neutral-900 dark:text-white">{addToJobPart.name}</p>
              <p className="text-xs text-neutral-500 mt-0.5">Part #{addToJobPart.partNumber} — {formatCurrency(addToJobPart.price)}</p>
            </div>
          )}

          {jobs.length === 0 ? (
            <p className="text-sm text-neutral-500">No jobs found. Create a job first to add parts.</p>
          ) : (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Select Job</label>
              <div className="relative">
                <select
                  value={selectedJobId}
                  onChange={e => setSelectedJobId(e.target.value)}
                  className="w-full h-10 px-3 pr-8 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="">Choose a job...</option>
                  {jobs.map(job => (
                    <option key={job.$id} value={job.$id}>
                      {job.title} — {job.clientName || 'No client'}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 pointer-events-none" />
              </div>
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowAddToJob(false)}>
              Cancel
            </Button>
            <Button onClick={confirmAddToJob} disabled={!selectedJobId || jobs.length === 0}>
              Add to Job
            </Button>
          </div>
        </div>
      </Modal>
    </div>
    </PlanGate>
  );
}
