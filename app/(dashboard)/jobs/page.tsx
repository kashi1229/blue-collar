'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Clock, Plus, MapPin, Phone,
  Mail, FileText, Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { formatCurrency, formatDate, getStatusColor, getStatusLabel } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { getJobs, updateJob, deleteJob } from '@/lib/database';
import toast from 'react-hot-toast';
import type { Job } from '@/types';

const filters = ['All', 'Draft', 'Quoted', 'Active', 'Completed', 'Invoiced'];

export default function JobsPage() {
  const { user } = useAuth();
  const [activeFilter, setActiveFilter] = useState('All');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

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

  const filtered = activeFilter === 'All' ? jobs
    : activeFilter === 'Active' ? jobs.filter(j => j.status === 'in_progress' || j.status === 'quoted')
    : jobs.filter(j => j.status === activeFilter.toLowerCase());

  const handleDelete = async (id: string) => {
    try {
      await deleteJob(id);
      setJobs(prev => prev.filter(j => j.$id !== id));
      setShowDetail(false);
      toast.success('Job deleted');
    } catch {
      toast.error('Failed to delete job');
    }
  };

  const handleStatusChange = async (id: string, status: Job['status']) => {
    try {
      await updateJob(id, { status });
      setJobs(prev => prev.map(j => j.$id === id ? { ...j, status } : j));
      if (selectedJob?.$id === id) {
        setSelectedJob(prev => prev ? { ...prev, status } : null);
      }
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update status');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-10 w-20 bg-neutral-200 dark:bg-neutral-800 rounded-lg animate-pulse" />
          ))}
        </div>
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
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

      <ScrollAnimate delay={0.1}>
        <div className="flex gap-2 flex-wrap">
          {filters.map(f => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`text-sm px-4 py-2 rounded-lg transition-colors ${
                activeFilter === f
                  ? 'bg-brand-500 text-white'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </ScrollAnimate>

      <div className="space-y-3">
        {filtered.map((job, i) => (
          <ScrollAnimate key={job.$id} delay={i * 0.05}>
            <Card
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => { setSelectedJob(job); setShowDetail(true); }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center">
                    <Clock className="h-5 w-5 text-brand-500" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-neutral-900 dark:text-white text-sm">{job.title}</span>
                      <Badge className={getStatusColor(job.status)}>{getStatusLabel(job.status)}</Badge>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">{job.clientName} - {job.address}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-neutral-900 dark:text-white">{formatCurrency(job.quoteAmount)}</span>
                  <p className="text-xs text-neutral-400">{job.createdAt ? formatDate(job.createdAt) : ''}</p>
                </div>
              </div>
            </Card>
          </ScrollAnimate>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card className="text-center py-16">
          <Clock className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">No jobs found</h3>
          <p className="text-sm text-neutral-500">Create your first job to get started.</p>
        </Card>
      )}

      <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Job Detail" size="lg">
        {selectedJob && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-white">{selectedJob.title}</h3>
                <p className="text-sm text-neutral-500">Created {selectedJob.createdAt ? formatDate(selectedJob.createdAt) : ''}</p>
              </div>
              <Badge className={getStatusColor(selectedJob.status)}>{getStatusLabel(selectedJob.status)}</Badge>
            </div>

            <div className="bg-neutral-50 dark:bg-neutral-800/50 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-neutral-400" /><span className="text-neutral-900 dark:text-white">{selectedJob.clientPhone}</span></div>
              <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-neutral-400" /><span className="text-neutral-900 dark:text-white">{selectedJob.clientEmail}</span></div>
              <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-neutral-400" /><span className="text-neutral-900 dark:text-white">{selectedJob.address}</span></div>
            </div>

            <div>
              <p className="text-sm text-neutral-500 mb-1">Description</p>
              <p className="text-sm text-neutral-900 dark:text-white">{selectedJob.description}</p>
            </div>

            <div className="flex justify-between text-lg font-bold border-t border-neutral-200 dark:border-neutral-800 pt-4">
              <span className="text-neutral-900 dark:text-white">Quote Amount</span>
              <span className="text-brand-500">{formatCurrency(selectedJob.quoteAmount)}</span>
            </div>

            <div>
              <p className="text-sm text-neutral-500 mb-2">Update Status</p>
              <div className="flex flex-wrap gap-2">
                {(['draft', 'quoted', 'in_progress', 'completed', 'invoiced', 'paid'] as Job['status'][]).map(status => (
                  <button
                    key={status}
                    onClick={() => handleStatusChange(selectedJob.$id, status)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                      selectedJob.status === status
                        ? 'border-brand-500 bg-brand-500/10 text-brand-600'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {getStatusLabel(status)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Link href="/invoices" className="flex-1">
                <Button variant="secondary" className="w-full"><FileText className="h-4 w-4" /> Create Invoice</Button>
              </Link>
              <Button variant="destructive" onClick={() => handleDelete(selectedJob.$id)}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
