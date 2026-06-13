'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { getAppwriteDatabases, appwriteConfig, Query } from '@/lib/appwrite';
import { useAuth } from '@/hooks/use-auth';

// ─── Types ───────────────────────────────────────────────

export type NotificationType = 'invoice_overdue' | 'invoice_sent' | 'payment_received' | 'quote_pending' | 'new_message' | 'job_completed';

export interface Notification {
  readonly id: string;
  readonly type: NotificationType;
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly timestamp: string;
  readonly read: boolean;
  readonly priority: 'high' | 'medium' | 'low';
}

interface NotificationsState {
  notifications: Notification[];
  isLoading: boolean;
  error: string | null;
  unreadCount: number;
}

// ─── Helpers ─────────────────────────────────────────────

const STORAGE_KEY = 'bca_read_notifications';

function getReadNotifications(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

function saveReadNotifications(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch { /* ignore */ }
}

function formatRelativeTime(timestamp: string): string {
  const now = new Date();
  const then = new Date(timestamp);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return then.toLocaleDateString();
}

// ─── Hook ────────────────────────────────────────────────

export function useNotifications() {
  const { user } = useAuth();
  const [state, setState] = useState<NotificationsState>({
    notifications: [],
    isLoading: false,
    error: null,
    unreadCount: 0,
  });
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  // Load read IDs from localStorage on mount
  useEffect(() => {
    setReadIds(getReadNotifications());
  }, []);

  // Fetch and derive notifications
  const fetchNotifications = useCallback(async () => {
    if (!user?.$id) return;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const databases = getAppwriteDatabases();
      const dbId = appwriteConfig.databaseId;
      const userId = user.$id;
      const notifications: Notification[] = [];

      // Fetch overdue invoices
      try {
        const invoices = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.invoices,
          [
            Query.equal('userId', userId),
            Query.equal('status', 'overdue'),
            Query.limit(5),
          ]
        );
        for (const doc of invoices.documents) {
          const d = doc as Record<string, unknown>;
          notifications.push({
            id: `invoice-overdue-${d.$id}`,
            type: 'invoice_overdue',
            title: 'Invoice Overdue',
            description: `Invoice for ${d.clientName || 'client'} ($${(d.total as number) || 0}) is past due`,
            href: '/invoices',
            timestamp: (d.dueDate as string) || new Date().toISOString(),
            read: readIds.has(`invoice-overdue-${d.$id}`),
            priority: 'high',
          });
        }
      } catch { /* invoices collection may not exist */ }

      // Fetch recently sent invoices (last 24h)
      try {
        const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
        const invoices = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.invoices,
          [
            Query.equal('userId', userId),
            Query.equal('status', 'sent'),
            Query.greaterThan('createdAt', oneDayAgo),
            Query.limit(3),
          ]
        );
        for (const doc of invoices.documents) {
          const d = doc as Record<string, unknown>;
          notifications.push({
            id: `invoice-sent-${d.$id}`,
            type: 'invoice_sent',
            title: 'Invoice Sent',
            description: `Invoice for ${d.clientName || 'client'} was sent successfully`,
            href: '/invoices',
            timestamp: (d.createdAt as string) || new Date().toISOString(),
            read: readIds.has(`invoice-sent-${d.$id}`),
            priority: 'medium',
          });
        }
      } catch { /* ignore */ }

      // Fetch recently paid invoices (last 24h)
      try {
        const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
        const invoices = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.invoices,
          [
            Query.equal('userId', userId),
            Query.equal('status', 'paid'),
            Query.greaterThan('createdAt', oneDayAgo),
            Query.limit(3),
          ]
        );
        for (const doc of invoices.documents) {
          const d = doc as Record<string, unknown>;
          notifications.push({
            id: `payment-received-${d.$id}`,
            type: 'payment_received',
            title: 'Payment Received',
            description: `Payment of $${(d.total as number) || 0} received from ${d.clientName || 'client'}`,
            href: '/invoices',
            timestamp: (d.paidAt as string) || (d.createdAt as string) || new Date().toISOString(),
            read: readIds.has(`payment-received-${d.$id}`),
            priority: 'medium',
          });
        }
      } catch { /* ignore */ }

      // Fetch pending quotes (sent, awaiting response)
      try {
        const quotes = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.quotes,
          [
            Query.equal('userId', userId),
            Query.equal('status', 'sent'),
            Query.limit(3),
          ]
        );
        for (const doc of quotes.documents) {
          const d = doc as Record<string, unknown>;
          notifications.push({
            id: `quote-pending-${d.$id}`,
            type: 'quote_pending',
            title: 'Quote Awaiting Response',
            description: `Quote ($${(d.total as number) || 0}) sent, awaiting client response`,
            href: '/jobs',
            timestamp: (d.createdAt as string) || new Date().toISOString(),
            read: readIds.has(`quote-pending-${d.$id}`),
            priority: 'low',
          });
        }
      } catch { /* quotes collection may not exist */ }

      // Fetch recent inbound messages (last 24h)
      try {
        const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
        const messages = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.messages,
          [
            Query.equal('userId', userId),
            Query.equal('direction', 'inbound'),
            Query.greaterThan('sentAt', oneDayAgo),
            Query.limit(5),
          ]
        );
        for (const doc of messages.documents) {
          const d = doc as Record<string, unknown>;
          notifications.push({
            id: `message-${d.$id}`,
            type: 'new_message',
            title: `New Message — ${d.clientName || d.clientPhone || 'Unknown'}`,
            description: (d.content as string || '').slice(0, 60),
            href: '/messages',
            timestamp: (d.sentAt as string) || new Date().toISOString(),
            read: readIds.has(`message-${d.$id}`),
            priority: 'medium',
          });
        }
      } catch { /* messages collection may not exist */ }

      // Fetch recently completed jobs (last 24h)
      try {
        const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
        const jobs = await databases.listDocuments(
          dbId,
          appwriteConfig.collections.jobs,
          [
            Query.equal('userId', userId),
            Query.equal('status', 'completed'),
            Query.greaterThan('createdAt', oneDayAgo),
            Query.limit(3),
          ]
        );
        for (const doc of jobs.documents) {
          const d = doc as Record<string, unknown>;
          notifications.push({
            id: `job-completed-${d.$id}`,
            type: 'job_completed',
            title: 'Job Completed',
            description: `"${d.title || 'Job'}" marked as completed`,
            href: '/jobs',
            timestamp: (d.completedAt as string) || (d.createdAt as string) || new Date().toISOString(),
            read: readIds.has(`job-completed-${d.$id}`),
            priority: 'low',
          });
        }
      } catch { /* ignore */ }

      // Sort by timestamp (newest first)
      notifications.sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      const unreadCount = notifications.filter(n => !n.read).length;

      setState({
        notifications,
        isLoading: false,
        error: null,
        unreadCount,
      });
    } catch (err) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to load notifications',
      }));
    }
  }, [user?.$id, readIds]);

  // Fetch on mount and every 60 seconds
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Mark single notification as read
  const markAsRead = useCallback((notificationId: string) => {
    setReadIds(prev => {
      const next = new Set(prev);
      next.add(notificationId);
      saveReadNotifications(next);
      return next;
    });
  }, []);

  // Mark all as read
  const markAllAsRead = useCallback(() => {
    setReadIds(prev => {
      const next = new Set(prev);
      state.notifications.forEach(n => next.add(n.id));
      saveReadNotifications(next);
      return next;
    });
  }, [state.notifications]);

  // Clear all notifications (mark all as read + hide)
  const clearAll = useCallback(() => {
    markAllAsRead();
  }, [markAllAsRead]);

  const unreadCount = useMemo(() =>
    state.notifications.filter(n => !n.read).length,
    [state.notifications]
  );

  return {
    notifications: state.notifications,
    unreadCount,
    isLoading: state.isLoading,
    error: state.error,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    clearAll,
    formatRelativeTime,
  };
}
