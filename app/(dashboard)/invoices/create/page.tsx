'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Plus, Trash2, Save, Send,
  Calendar, Loader2, AlertTriangle, ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useAuth } from '@/hooks/use-auth';
import { createInvoice, getJobs, getQuotes } from '@/lib/database';
import { authFetch } from '@/lib/auth-fetch';
import { formatCurrency, generateId, calculateSubtotal, calculateTax } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { Job, Quote } from '@/types';

interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

const DEFAULT_TAX_RATE = 0.08;

export default function CreateInvoicePage() {
  const router = useRouter();
  const { user } = useAuth();
  const hasUnsavedChanges = useRef(false);

  // ── Data ──
  const [jobs, setJobs] = useState<Job[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [quotesLoading, setQuotesLoading] = useState(false);

  // ── Selections ──
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [selectedQuoteId, setSelectedQuoteId] = useState<string>('');

  // ── Form fields ──
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [taxRate, setTaxRate] = useState(DEFAULT_TAX_RATE);
  const [notes, setNotes] = useState('');

  // ── Line items ──
  const [items, setItems] = useState<InvoiceLineItem[]>([
    { id: generateId(), description: '', quantity: 1, unitPrice: 0 },
  ]);

  // ── UI state ──
  const [isSaving, setIsSaving] = useState(false);
  const [showSendConfirm, setShowSendConfirm] = useState(false);
  const [showLeaveWarning, setShowLeaveWarning] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);

  // ── Fetch user's jobs on mount ──
  useEffect(() => {
    if (!user?.$id) return;
    let cancelled = false;
    (async () => {
      try {
        const result = await getJobs(user.$id);
        if (!cancelled) setJobs(result.documents as unknown as Job[]);
      } catch {
        toast.error('Failed to load jobs');
      } finally {
        if (!cancelled) setJobsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  // ── Fetch quotes when job changes ──
  useEffect(() => {
    if (!selectedJobId) {
      setQuotes([]);
      setSelectedQuoteId('');
      return;
    }
    let cancelled = false;
    (async () => {
      setQuotesLoading(true);
      setSelectedQuoteId('');
      try {
        const result = await getQuotes(selectedJobId);
        if (!cancelled) setQuotes(result.documents as unknown as Quote[]);
      } catch {
        toast.error('Failed to load quotes');
      } finally {
        if (!cancelled) setQuotesLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedJobId]);

  // ── Auto-populate from selected job ──
  useEffect(() => {
    if (!selectedJobId) return;
    const job = jobs.find(j => j.$id === selectedJobId);
    if (!job) return;
    setClientName(job.clientName || '');
    setClientEmail(job.clientEmail || '');
    setClientPhone(job.clientPhone || '');
  }, [selectedJobId, jobs]);

  // ── Auto-populate from selected quote ──
  useEffect(() => {
    if (!selectedQuoteId) return;
    const quote = quotes.find(q => q.$id === selectedQuoteId);
    if (!quote) return;
    if (quote.items?.length) {
      setItems(quote.items.map(item => ({
        id: item.id || generateId(),
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })));
    }
    if (quote.taxRate != null) setTaxRate(quote.taxRate);
    if (quote.notes) setNotes(quote.notes);
  }, [selectedQuoteId, quotes]);

  // ── Track unsaved changes ──
  useEffect(() => {
    if (clientName || clientEmail || clientPhone || notes || items.some(i => i.description)) {
      hasUnsavedChanges.current = true;
    } else {
      hasUnsavedChanges.current = false;
    }
  }, [clientName, clientEmail, clientPhone, notes, items]);

  // ── Warn on browser close / navigation ──
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  // ── Line item helpers ──
  const addItem = () => {
    setItems(prev => [...prev, { id: generateId(), description: '', quantity: 1, unitPrice: 0 }]);
  };

  const updateItem = (id: string, field: keyof InvoiceLineItem, value: string | number) => {
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      if (field === 'quantity') return { ...item, quantity: Math.max(1, Math.floor(Number(value) || 1)) };
      if (field === 'unitPrice') return { ...item, unitPrice: Math.max(0, Number(value) || 0) };
      return { ...item, [field]: value };
    }));
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const handleItemBlur = (id: string, field: keyof InvoiceLineItem, value: number) => {
    if (field === 'quantity') {
      updateItem(id, field, Math.max(1, Math.floor(value || 1)));
    } else if (field === 'unitPrice') {
      updateItem(id, field, Math.max(0, value || 0));
    }
  };

  // ── Computed values ──
  const validItems = items.filter(i => i.description.trim() && i.quantity > 0 && i.unitPrice > 0);
  const subtotal = calculateSubtotal(validItems);
  const tax = calculateTax(subtotal, taxRate);
  const total = subtotal + tax;

  const hasValidItems = validItems.length > 0;
  const isFormValid = clientName.trim() && hasValidItems;

  // ── Validation ──
  const validateEmail = (email: string) => {
    if (!email) return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePhone = (phone: string) => {
    if (!phone) return true;
    return /^[\d\s\-()+ ]{7,}$/.test(phone);
  };

  const isEmailValid = validateEmail(clientEmail);
  const isPhoneValid = validatePhone(clientPhone);

  // ── Save handler ──
  const handleSave = async (status: 'draft' | 'sent') => {
    if (!clientName.trim()) {
      toast.error('Client name is required');
      return;
    }
    if (!hasValidItems) {
      toast.error('Add at least one item with description, quantity, and price');
      return;
    }
    if (!isEmailValid) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (!isPhoneValid) {
      toast.error('Please enter a valid phone number');
      return;
    }
    if (!user?.$id) {
      toast.error('You must be logged in');
      return;
    }

    if (status === 'sent') {
      setShowSendConfirm(true);
      return;
    }

    await saveInvoice(status);
  };

  const saveInvoice = async (status: 'draft' | 'sent') => {
    setIsSaving(true);
    try {
      const invoiceData: Record<string, unknown> = {
        userId: user!.$id,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim(),
        total,
        subtotal,
        tax,
        taxRate,
        status,
        dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        notes: notes.trim(),
        items: validItems.map(item => ({
          id: item.id,
          description: item.description.trim(),
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.quantity * item.unitPrice,
        })),
      };
      if (selectedJobId) invoiceData.jobId = selectedJobId;
      if (selectedQuoteId) invoiceData.quoteId = selectedQuoteId;
      const created = await createInvoice(invoiceData as Parameters<typeof createInvoice>[0]);
      hasUnsavedChanges.current = false;

      // Send email if status is 'sent' and client email is provided
      if (status === 'sent' && clientEmail.trim()) {
        try {
          const emailResponse = await authFetch('/api/email/invoice', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              invoiceId: created.$id,
              invoiceNumber: `INV-${created.$id.slice(-8).toUpperCase()}`,
              clientName: clientName.trim(),
              clientEmail: clientEmail.trim(),
              businessName: user?.businessName || user?.name || 'Blue-Collar AI',
              businessEmail: user?.email || '',
              businessPhone: user?.phone || '',
              items: validItems.map(item => ({
                description: item.description.trim(),
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                total: item.quantity * item.unitPrice,
              })),
              subtotal,
              tax,
              taxRate,
              total,
              dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
              notes: notes.trim(),
              status: 'sent',
            }),
          });

          const emailResult = await emailResponse.json();
          if (emailResponse.ok && emailResult.data?.success) {
            toast.success('Invoice created and email sent!');
          } else {
            toast.success('Invoice created! (Email failed: ' + (emailResult.error || 'unknown') + ')');
          }
        } catch {
          toast.success('Invoice created! (Email delivery unavailable)');
        }
      } else if (status === 'sent') {
        toast.success('Invoice sent! (No client email — email skipped)');
      } else {
        toast.success('Invoice saved as draft');
      }

      router.push('/invoices');
    } catch (error) {
      console.error('Failed to create invoice:', error);
      toast.error('Failed to save invoice');
    } finally {
      setIsSaving(false);
      setShowSendConfirm(false);
    }
  };

  // ── Keyboard shortcut: Ctrl+S ──
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        // Trigger save via form button click
        document.getElementById('save-draft-btn')?.click();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // ── Handle navigation with unsaved changes ──
  const handleBack = () => {
    if (hasUnsavedChanges.current) {
      setPendingNavigation('/invoices');
      setShowLeaveWarning(true);
    } else {
      router.push('/invoices');
    }
  };

  const confirmLeave = () => {
    hasUnsavedChanges.current = false;
    setShowLeaveWarning(false);
    if (pendingNavigation) router.push(pendingNavigation);
  };

  // ── Loading state ──
  if (jobsLoading) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
          <div>
            <div className="h-7 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
            <div className="h-4 w-64 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse mt-2" />
          </div>
        </div>
        {[1, 2, 3].map(i => (
          <div key={i} className="h-40 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* ── Header ── */}
      <ScrollAnimate>
        <div className="flex items-center gap-3">
          <button onClick={handleBack} className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
            <ArrowLeft className="h-5 w-5 text-neutral-500" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Create Invoice</h1>
            <p className="text-neutral-500 text-sm mt-0.5">Create a new invoice for your client.</p>
          </div>
        </div>
      </ScrollAnimate>

      {/* ── Job & Quote Selection ── */}
      <ScrollAnimate delay={0.05}>
        <Card>
          <h3 className="font-semibold text-neutral-900 dark:text-white mb-4">Link to Job & Quote</h3>
          {jobs.length === 0 ? (
            <p className="text-sm text-neutral-500">No jobs found. Create a job first to link invoices, or fill in client details manually below.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Job (optional)</label>
                <div className="relative">
                  <select
                    value={selectedJobId}
                    onChange={e => setSelectedJobId(e.target.value)}
                    className="w-full h-10 px-3 pr-8 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">No job (blank invoice)</option>
                    {jobs.map(job => (
                      <option key={job.$id} value={job.$id}>
                        {job.title} — {job.clientName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Quote (optional)</label>
                <div className="relative">
                  <select
                    value={selectedQuoteId}
                    onChange={e => setSelectedQuoteId(e.target.value)}
                    disabled={!selectedJobId || quotesLoading}
                    className="w-full h-10 px-3 pr-8 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">
                      {quotesLoading ? 'Loading quotes...' : selectedJobId ? 'No quote selected' : 'Select a job first'}
                    </option>
                    {quotes.map(quote => (
                      <option key={quote.$id} value={quote.$id}>
                        Quote — {formatCurrency(quote.total)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 pointer-events-none" />
                </div>
              </div>
            </div>
          )}
          {selectedJobId && (
            <div className="mt-3 flex items-center gap-2">
              <Badge className="bg-brand-500/10 text-brand-600 dark:text-brand-400">
                Linked to: {jobs.find(j => j.$id === selectedJobId)?.title}
              </Badge>
              {selectedQuoteId && (
                <Badge className="bg-green-500/10 text-green-600 dark:text-green-400">
                  Using quote totals
                </Badge>
              )}
            </div>
          )}
        </Card>
      </ScrollAnimate>

      {/* ── Client Information ── */}
      <ScrollAnimate delay={0.1}>
        <Card>
          <h3 className="font-semibold text-neutral-900 dark:text-white mb-4">Client Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                Client Name <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="John Smith"
                value={clientName}
                onChange={e => setClientName(e.target.value)}
              />
              {!clientName.trim() && (
                <p className="text-xs text-red-500">Client name is required</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Email</label>
              <Input
                type="email"
                placeholder="john@email.com"
                value={clientEmail}
                onChange={e => setClientEmail(e.target.value)}
              />
              {!isEmailValid && (
                <p className="text-xs text-red-500">Please enter a valid email</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Phone</label>
              <Input
                type="tel"
                placeholder="(555) 123-4567"
                value={clientPhone}
                onChange={e => setClientPhone(e.target.value)}
              />
              {!isPhoneValid && (
                <p className="text-xs text-red-500">Please enter a valid phone number</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Due Date</label>
              <Input
                type="date"
                value={dueDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => setDueDate(e.target.value)}
                icon={<Calendar className="h-4 w-4" />}
              />
            </div>
          </div>
        </Card>
      </ScrollAnimate>

      {/* ── Line Items ── */}
      <ScrollAnimate delay={0.15}>
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-neutral-900 dark:text-white">Line Items</h3>
            <Button variant="ghost" size="sm" onClick={addItem}>
              <Plus className="h-4 w-4" /> Add Item
            </Button>
          </div>

          <div className="space-y-3">
            {/* Column headers */}
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-neutral-500 px-1">
              <div className="col-span-5">Description</div>
              <div className="col-span-2 text-center">Qty</div>
              <div className="col-span-2 text-right">Unit Price</div>
              <div className="col-span-2 text-right">Total</div>
              <div className="col-span-1" />
            </div>

            {/* Line item rows */}
            {items.map(item => (
              <div key={item.id} className="grid grid-cols-12 gap-2 items-center group">
                <div className="col-span-5">
                  <input
                    value={item.description}
                    onChange={e => updateItem(item.id, 'description', e.target.value)}
                    placeholder="e.g. Install 200A panel"
                    className="w-full h-9 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={e => updateItem(item.id, 'quantity', e.target.value)}
                    onBlur={e => handleItemBlur(item.id, 'quantity', Number(e.target.value))}
                    min="1"
                    step="1"
                    className="w-full h-9 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-center focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    value={item.unitPrice || ''}
                    onChange={e => updateItem(item.id, 'unitPrice', e.target.value)}
                    onBlur={e => handleItemBlur(item.id, 'unitPrice', Number(e.target.value))}
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full h-9 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-right focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div className="col-span-2 text-right text-sm font-medium">
                  {formatCurrency(item.quantity * item.unitPrice)}
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    onClick={() => removeItem(item.id)}
                    disabled={items.length <= 1}
                    className="p-1 rounded text-neutral-400 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Subtotal ({validItems.length} items)</span>
              <span className="font-medium">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <span className="text-neutral-500">Tax</span>
                <div className="relative">
                  <input
                    type="number"
                    value={Math.round(taxRate * 100)}
                    onChange={e => {
                      const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                      setTaxRate(v / 100);
                    }}
                    min="0"
                    max="100"
                    step="0.5"
                    className="w-14 h-6 px-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-center focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                  <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 pointer-events-none">%</span>
                </div>
              </div>
              <span className="font-medium">{formatCurrency(tax)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <span>Total</span>
              <span className="text-brand-500">{formatCurrency(total)}</span>
            </div>
          </div>

          {items.length > 1 && (
            <p className="text-xs text-neutral-400 mt-2">
              Items without a description are excluded from totals and will not be saved.
            </p>
          )}
        </Card>
      </ScrollAnimate>

      {/* ── Notes ── */}
      <ScrollAnimate delay={0.2}>
        <Card>
          <Textarea
            label="Notes (optional)"
            placeholder="Payment terms, thank you note, special instructions..."
            value={notes}
            onChange={e => setNotes(e.target.value)}
          />
        </Card>
      </ScrollAnimate>

      {/* ── Actions ── */}
      <ScrollAnimate delay={0.25}>
        <div className="flex gap-3 pb-8">
          <Button
            id="save-draft-btn"
            variant="secondary"
            onClick={() => handleSave('draft')}
            className="flex-1"
            disabled={isSaving || !clientName.trim()}
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isSaving ? 'Saving...' : 'Save as Draft'}
          </Button>
          <Button
            onClick={() => handleSave('sent')}
            className="flex-1"
            disabled={isSaving || !isFormValid}
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {isSaving ? 'Sending...' : 'Send Invoice'}
          </Button>
        </div>
      </ScrollAnimate>

      {/* ── Send Confirmation Modal ── */}
      <Modal isOpen={showSendConfirm} onClose={() => setShowSendConfirm(false)} title="Send Invoice?" size="sm">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <Send className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-neutral-900 dark:text-white font-medium">
                Send this invoice to {clientName || 'your client'}?
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                Total: <span className="font-semibold">{formatCurrency(total)}</span> • Due: {dueDate ? new Date(dueDate + 'T00:00:00').toLocaleDateString() : 'No due date'}
              </p>
            </div>
          </div>
          <p className="text-xs text-neutral-500">
            The invoice status will change to &quot;Sent&quot; and you&apos;ll be able to track payment from the invoices list.
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowSendConfirm(false)}>
              Cancel
            </Button>
            <Button onClick={() => saveInvoice('sent')} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {isSaving ? 'Sending...' : 'Yes, Send'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Unsaved Changes Warning Modal ── */}
      <Modal isOpen={showLeaveWarning} onClose={() => setShowLeaveWarning(false)} title="Unsaved Changes" size="sm">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-sm text-neutral-900 dark:text-white font-medium">
                You have unsaved changes
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">
                Leaving now will discard your invoice. Save as draft first to keep your work.
              </p>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowLeaveWarning(false)}>
              Stay
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                hasUnsavedChanges.current = false;
                handleSave('draft').then(() => {
                  setShowLeaveWarning(false);
                });
              }}
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Draft & Leave
            </Button>
            <Button variant="destructive" onClick={confirmLeave}>
              Discard
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
