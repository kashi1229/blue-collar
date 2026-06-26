'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  FileText, Plus, Send,
  Download, CheckCircle2, CreditCard,
  Trash2, Ban, Loader2, AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { formatCurrency, formatDate, getStatusColor, getStatusLabel } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { PlanGate } from '@/components/ui/plan-gate';
import { getInvoices, updateInvoice, deleteInvoice } from '@/lib/database';
import { authFetch } from '@/lib/auth-fetch';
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
  const [actionId, setActionId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const fetchInvoices = useCallback(async () => {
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
  }, [user]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const filtered = activeFilter === 'All'
    ? invoices
    : invoices.filter(i => i.status === activeFilter.toLowerCase());

  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0);
  const pendingAmount = invoices.filter(i => i.status === 'sent' || i.status === 'overdue').reduce((sum, i) => sum + i.total, 0);

  const handleSend = async (invoice: Invoice) => {
    setActionId(invoice.$id);
    try {
      // Update status to sent
      await updateInvoice(invoice.$id, { status: 'sent' });

      // Send email if client email exists
      if (invoice.clientEmail && invoice.clientEmail.trim()) {
        const emailResponse = await authFetch('/api/email/invoice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            invoiceId: invoice.$id,
            invoiceNumber: `INV-${invoice.$id.slice(-8).toUpperCase()}`,
            clientName: invoice.clientName || 'Valued Client',
            clientEmail: invoice.clientEmail,
            businessName: user?.businessName || user?.name || 'Blue-Collar AI',
            businessEmail: user?.email || '',
            businessPhone: user?.phone || '',
            items: invoice.items.map(item => ({
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              total: item.quantity * item.unitPrice,
            })),
            subtotal: invoice.subtotal,
            tax: invoice.tax,
            taxRate: invoice.taxRate,
            total: invoice.total,
            dueDate: invoice.dueDate,
            notes: invoice.notes || '',
            status: 'sent',
          }),
        });

        const emailResult = await emailResponse.json();
        if (emailResponse.ok && emailResult.data?.success) {
          toast.success('Invoice sent and email delivered!');
        } else {
          toast.success('Invoice sent! (Email delivery failed: ' + (emailResult.error || 'unknown error') + ')');
        }
      } else {
        toast.success('Invoice sent! (No client email — email skipped)');
      }

      setInvoices(prev => prev.map(i => i.$id === invoice.$id ? { ...i, status: 'sent' as Invoice['status'] } : i));
      setShowDetail(false);
    } catch {
      toast.error('Failed to send invoice');
    } finally {
      setActionId(null);
    }
  };

  const handleMarkPaid = async (id: string) => {
    setActionId(id);
    try {
      await updateInvoice(id, { status: 'paid', paidAt: new Date().toISOString() });
      setInvoices(prev => prev.map(i => i.$id === id ? { ...i, status: 'paid' as Invoice['status'] } : i));
      toast.success('Invoice marked as paid!');
      setShowDetail(false);
    } catch {
      toast.error('Failed to update invoice');
    } finally {
      setActionId(null);
    }
  };

  const handleVoid = async (id: string) => {
    setActionId(id);
    try {
      await updateInvoice(id, { status: 'void' });
      setInvoices(prev => prev.map(i => i.$id === id ? { ...i, status: 'void' as Invoice['status'] } : i));
      toast.success('Invoice voided');
      setShowDetail(false);
    } catch {
      toast.error('Failed to void invoice');
    } finally {
      setActionId(null);
    }
  };

  const handleStripeCheckout = async (invoice: Invoice) => {
    setActionId(invoice.$id);
    try {
      const response = await authFetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId: invoice.$id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create checkout session');
      }

      if (result.data?.url) {
        window.open(result.data.url, '_blank');
        toast.success('Stripe checkout opened');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Stripe checkout failed';
      toast.error(message);
    } finally {
      setActionId(null);
    }
  };

  const handleDeleteClick = (id: string) => {
    setDeleteTarget(id);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setActionId(deleteTarget);
    try {
      await deleteInvoice(deleteTarget);
      setInvoices(prev => prev.filter(i => i.$id !== deleteTarget));
      toast.success('Invoice deleted');
      setShowDetail(false);
    } catch {
      toast.error('Failed to delete invoice');
    } finally {
      setActionId(null);
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
    }
  };

  const canDelete = (status: Invoice['status']) => status === 'draft';
  const canSend = (status: Invoice['status']) => status === 'draft';
  const canPay = (status: Invoice['status']) => status === 'sent' || status === 'overdue';
  const canVoid = (status: Invoice['status']) => status === 'sent' || status === 'paid';

  if (isLoading) {
    return (
      <PlanGate requiredPlan="pro" feature="Invoices">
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
      </PlanGate>
    );
  }

  return (
    <PlanGate requiredPlan="pro" feature="Invoices">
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
                      <span className="font-medium text-neutral-900 dark:text-white text-sm">
                        INV-{invoice.$id.slice(-8).toUpperCase()}
                      </span>
                      <Badge className={getStatusColor(invoice.status)}>
                        {getStatusLabel(invoice.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {invoice.dueDate ? `Due ${formatDate(invoice.dueDate)}` : 'No due date'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold text-neutral-900 dark:text-white">{formatCurrency(invoice.total)}</span>
                  <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                    {canSend(invoice.status) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleSend(invoice)}
                        disabled={actionId === invoice.$id}
                      >
                        {actionId === invoice.$id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                      </Button>
                    )}
                    {canPay(invoice.status) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleStripeCheckout(invoice)}
                        disabled={actionId === invoice.$id}
                      >
                        {actionId === invoice.$id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />}
                      </Button>
                    )}
                    {canDelete(invoice.status) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteClick(invoice.$id)}
                        disabled={actionId === invoice.$id}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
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

      {/* Invoice Detail Modal */}
      <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Invoice Detail" size="lg">
        {selectedInvoice && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-neutral-900 dark:text-white">
                  INV-{selectedInvoice.$id.slice(-8).toUpperCase()}
                </h3>
                {selectedInvoice.notes && (
                  <p className="text-xs text-neutral-500 mt-1">{selectedInvoice.notes}</p>
                )}
              </div>
              <Badge className={getStatusColor(selectedInvoice.status)}>
                {getStatusLabel(selectedInvoice.status)}
              </Badge>
            </div>

            <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4">
              <div className="space-y-2">
                {selectedInvoice.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-neutral-600 dark:text-neutral-400">
                      {item.description} x {item.quantity}
                    </span>
                    <span className="font-medium text-neutral-900 dark:text-white">
                      {formatCurrency(item.quantity * item.unitPrice)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-neutral-200 dark:border-neutral-800 mt-3 pt-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-500">Subtotal</span>
                  <span>{formatCurrency(selectedInvoice.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-500">Tax ({(selectedInvoice.taxRate * 100).toFixed(0)}%)</span>
                  <span>{formatCurrency(selectedInvoice.tax)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <span className="text-neutral-900 dark:text-white">Total</span>
                  <span className="text-brand-500">{formatCurrency(selectedInvoice.total)}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-neutral-500">Created:</span>
                <span className="ml-2 text-neutral-900 dark:text-white">
                  {selectedInvoice.createdAt ? formatDate(selectedInvoice.createdAt) : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-neutral-500">Due:</span>
                <span className="ml-2 text-neutral-900 dark:text-white">
                  {selectedInvoice.dueDate ? formatDate(selectedInvoice.dueDate) : 'N/A'}
                </span>
              </div>
              {selectedInvoice.paidAt && (
                <div>
                  <span className="text-neutral-500">Paid:</span>
                  <span className="ml-2 text-green-600 dark:text-green-400">
                    {formatDate(selectedInvoice.paidAt)}
                  </span>
                </div>
              )}
              {selectedInvoice.stripePaymentId && (
                <div className="col-span-2">
                  <span className="text-neutral-500">Payment ID:</span>
                  <span className="ml-2 text-neutral-900 dark:text-white text-xs font-mono">
                    {selectedInvoice.stripePaymentId}
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              {canSend(selectedInvoice.status) && (
                <Button
                  onClick={() => handleSend(selectedInvoice)}
                  className="flex-1"
                  disabled={actionId === selectedInvoice.$id}
                >
                  {actionId === selectedInvoice.$id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Send Invoice
                </Button>
              )}
              {canPay(selectedInvoice.status) && (
                <>
                  <Button
                    onClick={() => handleStripeCheckout(selectedInvoice)}
                    className="flex-1"
                    disabled={actionId === selectedInvoice.$id}
                  >
                    {actionId === selectedInvoice.$id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                    Pay with Stripe
                  </Button>
                  <Button
                    variant="success"
                    onClick={() => handleMarkPaid(selectedInvoice.$id)}
                    className="flex-1"
                    disabled={actionId === selectedInvoice.$id}
                  >
                    <CheckCircle2 className="h-4 w-4" /> Mark Paid
                  </Button>
                </>
              )}
              {canVoid(selectedInvoice.status) && (
                <Button
                  variant="secondary"
                  onClick={() => handleVoid(selectedInvoice.$id)}
                  disabled={actionId === selectedInvoice.$id}
                >
                  <Ban className="h-4 w-4" /> Void
                </Button>
              )}
              {canDelete(selectedInvoice.status) && (
                <Button
                  variant="secondary"
                  onClick={() => handleDeleteClick(selectedInvoice.$id)}
                  disabled={actionId === selectedInvoice.$id}
                >
                  <Trash2 className="h-4 w-4 text-red-500" /> Delete
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={() => toast.success('PDF download coming soon')}
              >
                <Download className="h-4 w-4" /> PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} title="Delete Invoice" size="sm">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-sm text-neutral-900 dark:text-white font-medium">
                Are you sure you want to delete this invoice?
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                This action cannot be undone.
              </p>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={actionId === deleteTarget}
            >
              {actionId === deleteTarget ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
    </PlanGate>
  );
}
