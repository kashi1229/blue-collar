'use client';

import { useState, useCallback } from 'react';
import { getAppwriteDatabases, appwriteConfig, Query } from '@/lib/appwrite';
import { useAuth } from '@/hooks/use-auth';

// ─── Types ───────────────────────────────────────────────

export interface SearchResult {
  readonly id: string;
  readonly type: 'job' | 'invoice' | 'code_lookup' | 'part' | 'message';
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly timestamp?: string;
  readonly status?: string;
}

interface SearchState {
  results: SearchResult[];
  isLoading: boolean;
  error: string | null;
  query: string;
}

// ─── Hook ────────────────────────────────────────────────

export function useSearch() {
  const { user } = useAuth();
  const [state, setState] = useState<SearchState>({
    results: [],
    isLoading: false,
    error: null,
    query: '',
  });

  const search = useCallback(async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed || !user?.$id) {
      setState(prev => ({ ...prev, results: [], query: trimmed }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null, query: trimmed }));

    try {
      const databases = getAppwriteDatabases();
      const dbId = appwriteConfig.databaseId;
      const userId = user.$id;
      const limit = 5;
      const allResults: SearchResult[] = [];

      // Search jobs
      try {
        const jobs = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.jobs,
          [
            Query.equal('userId', userId),
            Query.or([
              Query.search('title', trimmed),
              Query.search('clientName', trimmed),
              Query.search('address', trimmed),
            ]),
            Query.limit(limit),
          ]
        );
        for (const doc of jobs.documents) {
          const d = doc as Record<string, unknown>;
          allResults.push({
            id: d.$id as string,
            type: 'job',
            title: (d.title as string) || 'Untitled Job',
            description: `Client: ${d.clientName || 'N/A'} — Status: ${d.status || 'draft'}`,
            href: '/jobs',
            timestamp: d.createdAt as string | undefined,
            status: d.status as string | undefined,
          });
        }
      } catch { /* jobs collection may not exist */ }

      // Search invoices
      try {
        const invoices = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.invoices,
          [
            Query.equal('userId', userId),
            Query.or([
              Query.search('clientName', trimmed),
              Query.search('notes', trimmed),
            ]),
            Query.limit(limit),
          ]
        );
        for (const doc of invoices.documents) {
          const d = doc as Record<string, unknown>;
          allResults.push({
            id: d.$id as string,
            type: 'invoice',
            title: `Invoice — ${d.clientName || 'N/A'}`,
            description: `$${(d.total as number) || 0} — Status: ${d.status || 'draft'}`,
            href: '/invoices',
            timestamp: d.createdAt as string | undefined,
            status: d.status as string | undefined,
          });
        }
      } catch { /* invoices collection may not exist */ }

      // Search code lookups
      try {
        const codeLookups = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.codeLookups,
          [
            Query.equal('userId', userId),
            Query.or([
              Query.search('question', trimmed),
              Query.search('answer', trimmed),
              Query.search('codeReference', trimmed),
            ]),
            Query.limit(limit),
          ]
        );
        for (const doc of codeLookups.documents) {
          const d = doc as Record<string, unknown>;
          allResults.push({
            id: d.$id as string,
            type: 'code_lookup',
            title: (d.question as string) || 'Code Lookup',
            description: `${d.codeReference || ''} — ${(d.answer as string || '').slice(0, 80)}...`,
            href: '/code-lookup',
            timestamp: d.createdAt as string | undefined,
          });
        }
      } catch { /* code_lookups collection may not exist */ }

      // Search parts
      try {
        const parts = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.parts,
          [
            Query.equal('userId', userId),
            Query.or([
              Query.search('description', trimmed),
              Query.search('name', trimmed),
              Query.search('partNumber', trimmed),
              Query.search('supplier', trimmed),
            ]),
            Query.limit(limit),
          ]
        );
        for (const doc of parts.documents) {
          const d = doc as Record<string, unknown>;
          allResults.push({
            id: d.$id as string,
            type: 'part',
            title: (d.name as string) || (d.description as string) || 'Part',
            description: `${d.partNumber || ''} — ${d.supplier || ''} — $${(d.price as number) || 0}`,
            href: '/parts',
            timestamp: d.createdAt as string | undefined,
          });
        }
      } catch { /* parts collection may not exist */ }

      // Search messages
      try {
        const messages = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.messages,
          [
            Query.equal('userId', userId),
            Query.or([
              Query.search('content', trimmed),
              Query.search('clientName', trimmed),
              Query.search('clientPhone', trimmed),
            ]),
            Query.limit(limit),
          ]
        );
        for (const doc of messages.documents) {
          const d = doc as Record<string, unknown>;
          allResults.push({
            id: d.$id as string,
            type: 'message',
            title: `Message — ${d.clientName || d.clientPhone || 'Unknown'}`,
            description: (d.content as string || '').slice(0, 80),
            href: '/messages',
            timestamp: d.sentAt as string | undefined,
          });
        }
      } catch { /* messages collection may not exist */ }

      setState(prev => ({ ...prev, results: allResults, isLoading: false }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Search failed',
      }));
    }
  }, [user?.$id]);

  const clearSearch = useCallback(() => {
    setState({ results: [], isLoading: false, error: null, query: '' });
  }, []);

  return {
    results: state.results,
    isLoading: state.isLoading,
    error: state.error,
    query: state.query,
    search,
    clearSearch,
  };
}
