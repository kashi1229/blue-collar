'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Clock, MapPin, Phone, Mail, FileText, Trash2,
  DollarSign,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/hooks/use-auth';
import { useRealtime } from '@/hooks/use-realtime';
import { getJob, getQuotes, getInvoices, updateJob, deleteJob } from '@/lib/database';
import { formatCurrency, formatDate, getStatusColor, getStatusLabel } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { Job, Quote, Invoice } from '@/types';

const ALL_STATUSES: Job['status'][] = ['draft', 'quoted', 'in_progress', 'completed', 'invoiced', 'paid'];

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const jobId = params.id as string;

  const [job, setJob] = useState<Job | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user?.$id || !jobId) return;
    try {
      const jobDoc = await getJob(jobId);
      const jobData = jobDoc as unknown as Job;
      if (jobData.userId !== user.$id) {
        toast.error('Job not found');
        router.push('/jobs');
        return;
      }
      setJob(jobData);

      const [quotesResult, invoicesResult] = await Promise.all([
        getQuotes(jobId).catch(() => ({ documents: [] })),
        getInvoices(user.$id).catch(() => ({ documents: [] })),
      ]);

      setQuotes(quotesResult.documents as unknown as Quote[]);
      setInvoices(
        (invoicesResult.documents as unknown as Invoice[]).filter(inv => inv.jobId === jobId)
      );
    } catch (err) {
      console.error('Failed to fetch job:', err);
      toast.error('Failed to load job details');
      router.push('/jobs');
    } finally {
      setIsLoading(false);
    }
  }, [user, jobId, router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Real-time subscription for job updates
  useRealtime({
    collection: 'jobs',
    documentId: jobId,
    onUpdate: (payload) => {
      const updated = payload as unknown as Job;
      setJob(prev => prev ? { ...prev, status: updated.status } : prev);
    },
    onDelete: () => {
      toast.success('Job was deleted');
      router.push('/jobs');
    },
    enabled: !!jobId,
  });

  const handleStatusChange = async (status: Job['status']) => {
    if (!job || isUpdatingStatus) return;
    setIsUpdatingStatus(true);
    try {
      await updateJob(job.$id, { status });
      setJob(prev => prev ? { ...prev, status } : prev);
      toast.success(`Status updated to ${getStatusLabel(status)}`);
    } catch {
      toast.error('Failed to update status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!job || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteJob(job.$id);
      toast.success('Job deleted');
      router.push('/jobs');
    } catch {
      toast.error('Failed to delete job');
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-32 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="h-40 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        <div className="h-32 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!job) return null;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Back Button */}
      <button
        onClick={() => router.push('/jobs')}
        className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Jobs
      </button>

      {/* Job Header */}
      <Card>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <Clock className="h-6 w-6 text-brand-500" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-neutral-900 dark:text-white">{job.title}</h1>
              <div className="flex items-center gap-3 mt-1">
                <Badge className={getStatusColor(job.status)}>{getStatusLabel(job.status)}</Badge>
                <span className="text-sm text-neutral-500">
                  Created {job.createdAt ? formatDate(job.createdAt) : 'Unknown'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/invoices/create?jobId=${job.$id}`}>
              <Button variant="secondary" size="sm">
                <FileText className="h-4 w-4 mr-1" />
                Create Invoice
              </Button>
            </Link>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Delete
            </Button>
          </div>
        </div>
      </Card>

      {/* Client Info */}
      <Card>
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-white mb-3">Client Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {job.clientName && (
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-neutral-400" />
              <span className="text-neutral-900 dark:text-white">{job.clientName}</span>
            </div>
          )}
          {job.clientPhone && (
            <div className="flex items-center gap-2 text-sm">
              <Phone className="h-4 w-4 text-neutral-400" />
              <a href={`tel:${job.clientPhone}`} className="text-brand-500 hover:underline">{job.clientPhone}</a>
            </div>
          )}
          {job.clientEmail && (
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-neutral-400" />
              <a href={`mailto:${job.clientEmail}`} className="text-brand-500 hover:underline">{job.clientEmail}</a>
            </div>
          )}
          {job.address && (
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-neutral-400" />
              <span className="text-neutral-900 dark:text-white">{job.address}</span>
            </div>
          )}
        </div>
        {!job.clientName && !job.clientPhone && !job.clientEmail && !job.address && (
          <p className="text-sm text-neutral-500">No client information available</p>
        )}
      </Card>

      {/* Description */}
      {job.description && (
        <Card>
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white mb-2">Description</h2>
          <p className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">{job.description}</p>
        </Card>
      )}

      {/* Financial Summary */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="h-4 w-4 text-neutral-400" />
            <span className="text-xs text-neutral-500">Quote Amount</span>
          </div>
          <span className="text-xl font-bold text-neutral-900 dark:text-white">
            {formatCurrency(job.quoteAmount || 0)}
          </span>
        </Card>
        <Card>
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="h-4 w-4 text-neutral-400" />
            <span className="text-xs text-neutral-500">Invoice Amount</span>
          </div>
          <span className="text-xl font-bold text-neutral-900 dark:text-white">
            {formatCurrency(job.invoiceAmount || 0)}
          </span>
        </Card>
      </div>

      {/* Status Update */}
      <Card>
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-white mb-3">Update Status</h2>
        <div className="flex flex-wrap gap-2">
          {ALL_STATUSES.map(status => (
            <button
              key={status}
              onClick={() => handleStatusChange(status)}
              disabled={isUpdatingStatus}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                job.status === status
                  ? 'border-brand-500 bg-brand-500/10 text-brand-600 dark:text-brand-400 font-medium'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              {getStatusLabel(status)}
            </button>
          ))}
        </div>
      </Card>

      {/* Associated Quotes */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Quotes ({quotes.length})
          </h2>
        </div>
        {quotes.length === 0 ? (
          <p className="text-sm text-neutral-500">No quotes for this job yet.</p>
        ) : (
          <div className="space-y-2">
            {quotes.map(quote => (
              <div key={quote.$id} className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-lg">
                <div>
                  <Badge className={getStatusColor(quote.status)}>{getStatusLabel(quote.status)}</Badge>
                  <span className="text-sm text-neutral-500 ml-2">
                    {quote.items?.length || 0} items
                  </span>
                </div>
                <span className="text-sm font-bold text-neutral-900 dark:text-white">
                  {formatCurrency(quote.total || 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Associated Invoices */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Invoices ({invoices.length})
          </h2>
          <Link href={`/invoices/create?jobId=${job.$id}`}>
            <Button variant="ghost" size="sm" className="h-8">
              <FileText className="h-3.5 w-3.5 mr-1" />
              New Invoice
            </Button>
          </Link>
        </div>
        {invoices.length === 0 ? (
          <p className="text-sm text-neutral-500">No invoices for this job yet.</p>
        ) : (
          <div className="space-y-2">
            {invoices.map(invoice => (
              <Link
                key={invoice.$id}
                href={`/invoices`}
                className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
              >
                <div>
                  <Badge className={getStatusColor(invoice.status)}>{getStatusLabel(invoice.status)}</Badge>
                  <span className="text-sm text-neutral-500 ml-2">
                    {invoice.items?.length || 0} items
                  </span>
                </div>
                <span className="text-sm font-bold text-neutral-900 dark:text-white">
                  {formatCurrency(invoice.total || 0)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete Job"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-700 dark:text-neutral-300">
            Are you sure you want to delete <strong>{job.title}</strong>? This action cannot be undone.
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDelete} isLoading={isDeleting}>
              Delete Job
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
