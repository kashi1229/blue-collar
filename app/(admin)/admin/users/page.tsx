'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users, Search, ChevronRight, Filter, Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { authFetch } from '@/lib/auth-fetch';
import { formatDate } from '@/lib/utils';

interface AdminUser {
  $id: string;
  name: string;
  email: string;
  plan: string;
  trade: string;
  role: string;
  $createdAt: string;
}

const planFilters = ['all', 'free', 'starter', 'pro', 'business'] as const;
const tradeFilters = ['all', 'electrician', 'plumber', 'hvac', 'general'] as const;

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [tradeFilter, setTradeFilter] = useState<string>('all');

  useEffect(() => {
    async function fetchUsers() {
      try {
        const res = await authFetch('/api/admin/users');
        if (res.ok) {
          const data = await res.json();
          setUsers(data.data);
        }
      } catch {
        console.error('Failed to fetch users');
      } finally {
        setIsLoading(false);
      }
    }
    fetchUsers();
  }, []);

  const filtered = users.filter(u => {
    if (planFilter !== 'all' && u.plan !== planFilter) return false;
    if (tradeFilter !== 'all' && u.trade !== tradeFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!u.name?.toLowerCase().includes(q) && !u.email?.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-6xl mx-auto">
        <div className="h-12 bg-neutral-200 dark:bg-neutral-800 rounded-lg animate-pulse" />
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="h-16 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <ScrollAnimate>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">User Management</h1>
          <p className="text-neutral-500 text-sm mt-1">{users.length} total users</p>
        </div>
      </ScrollAnimate>

      {/* Search & Filters */}
      <ScrollAnimate delay={0.05}>
        <Card>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full h-10 pl-10 pr-4 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={planFilter}
                onChange={e => setPlanFilter(e.target.value)}
                className="h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {planFilters.map(f => (
                  <option key={f} value={f}>{f === 'all' ? 'All Plans' : f}</option>
                ))}
              </select>
              <select
                value={tradeFilter}
                onChange={e => setTradeFilter(e.target.value)}
                className="h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {tradeFilters.map(f => (
                  <option key={f} value={f}>{f === 'all' ? 'All Trades' : f}</option>
                ))}
              </select>
            </div>
          </div>
        </Card>
      </ScrollAnimate>

      {/* User List */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <Card className="text-center py-12">
            <Users className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
            <p className="text-sm text-neutral-500">No users found</p>
          </Card>
        )}
        {filtered.map((u, i) => (
          <ScrollAnimate key={u.$id} delay={0.05 * Math.min(i, 5)}>
            <Link href={`/admin/users/${u.$id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center text-sm font-medium text-neutral-600 dark:text-neutral-300 shrink-0">
                      {(u.name || u.email || '?')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-neutral-900 dark:text-white truncate">
                          {u.name || 'Unnamed'}
                        </span>
                        {u.role === 'super_admin' && (
                          <Badge variant="error" className="text-[10px]">Admin</Badge>
                        )}
                      </div>
                      <div className="text-xs text-neutral-500 truncate">{u.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:flex items-center gap-2">
                      <Badge variant={u.plan === 'free' ? 'default' : 'success'} className="text-xs capitalize">
                        {u.plan}
                      </Badge>
                      <Badge variant="info" className="text-xs capitalize">{u.trade}</Badge>
                    </div>
                    <span className="text-xs text-neutral-400 hidden sm:block">{formatDate(u.$createdAt)}</span>
                    <ChevronRight className="h-4 w-4 text-neutral-400" />
                  </div>
                </div>
              </Card>
            </Link>
          </ScrollAnimate>
        ))}
      </div>
    </div>
  );
}
