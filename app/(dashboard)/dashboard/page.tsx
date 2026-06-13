'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

import {
  Mic, FileText, Search, TrendingUp, Clock,
  DollarSign, Briefcase, ArrowRight,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { formatCurrency, getStatusColor, getStatusLabel } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { useMultiRealtime } from '@/hooks/use-realtime';
import { getJobs, getInvoices } from '@/lib/database';
import type { Job, Invoice } from '@/types';

const quickActions = [
  { label: 'New Estimate', icon: Mic, href: '/estimator', color: 'bg-brand-500 hover:bg-brand-600' },
  { label: 'Search Codes', icon: Search, href: '/code-lookup', color: 'bg-neutral-800 hover:bg-neutral-700 dark:bg-neutral-700 dark:hover:bg-neutral-600' },
  { label: 'New Invoice', icon: FileText, href: '/invoices/create', color: 'bg-neutral-800 hover:bg-neutral-700 dark:bg-neutral-700 dark:hover:bg-neutral-600' },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const firstName = user?.name?.split(' ')[0] || 'there';

  // Real-time subscriptions for live updates
  useMultiRealtime({
    channels: [
      {
        collection: 'jobs',
        onCreate: (payload) => {
          const job = payload as unknown as Job;
          if (job.userId === user?.$id) {
            setJobs(prev => [job, ...prev]);
          }
        },
        onUpdate: (payload) => {
          const job = payload as unknown as Job;
          if (job.userId === user?.$id) {
            setJobs(prev => prev.map(j => j.$id === job.$id ? job : j));
          }
        },
        onDelete: (payload) => {
          const jobId = payload.$id as string;
          setJobs(prev => prev.filter(j => j.$id !== jobId));
        },
      },
      {
        collection: 'invoices',
        onCreate: (payload) => {
          const invoice = payload as unknown as Invoice;
          if (invoice.userId === user?.$id) {
            setInvoices(prev => [invoice, ...prev]);
          }
        },
        onUpdate: (payload) => {
          const invoice = payload as unknown as Invoice;
          if (invoice.userId === user?.$id) {
            setInvoices(prev => prev.map(i => i.$id === invoice.$id ? invoice : i));
          }
        },
        onDelete: (payload) => {
          const invoiceId = payload.$id as string;
          setInvoices(prev => prev.filter(i => i.$id !== invoiceId));
        },
      },
    ],
    enabled: !!user?.$id,
  });

  useEffect(() => {
    async function fetchData() {
      if (!user?.$id) return;
      try {
        const [jobsResult, invoicesResult] = await Promise.all([
          getJobs(user.$id),
          getInvoices(user.$id),
        ]);
        setJobs(jobsResult.documents as unknown as Job[]);
        setInvoices(invoicesResult.documents as unknown as Invoice[]);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [user?.$id]);

  const totalJobs = jobs.length;
  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0);
  const pendingAmount = invoices.filter(i => i.status === 'sent' || i.status === 'overdue').reduce((sum, i) => sum + i.total, 0);
  const activeJobs = jobs.filter(j => j.status === 'in_progress').length;

  const recentJobs = [...jobs]
    .sort((a, b) => (b.createdAt ?? b.$id).localeCompare(a.createdAt ?? a.$id))
    .slice(0, 5);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-24 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ScrollAnimate>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">
            Welcome back, {firstName} 👋
          </h1>
          <p className="text-neutral-500 text-sm mt-1">Here&apos;s what&apos;s happening with your business today.</p>
        </div>
      </ScrollAnimate>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ScrollAnimate delay={0}>
          <Card className="hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-neutral-500">Total Jobs</p>
                <p className="text-2xl font-bold text-neutral-900 dark:text-white mt-1">{totalJobs}</p>
                <p className="text-xs text-neutral-400 mt-1">{activeJobs} active</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Briefcase className="h-5 w-5 text-blue-500" />
              </div>
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.05}>
          <Card className="hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-neutral-500">Revenue</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">{formatCurrency(totalRevenue)}</p>
                <p className="text-xs text-neutral-400 mt-1">{invoices.filter(i => i.status === 'paid').length} paid</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-green-500" />
              </div>
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.1}>
          <Card className="hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-neutral-500">Pending Invoices</p>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{formatCurrency(pendingAmount)}</p>
                <p className="text-xs text-neutral-400 mt-1">{invoices.filter(i => i.status === 'sent' || i.status === 'overdue').length} outstanding</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <FileText className="h-5 w-5 text-amber-500" />
              </div>
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.15}>
          <Card className="hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-neutral-500">Active Jobs</p>
                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">{activeJobs}</p>
                <p className="text-xs text-neutral-400 mt-1">{jobs.filter(j => j.status === 'quoted').length} quoted</p>
              </div>
              <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-purple-500" />
              </div>
            </div>
          </Card>
        </ScrollAnimate>
      </div>

      <ScrollAnimate delay={0.2}>
        <div className="flex gap-3">
          {quickActions.map((action, i) => (
            <Link key={i} href={action.href}>
              <Button className={`${action.color} text-white`}>
                <action.icon className="h-4 w-4" />
                {action.label}
              </Button>
            </Link>
          ))}
        </div>
      </ScrollAnimate>

      <ScrollAnimate delay={0.3}>
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-neutral-900 dark:text-white">Recent Jobs</h2>
            <Link href="/jobs" className="text-sm text-brand-500 hover:text-brand-600 flex items-center gap-1">
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {recentJobs.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="h-10 w-10 text-neutral-300 dark:text-neutral-700 mx-auto mb-3" />
              <p className="text-sm text-neutral-500">No jobs yet. Create your first job to get started.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentJobs.map(job => (
                <div key={job.$id} className="flex items-center justify-between py-2 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-brand-500/10 flex items-center justify-center">
                      <Clock className="h-4 w-4 text-brand-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-neutral-900 dark:text-white">{job.title}</p>
                      <p className="text-xs text-neutral-500">{job.clientName}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-neutral-900 dark:text-white">{formatCurrency(job.quoteAmount)}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(job.status)}`}>
                      {getStatusLabel(job.status)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </ScrollAnimate>
    </div>
  );
}
