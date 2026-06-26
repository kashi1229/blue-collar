'use client';

import { useState, useEffect } from 'react';
import {
  CreditCard, TrendingUp, DollarSign, Clock, Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { authFetch } from '@/lib/auth-fetch';
import { formatCurrency } from '@/lib/utils';

interface RevenueStats {
  totalRevenue: number;
  monthlyRevenue: number;
  pendingAmount: number;
  totalInvoices: number;
}

export default function AdminBillingPage() {
  const [stats, setStats] = useState<RevenueStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await authFetch('/api/admin/billing');
        if (res.ok) {
          const data = await res.json();
          setStats(data.data);
        }
      } catch {
        console.error('Failed to fetch billing stats');
      } finally {
        setIsLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <ScrollAnimate>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Billing Overview</h1>
          <p className="text-neutral-500 text-sm mt-1">Platform revenue and payment tracking</p>
        </div>
      </ScrollAnimate>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ScrollAnimate delay={0.05}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-500">Total Revenue</p>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {formatCurrency(stats?.totalRevenue || 0)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500" />
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.1}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-500">This Month</p>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {formatCurrency(stats?.monthlyRevenue || 0)}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-500" />
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.15}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-500">Pending</p>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {formatCurrency(stats?.pendingAmount || 0)}
                </p>
              </div>
              <Clock className="h-8 w-8 text-amber-500" />
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.2}>
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-500">Total Invoices</p>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white">
                  {stats?.totalInvoices || 0}
                </p>
              </div>
              <CreditCard className="h-8 w-8 text-purple-500" />
            </div>
          </Card>
        </ScrollAnimate>
      </div>

      <ScrollAnimate delay={0.25}>
        <Card>
          <h3 className="text-sm font-medium text-neutral-500 mb-4">Stripe Dashboard</h3>
          <p className="text-sm text-neutral-700 dark:text-neutral-300 mb-4">
            For detailed payment processing, refunds, and bank payouts, use the Stripe Dashboard directly.
          </p>
          <a
            href="https://dashboard.stripe.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <CreditCard className="h-4 w-4" />
            Open Stripe Dashboard
          </a>
        </Card>
      </ScrollAnimate>
    </div>
  );
}
