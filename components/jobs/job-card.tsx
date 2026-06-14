'use client';

import Link from 'next/link';
import {
  Clock, MapPin, Phone, Mail, FileText, Trash2, Eye, MoreVertical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate, getStatusColor, getStatusLabel } from '@/lib/utils';
import type { Job } from '@/types';
import { useState, useRef, useEffect } from 'react';

interface JobCardProps {
  job: Job;
  onDelete: (job: Job) => void;
}

export function JobCard({ job, onDelete }: JobCardProps) {
  const [showActions, setShowActions] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowActions(false);
      }
    }
    if (showActions) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showActions]);

  return (
    <Card className="hover:shadow-md transition-shadow group">
      <div className="flex items-start justify-between gap-4">
        <Link href={`/jobs/${job.$id}`} className="flex-1 min-w-0">
          <div className="flex items-center gap-4 cursor-pointer">
            <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center flex-shrink-0">
              <Clock className="h-5 w-5 text-brand-500" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-neutral-900 dark:text-white text-sm">{job.title}</span>
                <Badge className={getStatusColor(job.status)}>{getStatusLabel(job.status)}</Badge>
              </div>
              <div className="flex items-center gap-3 mt-1 text-xs text-neutral-500 flex-wrap">
                {job.clientName && (
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {job.clientName}
                  </span>
                )}
                {job.clientPhone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {job.clientPhone}
                  </span>
                )}
                {job.address && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    <span className="truncate max-w-[200px]">{job.address}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-right">
            <span className="text-lg font-bold text-neutral-900 dark:text-white">
              {formatCurrency(job.quoteAmount || job.invoiceAmount || 0)}
            </span>
            <p className="text-xs text-neutral-400">
              {job.createdAt ? formatDate(job.createdAt) : ''}
            </p>
          </div>

          <div className="relative" ref={menuRef}>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => setShowActions(!showActions)}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>

            {showActions && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-lg z-10 py-1">
                <Link
                  href={`/jobs/${job.$id}`}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                  onClick={() => setShowActions(false)}
                >
                  <Eye className="h-4 w-4" />
                  View Details
                </Link>
                <Link
                  href={`/invoices/create?jobId=${job.$id}`}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                  onClick={() => setShowActions(false)}
                >
                  <FileText className="h-4 w-4" />
                  Create Invoice
                </Link>
                <button
                  className="flex items-center gap-2 px-3 py-2 text-sm text-error-600 dark:text-error-400 hover:bg-error-50 dark:hover:bg-error-500/10 transition-colors w-full text-left"
                  onClick={() => { setShowActions(false); onDelete(job); }}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Job
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
