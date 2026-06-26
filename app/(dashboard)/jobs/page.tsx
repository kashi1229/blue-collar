'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Plus, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useAuth } from '@/hooks/use-auth';
import { PlanGate } from '@/components/ui/plan-gate';
import { useRealtime } from '@/hooks/use-realtime';
import { getJobs, deleteJob } from '@/lib/database';
import { JobCard } from '@/components/jobs/job-card';
import { FilterBar, type SortOption } from '@/components/jobs/filter-bar';
import { Modal } from '@/components/ui/modal';
import toast from 'react-hot-toast';
import type { Job } from '@/types';

export default function JobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [deleteTarget, setDeleteTarget] = useState<Job | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const userRef = useRef(user);
  useEffect(() => { userRef.current = user; }, [user]);

  // ─── Data Fetch ───────────────────────────────────────
  useEffect(() => {
    async function fetchJobs() {
      if (!user?.$id) return;
      try {
        const result = await getJobs(user.$id);
        setJobs(result.documents as unknown as Job[]);
      } catch (error) {
        console.error('Failed to fetch jobs:', error);
        toast.error('Failed to load jobs');
      } finally {
        setIsLoading(false);
      }
    }
    fetchJobs();
  }, [user?.$id]);

  // ─── Real-Time Subscriptions ──────────────────────────
  useRealtime({
    collection: 'jobs',
    onCreate: (payload) => {
      const msg = payload as unknown as Job;
      if (msg.userId === userRef.current?.$id) {
        setJobs(prev => {
          if (prev.some(j => j.$id === msg.$id)) return prev;
          return [msg, ...prev];
        });
      }
    },
    onUpdate: (payload) => {
      const updated = payload as unknown as Job;
      if (updated.userId === userRef.current?.$id) {
        setJobs(prev => prev.map(j => j.$id === updated.$id ? { ...j, ...updated } : j));
      }
    },
    onDelete: (payload) => {
      const deleted = payload as unknown as Job;
      if (deleted.userId === userRef.current?.$id) {
        setJobs(prev => prev.filter(j => j.$id !== deleted.$id));
      }
    },
    enabled: !!user?.$id,
  });

  // ─── Filter + Sort ────────────────────────────────────
  const filtered = useMemo(() => {
    let result = jobs;

    // Status filter
    if (activeFilter !== 'All') {
      if (activeFilter === 'Active') {
        result = result.filter(j => j.status === 'in_progress' || j.status === 'quoted');
      } else {
        result = result.filter(j => j.status === activeFilter.toLowerCase());
      }
    }

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(j =>
        j.title?.toLowerCase().includes(q) ||
        j.clientName?.toLowerCase().includes(q) ||
        j.clientEmail?.toLowerCase().includes(q) ||
        j.clientPhone?.includes(q) ||
        j.address?.toLowerCase().includes(q) ||
        j.description?.toLowerCase().includes(q)
      );
    }

    // Sort
    result = [...result].sort((a, b) => {
      switch (sort) {
        case 'newest':
          if (a.createdAt && b.createdAt) return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          return 0;
        case 'oldest':
          if (a.createdAt && b.createdAt) return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          return 0;
        case 'highest':
          return (b.quoteAmount || b.invoiceAmount || 0) - (a.quoteAmount || a.invoiceAmount || 0);
        case 'client':
          return (a.clientName || '').localeCompare(b.clientName || '');
        default:
          return 0;
      }
    });

    return result;
  }, [jobs, activeFilter, search, sort]);

  // ─── Delete ───────────────────────────────────────────
  const handleDeleteClick = useCallback((job: Job) => {
    setDeleteTarget(job);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteJob(deleteTarget.$id);
      setJobs(prev => prev.filter(j => j.$id !== deleteTarget.$id));
      setDeleteTarget(null);
      toast.success('Job deleted');
    } catch {
      toast.error('Failed to delete job');
    } finally {
      setIsDeleting(false);
    }
  }, [deleteTarget, isDeleting]);

  // ─── Loading State ────────────────────────────────────
  if (isLoading) {
    return (
      <PlanGate requiredPlan="starter" feature="Job History">
      <div className="space-y-6">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="h-14 bg-neutral-200 dark:bg-neutral-800 rounded-lg animate-pulse" />
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5, 6, 7].map(i => (
            <div key={i} className="h-10 w-20 bg-neutral-200 dark:bg-neutral-800 rounded-lg animate-pulse" />
          ))}
        </div>
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
      </PlanGate>
    );
  }

  return (
    <PlanGate requiredPlan="starter" feature="Job History">
    <div className="space-y-6">
      {/* Header */}
      <ScrollAnimate>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Job History</h1>
            <p className="text-neutral-500 text-sm mt-1">Track all your jobs, quotes, and clients.</p>
          </div>
          <Link href="/estimator">
            <Button><Plus className="h-4 w-4" /> New Job</Button>
          </Link>
        </div>
      </ScrollAnimate>

      {/* Filter Bar */}
      <ScrollAnimate delay={0.1}>
        <FilterBar
          search={search}
          onSearchChange={setSearch}
          sort={sort}
          onSortChange={setSort}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
        />
      </ScrollAnimate>

      {/* Job List */}
      <div className="space-y-3">
        {filtered.map((job, i) => (
          <ScrollAnimate key={job.$id} delay={i * 0.03}>
            <JobCard job={job} onDelete={handleDeleteClick} />
          </ScrollAnimate>
        ))}
      </div>

      {/* Empty State */}
      {filtered.length === 0 && (
        <Card className="text-center py-16">
          <Briefcase className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
            {jobs.length === 0 ? 'No jobs yet' : 'No matching jobs'}
          </h3>
          <p className="text-sm text-neutral-500 mb-4">
            {jobs.length === 0
              ? 'Create your first job to get started.'
              : 'Try adjusting your search or filters.'}
          </p>
          {jobs.length === 0 && (
            <Link href="/estimator">
              <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Create Job</Button>
            </Link>
          )}
          {jobs.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setActiveFilter('All'); }}>
              Clear Filters
            </Button>
          )}
        </Card>
      )}

      {/* Results Count */}
      {filtered.length > 0 && (
        <p className="text-xs text-neutral-400 text-center">
          Showing {filtered.length} of {jobs.length} jobs
        </p>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Job"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-700 dark:text-neutral-300">
            Are you sure you want to delete <strong>{deleteTarget?.title}</strong>? This action cannot be undone.
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteConfirm} isLoading={isDeleting}>
              Delete Job
            </Button>
          </div>
        </div>
      </Modal>
    </div>
    </PlanGate>
  );
}
