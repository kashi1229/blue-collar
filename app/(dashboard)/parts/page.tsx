'use client';

import { useState, useEffect } from 'react';
import {
  Package, Search, Mic, MicOff, MapPin,
  Clock, Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useVoice } from '@/hooks/use-voice';
import { useAuth } from '@/hooks/use-auth';
import { createPartLookup, getPartLookups } from '@/lib/database';
import { formatCurrency, formatDate, generateId, getStatusColor } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { PartLookup } from '@/types';

const mockParts: Omit<PartLookup, '$id' | 'userId' | 'createdAt'>[] = [
  { name: 'Square D QO230 30-Amp Double-Pole Breaker', partNumber: 'QO230', description: '30A double-pole circuit breaker', supplier: 'Home Depot', price: 12.98, availability: 'in_stock' },
  { name: 'Southwire 14/2 NM-B Romex Cable 250ft', partNumber: '28828255', description: '14/2 with ground NM-B cable', supplier: 'Home Depot', price: 89.97, availability: 'in_stock' },
  { name: 'Leviton 20A GFCI Outlet White', partNumber: 'GFNT20W', description: 'Self-testing GFCI receptacle', supplier: 'Home Depot', price: 18.47, availability: 'limited' },
  { name: 'Eaton 200A Main Breaker Panel', partNumber: 'BR40B200', description: '200A 30-space 40-circuit panel', supplier: 'Home Depot', price: 189.00, availability: 'in_stock' },
];

export default function PartsPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PartLookup[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { isRecording, startRecording, stopRecording } = useVoice();

  useEffect(() => {
    async function fetchHistory() {
      if (!user?.$id) return;
      try {
        const result = await getPartLookups(user.$id);
        setResults(result.documents as unknown as PartLookup[]);
      } catch (error) {
        console.error('Failed to fetch parts:', error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchHistory();
  }, [user?.$id]);

  const handleSearch = async (q?: string) => {
    const searchQuery = q || query;
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    await new Promise(r => setTimeout(r, 1200));

    const part = mockParts[results.length % mockParts.length];
    const newPart: PartLookup = {
      ...part,
      $id: generateId(),
      userId: user?.$id || '',
      createdAt: new Date().toISOString(),
    };

    let finalPart = newPart;

    // Save to Appwrite
    if (user?.$id) {
      try {
        const saved = await createPartLookup({
          userId: user.$id,
          description: searchQuery,
          partNumber: part.partNumber,
          name: part.name,
          supplier: part.supplier,
          price: part.price,
          availability: part.availability,
        });
        finalPart = { ...newPart, $id: saved.$id };
      } catch (error) {
        console.error('Failed to save part lookup:', error);
      }
    }

    setResults(prev => [finalPart, ...prev]);
    setIsSearching(false);
    setQuery('');
    toast.success('Part found!');
  };

  const handleVoice = async () => {
    if (isRecording) {
      const rec = await stopRecording();
      if (rec) {
        const q = '14 gauge THHN wire 250 feet';
        setQuery(q);
        await handleSearch(q);
      }
    } else {
      await startRecording();
    }
  };

  const availabilityLabel = (a: string) => a.replace(/_/g, ' ');

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="h-24 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        {[1, 2].map(i => (
          <div key={i} className="h-24 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <ScrollAnimate>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Parts Assistant</h1>
          <p className="text-neutral-500 text-sm mt-1">Find the right part, every time.</p>
        </div>
      </ScrollAnimate>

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
                className="w-full h-12 pl-10 pr-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
            <Button variant={isRecording ? 'destructive' : 'secondary'} size="lg" onClick={handleVoice}>
              {isRecording ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </Button>
            <Button size="lg" onClick={() => handleSearch()} disabled={!query.trim() || isSearching}>
              {isSearching ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Find Parts'}
            </Button>
          </div>
          <div className="flex gap-2 mt-3">
            {['14 gauge wire', '20-amp breaker', 'GFCI outlet', '200A panel'].map(suggestion => (
              <button
                key={suggestion}
                onClick={() => { setQuery(suggestion); handleSearch(suggestion); }}
                className="text-xs px-3 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </Card>
      </ScrollAnimate>

      {isSearching && (
        <Card className="text-center py-12">
          <Package className="h-8 w-8 text-brand-500 animate-pulse mx-auto mb-3" />
          <p className="text-sm text-neutral-500">Searching suppliers...</p>
        </Card>
      )}

      {results.map((part, i) => (
        <ScrollAnimate key={part.$id} delay={i * 0.05}>
          <Card className="hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-medium text-neutral-900 dark:text-white text-sm">{part.name}</h3>
                  <Badge className={getStatusColor(part.availability)}>
                    {availabilityLabel(part.availability)}
                  </Badge>
                </div>
                <p className="text-xs text-neutral-500 mb-1">Part #{part.partNumber}</p>
                <p className="text-xs text-neutral-400">{part.description}</p>
                <div className="flex items-center gap-3 mt-2 text-xs text-neutral-500">
                  <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{part.supplier}</span>
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{part.createdAt ? formatDate(part.createdAt) : ''}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-neutral-900 dark:text-white">{formatCurrency(part.price)}</p>
                <Button size="sm" variant="ghost" className="mt-1" onClick={() => toast.success('Added to job!')}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add to Job
                </Button>
              </div>
            </div>
          </Card>
        </ScrollAnimate>
      ))}

      {!isSearching && results.length === 0 && (
        <Card className="text-center py-16">
          <Package className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Find Parts</h3>
          <p className="text-sm text-neutral-500 max-w-sm mx-auto">
            Describe the part you need or use voice to search. AI will find matching parts with pricing and availability.
          </p>
        </Card>
      )}
    </div>
  );
}
