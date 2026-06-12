'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Clock, Plus, Search, Filter, MapPin, Phone,
  Mail, Eye, FileText, Trash2, ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { formatCurrency, formatDate, getStatusColor, getStatusLabel } from '@/lib/utils';
import toast from 'react-hot-toast';

type JobStatus = 'draft' | 'quoted' | 'in_progress' | 'completed' | 'invoiced' | 'paid';

interface Job {
  id: string;
  title: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  address: string;
  description: string;
  status: JobStatus;
  quoteAmount: number;
  createdAt: string;
}

const mockJobs: Job[] = [
  { id: '1', title: 'Kitchen Rewiring', clientName: 'Sarah Chen', clientEmail: 'sarah@email.com', clientPhone: '(555) 123-4567', address: '123 Oak St', description: 'Complete kitchen rewiring including new circuits for appliances.', status: 'completed', quoteAmount: 2400, createdAt: '2024-01-10' },
  { id: '2', title: 'Panel Upgrade 200A', clientName: 'Mike Rodriguez', clientEmail: 'mike@email.com', clientPhone: '(555) 234-5678', address: '456 Pine Ave', description: 'Upgrade from 100A to 200A main panel.', status: 'invoiced', quoteAmount: 4500, createdAt: '2024-01-15' },
  { id: '3', title: 'Bathroom Outlet Installation', clientName: 'James Walker', clientEmail: 'james@email.com', clientPhone: '(555) 345-6789', address: '789 Elm Blvd', description: 'Install 4 new GFCI outlets in master bathroom.', status: 'in_progress', quoteAmount: 850, createdAt: '2024-01-18' },
  { id: '4', title: 'EV Charger Installation', clientName: 'Emily Davis', clientEmail: 'emily@email.com', clientPhone: '(555) 456-7890', address: '321 Maple Dr', description: 'Install Level 2 EV charger in garage.', status: 'quoted', quoteAmount: 1800, createdAt: '2024-01-20' },
  { id: '5', title: 'Outdoor Lighting', clientName: 'Robert Kim', clientEmail: 'robert@email.com', clientPhone: '(555) 567-8901', address: '654 Cedar Ln', description: 'Install 8 outdoor LED flood lights with timer.', status: 'paid', quoteAmount: 1200, createdAt: '2024-01-05' },
];

const filters = ['All', 'Draft', 'Quoted', 'Active', 'Completed', 'Invoiced'];

export default function JobsPage() {
  const [activeFilter, setActiveFilter] = useState('All');
  const [jobs, setJobs] = useState<Job[]>(mockJobs);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  const filtered = activeFilter === 'All' ? jobs
    : activeFilter === 'Active' ? jobs.filter(j => j.status === 'in_progress')
    : jobs.filter(j => j.status === activeFilter.toLowerCase());

  const handleDelete = (id: string) => {
    setJobs(prev => prev.filter(j => j.id !== id));
    setShowDetail(false);
    toast.success('Job deleted');
  };

  const handleStatusChange = (id: string, status: JobStatus) => {
    setJobs(prev => prev.map(j => j.id === id ? { ...j, status } : j));
    toast.success('Status updated');
  };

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
          <ScrollAnimate key={job.id} delay={i * 0.05}>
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
                  <p className="text-xs text-neutral-400">{formatDate(job.createdAt)}</p>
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
                <p className="text-sm text-neutral-500">Created {formatDate(selectedJob.createdAt)}</p>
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
                {(['draft', 'quoted', 'in_progress', 'completed', 'invoiced', 'paid'] as JobStatus[]).map(status => (
                  <button
                    key={status}
                    onClick={() => handleStatusChange(selectedJob.id, status)}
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
              <Button variant="destructive" onClick={() => handleDelete(selectedJob.id)}>
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
