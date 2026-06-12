'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  FileText, Plus, Search, Eye, Send,
  Download, Trash2, DollarSign, Clock,
  CheckCircle2, CreditCard, ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { formatCurrency, formatDate, getStatusColor, getStatusLabel, generateId } from '@/lib/utils';
import toast from 'react-hot-toast';

type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';

interface Invoice {
  id: string;
  number: string;
  clientName: string;
  amount: number;
  status: InvoiceStatus;
  date: string;
  dueDate: string;
  items: Array<{ description: string; quantity: number; unitPrice: number }>;
}

const mockInvoices: Invoice[] = [
  { id: '1', number: 'INV-2024-001', clientName: 'Sarah Chen', amount: 2400, status: 'paid', date: '2024-01-15', dueDate: '2024-02-15', items: [{ description: 'Kitchen rewiring', quantity: 1, unitPrice: 2400 }] },
  { id: '2', number: 'INV-2024-002', clientName: 'Mike Rodriguez', amount: 4500, status: 'sent', date: '2024-01-18', dueDate: '2024-02-18', items: [{ description: 'Panel upgrade', quantity: 1, unitPrice: 4500 }] },
  { id: '3', number: 'INV-2024-003', clientName: 'James Walker', amount: 850, status: 'overdue', date: '2024-01-10', dueDate: '2024-02-10', items: [{ description: 'Outlet installation', quantity: 4, unitPrice: 212.5 }] },
  { id: '4', number: 'INV-2024-004', clientName: 'Emily Davis', amount: 1800, status: 'draft', date: '2024-01-20', dueDate: '2024-02-20', items: [{ description: 'EV charger install', quantity: 1, unitPrice: 1800 }] },
];

const filters = ['All', 'Draft', 'Sent', 'Paid', 'Overdue'];

export default function InvoicesPage() {
  const [activeFilter, setActiveFilter] = useState('All');
  const [invoices, setInvoices] = useState<Invoice[]>(mockInvoices);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  const filtered = activeFilter === 'All'
    ? invoices
    : invoices.filter(i => i.status === activeFilter.toLowerCase());

  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.amount, 0);
  const pendingAmount = invoices.filter(i => i.status === 'sent' || i.status === 'overdue').reduce((sum, i) => sum + i.amount, 0);

  const handleSend = (id: string) => {
    setInvoices(prev => prev.map(i => i.id === id ? { ...i, status: 'sent' as InvoiceStatus } : i));
    toast.success('Invoice sent!');
    setShowDetail(false);
  };

  const handleMarkPaid = (id: string) => {
    setInvoices(prev => prev.map(i => i.id === id ? { ...i, status: 'paid' as InvoiceStatus } : i));
    toast.success('Invoice marked as paid!');
    setShowDetail(false);
  };

  const handlePayStripe = (id: string) => {
    toast.success('Stripe checkout link generated!');
  };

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
          <ScrollAnimate key={invoice.id} delay={i * 0.05}>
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
                      <span className="font-medium text-neutral-900 dark:text-white text-sm">{invoice.number}</span>
                      <Badge className={getStatusColor(invoice.status)}>
                        {getStatusLabel(invoice.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">{invoice.clientName} - Due {formatDate(invoice.dueDate)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-lg font-bold text-neutral-900 dark:text-white">{formatCurrency(invoice.amount)}</span>
                  <div className="flex gap-1">
                    {invoice.status === 'draft' && (
                      <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); handleSend(invoice.id); }}>
                        <Send className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {(invoice.status === 'sent' || invoice.status === 'overdue') && (
                      <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); handlePayStripe(invoice.id); }}>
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
                <h3 className="font-semibold text-neutral-900 dark:text-white">{selectedInvoice.number}</h3>
                <p className="text-sm text-neutral-500">{selectedInvoice.clientName}</p>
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
                <span className="text-brand-500">{formatCurrency(selectedInvoice.amount)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-neutral-500">Date:</span>
                <span className="ml-2 text-neutral-900 dark:text-white">{formatDate(selectedInvoice.date)}</span>
              </div>
              <div>
                <span className="text-neutral-500">Due:</span>
                <span className="ml-2 text-neutral-900 dark:text-white">{formatDate(selectedInvoice.dueDate)}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {selectedInvoice.status === 'draft' && (
                <Button onClick={() => handleSend(selectedInvoice.id)} className="flex-1">
                  <Send className="h-4 w-4" /> Send Invoice
                </Button>
              )}
              {(selectedInvoice.status === 'sent' || selectedInvoice.status === 'overdue') && (
                <>
                  <Button onClick={() => handlePayStripe(selectedInvoice.id)} className="flex-1">
                    <CreditCard className="h-4 w-4" /> Pay with Stripe
                  </Button>
                  <Button variant="success" onClick={() => handleMarkPaid(selectedInvoice.id)} className="flex-1">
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
