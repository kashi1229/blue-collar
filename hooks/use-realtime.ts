'use client';

import { useEffect, useRef } from 'react';
import { getClient, appwriteConfig } from '@/lib/appwrite';

// ─── Types ──────────────────────────────────────────────

interface RealtimePayload {
  events: string[];
  payload: Record<string, unknown>;
}

interface UseRealtimeOptions {
  collection: keyof typeof appwriteConfig.collections;
  documentId?: string;
  onCreate?: (payload: Record<string, unknown>) => void;
  onUpdate?: (payload: Record<string, unknown>) => void;
  onDelete?: (payload: Record<string, unknown>) => void;
  enabled?: boolean;
}

// ─── Hook ───────────────────────────────────────────────

export function useRealtime({
  collection,
  documentId,
  onCreate,
  onUpdate,
  onDelete,
  enabled = true,
}: UseRealtimeOptions) {
  const onCreateRef = useRef(onCreate);
  const onUpdateRef = useRef(onUpdate);
  const onDeleteRef = useRef(onDelete);

  // Keep refs fresh without triggering re-renders
  useEffect(() => {
    onCreateRef.current = onCreate;
  }, [onCreate]);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);
  useEffect(() => {
    onDeleteRef.current = onDelete;
  }, [onDelete]);

  useEffect(() => {
    if (!enabled) return;

    const collectionId = appwriteConfig.collections[collection];
    if (!collectionId) return;

    const channel = documentId
      ? `databases.${appwriteConfig.databaseId}.${collectionId}.${documentId}`
      : `databases.${appwriteConfig.databaseId}.${collectionId}`;

    const client = getClient();
    const unsubscribe = client.subscribe(channel, (response: RealtimePayload) => {
      const events = response.events || [];

      if (events.some(e => e.endsWith('.create'))) {
        onCreateRef.current?.(response.payload);
      }
      if (events.some(e => e.endsWith('.update'))) {
        onUpdateRef.current?.(response.payload);
      }
      if (events.some(e => e.endsWith('.delete'))) {
        onDeleteRef.current?.(response.payload);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [collection, documentId, enabled]);
}

// ─── Convenience Hook for Multiple Collections ──────────

interface ChannelConfig {
  collection: keyof typeof appwriteConfig.collections;
  onCreate?: (payload: Record<string, unknown>) => void;
  onUpdate?: (payload: Record<string, unknown>) => void;
  onDelete?: (payload: Record<string, unknown>) => void;
}

interface UseMultiRealtimeOptions {
  channels: ChannelConfig[];
  enabled?: boolean;
}

export function useMultiRealtime({ channels, enabled = true }: UseMultiRealtimeOptions) {
  const channelsRef = useRef<ChannelConfig[]>(channels);

  // Keep refs fresh without triggering re-renders
  useEffect(() => {
    channelsRef.current = channels;
  }, [channels]);

  useEffect(() => {
    if (!enabled) return;

    const unsubscribers = channelsRef.current.map((channel) => {
      const collectionId = appwriteConfig.collections[channel.collection];
      if (!collectionId) return () => {};

      const realtimeChannel = `databases.${appwriteConfig.databaseId}.${collectionId}`;
      const client = getClient();

      return client.subscribe(realtimeChannel, (response: RealtimePayload) => {
        const events = response.events || [];

        // Find the matching channel config by collection
        const config = channelsRef.current.find(
          c => c.collection === channel.collection
        );
        if (!config) return;

        if (events.some(e => e.endsWith('.create'))) {
          config.onCreate?.(response.payload);
        }
        if (events.some(e => e.endsWith('.update'))) {
          config.onUpdate?.(response.payload);
        }
        if (events.some(e => e.endsWith('.delete'))) {
          config.onDelete?.(response.payload);
        }
      });
    });

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, [enabled, channels.length]);
}
