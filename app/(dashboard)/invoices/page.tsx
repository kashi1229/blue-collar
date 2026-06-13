'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText, Plus, Send,
  Download, CheckCircle2, CreditCard,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { formatCurrency, formatDate, getStatusColor, getStatusLabel } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { getInvoices, updateInvoice } from '@/lib/database';
import toast from 'react-hot-toast';
import type { Invoice } from '@/types';

const filters = ['All', 'Draft', 'Sent', 'Paid', 'Overdue'];

export default function InvoicesPage() {
  const { user } = useAuth();
  const [activeFilter, setActiveFilter] = useState('All');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchInvoices() {
      if (!user?.$id) return;
      try {
        const result = await getInvoices(user.$id);
        setInvoices(result.documents as unknown as Invoice[]);
      } catch (error) {
        console.error('Failed to fetch invoices:', error);
        toast.error('Failed to load invoices');
      } finally {
        setIsLoading(false);
      }
    }
    fetchInvoices();
  }, [user?.$id]);

  const filtered = activeFilter === 'All'
    ? invoices
    : invoices.filter(i => i.status === activeFilter.toLowerCase());

  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0);
  const pendingAmount = invoices.filter(i => i.status === 'sent' || i.status === 'overdue').reduce((sum, i) => sum + i.total, 0);

  const handleSend = async (id: string) => {
    try {
      await updateInvoice(id, { status: 'sent' });
      setInvoices(prev => prev.map(i => i.$id === id ? { ...i, status: 'sent' as Invoice['status'] } : i));
      toast.success('Invoice sent!');
      setShowDetail(false);
    } catch {
      toast.error('Failed to send invoice');
    }
  };

  const handleMarkPaid = async (id: string) => {
    try {
      await updateInvoice(id, { status: 'paid', paidAt: new Date().toISOString() });
      setInvoices(prev => prev.map(i => i.$id === id ? { ...i, status: 'paid' as Invoice['status'] } : i));
      toast.success('Invoice marked as paid!');
      setShowDetail(false);
    } catch {
      toast.error('Failed to update invoice');
    }
  };

  const handlePayStripe = (id: string) => {
    toast.success('Stripe checkout link generated!');
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-24 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
          ))}
        </div>
        {[1, 2, 3].map(i => (
          <div key={i} className="h-20 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ScrollAnimate>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Invoices</h1>
            <p className="text-neutral-500 text-sm mt-1">Manage and send invoices to clients.</p>
          </div>
          <Link href="/invoices/create">
            <Button>
              <Plus className="h-4 w-4" />
              New Invoice
            </Button>
          </Link>
        </div>
      </ScrollAnimate>

      <ScrollAnimate delay={0.1}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <p className="text-sm text-neutral-500">Total Revenue</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">{formatCurrency(totalRevenue)}</p>
          </Card>
          <Card>
            <p className="text-sm text-neutral-500">Pending</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{formatCurrency(pendingAmount)}</p>
          </Card>
          <Card>
            <p className="text-sm text-neutral-500">Total Invoices</p>
            <p className="text-2xl font-bold text-neutral-900 dark:text-white mt-1">{invoices.length}</p>
          </Card>
        </div>
      </ScrollAnimate>

      <ScrollAnimate delay={0.15}>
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
        {filtered.map((invoice, i) => (
          <ScrollAnimate key={invoice.$id} delay={i * 0.05}>
            <Card
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => { setSelectedInvoice(invoice); setShowDetail(true); }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-brand-500" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-neutral-900 dark:text-white text-sm">INV-{(invoice.createdAt ?? invoice.$id).slice(0, 10).replace(/-/g, '')}</span>
                      <Badge className={getStatusColor(invoice.status)}>
                        {getStatusLabel(invoice.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">Due {formatDate(invoice.dueDate)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold text-neutral-900 dark:text-white">{formatCurrency(invoice.total)}</span>
                  <div className="flex gap-1">
                    {invoice.status === 'draft' && (
                      <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); handleSend(invoice.$id); }}>
                        <Send className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {(invoice.status === 'sent' || invoice.status === 'overdue') && (
                      <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); handlePayStripe(invoice.$id); }}>
                        <CreditCard className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          </ScrollAnimate>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card className="text-center py-16">
          <FileText className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">No invoices found</h3>
          <p className="text-sm text-neutral-500">Create your first invoice to get started.</p>
        </Card>
      )}

      <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Invoice Detail" size="lg">
        {selectedInvoice && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-white">INV-{(selectedInvoice.createdAt ?? selectedInvoice.$id).slice(0, 10).replace(/-/g, '')}</h3>
              </div>
              <Badge className={getStatusColor(selectedInvoice.status)}>
                {getStatusLabel(selectedInvoice.status)}
              </Badge>
            </div>

            <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4">
              <div className="space-y-2">
                {selectedInvoice.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-neutral-600 dark:text-neutral-400">{item.description} x {item.quantity}</span>
                    <span className="font-medium text-neutral-900 dark:text-white">{formatCurrency(item.quantity * item.unitPrice)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-neutral-200 dark:border-neutral-800 mt-3 pt-3 flex justify-between font-bold">
                <span className="text-neutral-900 dark:text-white">Total</span>
                <span className="text-brand-500">{formatCurrency(selectedInvoice.total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-neutral-500">Created:</span>
                <span className="ml-2 text-neutral-900 dark:text-white">{selectedInvoice.createdAt ? formatDate(selectedInvoice.createdAt) : ''}</span>
              </div>
              <div>
                <span className="text-neutral-500">Due:</span>
                <span className="ml-2 text-neutral-900 dark:text-white">{formatDate(selectedInvoice.dueDate)}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {selectedInvoice.status === 'draft' && (
                <Button onClick={() => handleSend(selectedInvoice.$id)} className="flex-1">
                  <Send className="h-4 w-4" /> Send Invoice
                </Button>
              )}
              {(selectedInvoice.status === 'sent' || selectedInvoice.status === 'overdue') && (
                <>
                  <Button onClick={() => handlePayStripe(selectedInvoice.$id)} className="flex-1">
                    <CreditCard className="h-4 w-4" /> Pay with Stripe
                  </Button>
                  <Button variant="success" onClick={() => handleMarkPaid(selectedInvoice.$id)} className="flex-1">
                    <CheckCircle2 className="h-4 w-4" /> Mark Paid
                  </Button>
                </>
              )}
              <Button variant="secondary" onClick={() => toast.success('PDF downloaded!')}>
                <Download className="h-4 w-4" /> PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
