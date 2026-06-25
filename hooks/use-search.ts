'use client';

import { useState, useCallback } from 'react';
import { getAppwriteDatabases } from '@/lib/appwrite';
import { appwriteConfig } from '@/lib/appwrite-config';
import { Query } from 'appwrite';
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

const FETCH_LIMIT = 50;
const RESULT_LIMIT = 5;

// ─── Helpers ─────────────────────────────────────────────

function matches(trimmed: string, ...fields: (string | undefined | null)[]): boolean {
  const lower = trimmed.toLowerCase();
  return fields.some(f => f && f.toLowerCase().includes(lower));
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
      const allResults: SearchResult[] = [];
      const baseQueries = [Query.equal('userId', userId), Query.limit(FETCH_LIMIT)];

      // Search jobs
      try {
        const jobs = await databases.listDocuments(dbId, appwriteConfig.collections.jobs, baseQueries);
        for (const doc of jobs.documents) {
          const d = doc as Record<string, unknown>;
          const title = (d.title as string) || '';
          const clientName = (d.clientName as string) || '';
          const address = (d.address as string) || '';
          if (!matches(trimmed, title, clientName, address)) continue;
          if (allResults.filter(r => r.type === 'job').length >= RESULT_LIMIT) break;
          allResults.push({
            id: d.$id as string,
            type: 'job',
            title: title || 'Untitled Job',
            description: `Client: ${clientName || 'N/A'} — Status: ${d.status || 'draft'}`,
            href: '/jobs',
            status: d.status as string | undefined,
          });
        }
      } catch { /* jobs collection may not exist */ }

      // Search invoices
      try {
        const invoices = await databases.listDocuments(dbId, appwriteConfig.collections.invoices, baseQueries);
        for (const doc of invoices.documents) {
          const d = doc as Record<string, unknown>;
          const clientName = (d.clientName as string) || '';
          const notes = (d.notes as string) || '';
          if (!matches(trimmed, clientName, notes)) continue;
          if (allResults.filter(r => r.type === 'invoice').length >= RESULT_LIMIT) break;
          allResults.push({
            id: d.$id as string,
            type: 'invoice',
            title: `Invoice — ${clientName || 'N/A'}`,
            description: `$${(d.total as number) || 0} — Status: ${d.status || 'draft'}`,
            href: '/invoices',
            status: d.status as string | undefined,
          });
        }
      } catch { /* invoices collection may not exist */ }

      // Search code lookups
      try {
        const codeLookups = await databases.listDocuments(dbId, appwriteConfig.collections.codeLookups, baseQueries);
        for (const doc of codeLookups.documents) {
          const d = doc as Record<string, unknown>;
          const question = (d.question as string) || '';
          const answer = (d.answer as string) || '';
          const codeReference = (d.codeReference as string) || '';
          if (!matches(trimmed, question, answer, codeReference)) continue;
          if (allResults.filter(r => r.type === 'code_lookup').length >= RESULT_LIMIT) break;
          allResults.push({
            id: d.$id as string,
            type: 'code_lookup',
            title: question || 'Code Lookup',
            description: `${codeReference || ''} ${answer ? '— ' + answer.slice(0, 80) : ''}`,
            href: '/code-lookup',
          });
        }
      } catch { /* code_lookups collection may not exist */ }

      // Search parts
      try {
        const parts = await databases.listDocuments(dbId, appwriteConfig.collections.parts, baseQueries);
        for (const doc of parts.documents) {
          const d = doc as Record<string, unknown>;
          const name = (d.name as string) || '';
          const description = (d.description as string) || '';
          const partNumber = (d.partNumber as string) || '';
          const supplier = (d.supplier as string) || '';
          if (!matches(trimmed, name, description, partNumber, supplier)) continue;
          if (allResults.filter(r => r.type === 'part').length >= RESULT_LIMIT) break;
          allResults.push({
            id: d.$id as string,
            type: 'part',
            title: name || description || 'Part',
            description: `${partNumber || ''} ${supplier ? '— ' + supplier : ''}${d.price ? ' — $' + d.price : ''}`,
            href: '/parts',
          });
        }
      } catch { /* parts collection may not exist */ }

      // Search messages
      try {
        const messages = await databases.listDocuments(dbId, appwriteConfig.collections.messages, baseQueries);
        for (const doc of messages.documents) {
          const d = doc as Record<string, unknown>;
          const content = (d.content as string) || '';
          const clientName = (d.clientName as string) || '';
          const clientPhone = (d.clientPhone as string) || '';
          if (!matches(trimmed, content, clientName, clientPhone)) continue;
          if (allResults.filter(r => r.type === 'message').length >= RESULT_LIMIT) break;
          allResults.push({
            id: d.$id as string,
            type: 'message',
            title: `Message — ${clientName || clientPhone || 'Unknown'}`,
            description: (content || '').slice(0, 80),
            href: '/messages',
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
