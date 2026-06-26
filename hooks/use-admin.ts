'use client';

import { useState, useEffect, useCallback } from 'react';
import type { PlatformStats, RevenueStats, AdminAnnouncement, AdminUser } from '@/types/admin';
import { authFetch } from '@/lib/auth-fetch';

// ── Platform Stats Hook ──────────────────────────────────

export function usePlatformStats() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await authFetch('/api/admin/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
        setError(null);
      } else {
        setError('Failed to load stats');
      }
    } catch {
      setError('Network error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, isLoading, error, refresh: fetchStats };
}

// ── Revenue Stats Hook ───────────────────────────────────

export function useRevenueStats() {
  const [stats, setStats] = useState<RevenueStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await authFetch('/api/admin/billing');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch {
        console.error('Failed to load revenue stats');
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  return { stats, isLoading };
}

// ── Announcements Hook ───────────────────────────────────

export function useAnnouncements() {
  const [announcements, setAnnouncements] = useState<AdminAnnouncement[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await authFetch('/api/admin/announcements');
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.data || []);
      }
    } catch {
      console.error('Failed to load announcements');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = useCallback(async (title: string, body: string, type: 'info' | 'warning' | 'success') => {
    const res = await authFetch('/api/admin/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, type, active: true }),
    });
    if (res.ok) {
      await refresh();
      return true;
    }
    return false;
  }, [refresh]);

  const toggleActive = useCallback(async (id: string, active: boolean) => {
    const res = await authFetch('/api/admin/announcements', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, active }),
    });
    if (res.ok) await refresh();
  }, [refresh]);

  const remove = useCallback(async (id: string) => {
    const res = await authFetch(`/api/admin/announcements?id=${id}`, { method: 'DELETE' });
    if (res.ok) await refresh();
  }, [refresh]);

  return { announcements, isLoading, create, toggleActive, remove, refresh };
}

// ── Users Hook ───────────────────────────────────────────

export function useAdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  const refresh = useCallback(async (query?: string) => {
    try {
      const url = query
        ? `/api/admin/users?search=${encodeURIComponent(query)}`
        : '/api/admin/users';
      const res = await authFetch(url);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.data || []);
      }
    } catch {
      console.error('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh(search || undefined);
  }, [refresh, search]);

  return { users, isLoading, search, setSearch, refresh };
}
