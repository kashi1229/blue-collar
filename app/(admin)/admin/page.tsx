'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users, CreditCard, Briefcase, TrendingUp,
  ArrowRight, UserPlus,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useAuth } from '@/hooks/use-auth';
import { authFetch } from '@/lib/auth-fetch';
import { formatCurrency, formatDate } from '@/lib/utils';

interface PlatformStats {
  totalUsers: number;
  usersByPlan: Record<string, number>;
  usersByTrade: Record<string, number>;
  recentUsers: Array<{
    $id: string;
    name: string;
    email: string;
    plan: string;
    trade: string;
    $createdAt: string;
  }>;
}

interface RevenueStats {
  totalRevenue: number;
  monthlyRevenue: number;
  pendingAmount: number;
  totalInvoices: number;
}

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [revenue, setRevenue] = useState<RevenueStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [statsRes, revenueRes] = await Promise.all([
          authFetch('/api/admin/stats'),
          authFetch('/api/admin/billing'),
        ]);

        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData.data);
        }
        if (revenueRes.ok) {
          const revenueData = await revenueRes.json();
          setRevenue(revenueData.data);
        }
      } catch {
        console.error('Failed to fetch admin stats');
      } finally {
        setIsLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Welcome */}
      <ScrollAnimate>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">
            Admin Overview
          </h1>
          <p className="text-neutral-500 text-sm mt-1">
            Welcome back, {user?.name}. Here&apos;s your platform at a glance.
          </p>
        </div>
      </ScrollAnimate>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ScrollAnimate delay={0.05}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-500">Total Users</p>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {stats?.totalUsers || 0}
                </p>
              </div>
              <Users className="h-8 w-8 text-brand-500" />
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.1}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-500">Monthly Revenue</p>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {formatCurrency(revenue?.monthlyRevenue || 0)}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.15}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-500">Total Revenue</p>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {formatCurrency(revenue?.totalRevenue || 0)}
                </p>
              </div>
              <CreditCard className="h-8 w-8 text-blue-500" />
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.2}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-500">Pending Amount</p>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {formatCurrency(revenue?.pendingAmount || 0)}
                </p>
              </div>
              <Briefcase className="h-8 w-8 text-amber-500" />
            </div>
          </Card>
        </ScrollAnimate>
      </div>

      {/* Users by Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ScrollAnimate delay={0.25}>
          <Card>
            <h3 className="text-sm font-medium text-neutral-500 mb-4">Users by Plan</h3>
            <div className="space-y-3">
              {['free', 'starter', 'pro', 'business'].map(plan => {
                const count = stats?.usersByPlan?.[plan] || 0;
                const total = stats?.totalUsers || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={plan} className="flex items-center gap-3">
                    <div className="w-20 text-sm text-neutral-700 dark:text-neutral-300 capitalize">{plan}</div>
                    <div className="flex-1 h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="w-16 text-right text-sm text-neutral-500">
                      {count} ({pct}%)
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.3}>
          <Card>
            <h3 className="text-sm font-medium text-neutral-500 mb-4">Users by Trade</h3>
            <div className="space-y-3">
              {['electrician', 'plumber', 'hvac', 'general'].map(trade => {
                const count = stats?.usersByTrade?.[trade] || 0;
                const total = stats?.totalUsers || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={trade} className="flex items-center gap-3">
                    <div className="w-24 text-sm text-neutral-700 dark:text-neutral-300 capitalize">{trade}</div>
                    <div className="flex-1 h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="w-16 text-right text-sm text-neutral-500">
                      {count} ({pct}%)
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </ScrollAnimate>
      </div>

      {/* Recent Users */}
      <ScrollAnimate delay={0.35}>
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-neutral-500">Recent Signups</h3>
            <Link href="/admin/users" className="text-xs text-brand-500 hover:text-brand-600 flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {stats?.recentUsers?.length === 0 && (
              <p className="text-sm text-neutral-400 text-center py-4">No users yet</p>
            )}
            {stats?.recentUsers?.map(u => (
              <div key={u.$id} className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
                <div className="flex items-center gap-3">
                  <UserPlus className="h-4 w-4 text-neutral-400" />
                  <div>
                    <div className="text-sm font-medium text-neutral-900 dark:text-white">{u.name || 'Unnamed'}</div>
                    <div className="text-xs text-neutral-500">{u.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={u.plan === 'free' ? 'default' : 'success'} className="text-xs capitalize">
                    {u.plan}
                  </Badge>
                  <span className="text-xs text-neutral-400">{formatDate(u.$createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </ScrollAnimate>

      {/* Quick Actions */}
      <ScrollAnimate delay={0.4}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link href="/admin/users">
            <Card className="hover:shadow-md transition-shadow cursor-pointer text-center py-6">
              <Users className="h-6 w-6 text-brand-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-neutral-900 dark:text-white">Manage Users</p>
            </Card>
          </Link>
          <Link href="/admin/billing">
            <Card className="hover:shadow-md transition-shadow cursor-pointer text-center py-6">
              <CreditCard className="h-6 w-6 text-green-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-neutral-900 dark:text-white">Billing</p>
            </Card>
          </Link>
          <Link href="/admin/invitations">
            <Card className="hover:shadow-md transition-shadow cursor-pointer text-center py-6">
              <UserPlus className="h-6 w-6 text-blue-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-neutral-900 dark:text-white">Invitations</p>
            </Card>
          </Link>
          <Link href="/admin/content">
            <Card className="hover:shadow-md transition-shadow cursor-pointer text-center py-6">
              <TrendingUp className="h-6 w-6 text-purple-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-neutral-900 dark:text-white">Content</p>
            </Card>
          </Link>
        </div>
      </ScrollAnimate>
    </div>
  );
}
