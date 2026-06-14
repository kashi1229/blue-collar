'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Plus, Trash2, Save, Send,
  Calendar, Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useAuth } from '@/hooks/use-auth';
import { createInvoice } from '@/lib/database';
import { formatCurrency, generateId, calculateSubtotal, calculateTax } from '@/lib/utils';
import toast from 'react-hot-toast';

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export default function CreateInvoicePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [items, setItems] = useState<LineItem[]>([
    { id: generateId(), description: '', quantity: 1, unitPrice: 0 },
  ]);

  const addItem = () => {
    setItems(prev => [...prev, { id: generateId(), description: '', quantity: 1, unitPrice: 0 }]);
  };

  const updateItem = (id: string, field: keyof LineItem, value: string | number) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(prev => prev.filter(item => item.id !== id));
    }
  };

  const subtotal = calculateSubtotal(items);
  const tax = calculateTax(subtotal);
  const total = subtotal + tax;

  const hasValidItems = items.some(item => item.description.trim() && item.quantity > 0 && item.unitPrice > 0);

  const handleSave = async (status: 'draft' | 'sent') => {
    if (!clientName.trim()) {
      toast.error('Client name is required');
      return;
    }
    if (!hasValidItems) {
      toast.error('Add at least one line item with description, quantity, and price');
      return;
    }
    if (!user?.$id) {
      toast.error('You must be logged in');
      return;
    }
    setIsSaving(true);
    try {
      await createInvoice({
        userId: user.$id,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim(),
        total,
        subtotal,
        tax,
        taxRate: 0.08,
        status,
        dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        notes: notes.trim(),
        items: items
          .filter(item => item.description.trim())
          .map(item => ({
            id: item.id,
            description: item.description.trim(),
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.quantity * item.unitPrice,
          })),
      });
      toast.success(status === 'draft' ? 'Invoice saved as draft' : 'Invoice sent!');
      router.push('/invoices');
    } catch (error) {
      console.error('Failed to create invoice:', error);
      toast.error('Failed to save invoice');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <ScrollAnimate>
        <div className="flex items-center gap-3">
          <Link href="/invoices" className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
            <ArrowLeft className="h-5 w-5 text-neutral-500" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Create Invoice</h1>
            <p className="text-neutral-500 text-sm mt-0.5">Create a new invoice for your client.</p>
          </div>
        </div>
      </ScrollAnimate>

      <ScrollAnimate delay={0.1}>
        <Card>
          <h3 className="font-semibold text-neutral-900 dark:text-white mb-4">Client Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Client Name *" placeholder="John Smith" value={clientName} onChange={e => setClientName(e.target.value)} />
            <Input label="Email" type="email" placeholder="john@email.com" value={clientEmail} onChange={e => setClientEmail(e.target.value)} />
            <Input label="Phone" type="tel" placeholder="(555) 123-4567" value={clientPhone} onChange={e => setClientPhone(e.target.value)} />
            <Input label="Due Date" type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} icon={<Calendar className="h-4 w-4" />} />
          </div>
        </Card>
      </ScrollAnimate>

      <ScrollAnimate delay={0.15}>
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-neutral-900 dark:text-white">Line Items</h3>
            <Button variant="ghost" size="sm" onClick={addItem}><Plus className="h-4 w-4" /> Add Item</Button>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-neutral-500 px-1">
              <div className="col-span-5">Description</div>
              <div className="col-span-2 text-center">Qty</div>
              <div className="col-span-2 text-right">Price</div>
              <div className="col-span-2 text-right">Total</div>
              <div className="col-span-1" />
            </div>

            {items.map(item => (
              <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5">
                  <input value={item.description} onChange={e => updateItem(item.id, 'description', e.target.value)} placeholder="Item description" className="w-full h-9 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
                <div className="col-span-2">
                  <input type="number" value={item.quantity} onChange={e => updateItem(item.id, 'quantity', Math.max(1, Number(e.target.value)))} min="1" className="w-full h-9 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-center focus:outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
                <div className="col-span-2">
                  <input type="number" value={item.unitPrice || ''} onChange={e => updateItem(item.id, 'unitPrice', Math.max(0, Number(e.target.value)))} min="0" step="0.01" placeholder="0.00" className="w-full h-9 px-2 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-right focus:outline-none focus:ring-1 focus:ring-brand-500" />
                </div>
                <div className="col-span-2 text-right text-sm font-medium">
                  {formatCurrency(item.quantity * item.unitPrice)}
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    onClick={() => removeItem(item.id)}
                    disabled={items.length <= 1}
                    className="p-1 rounded text-neutral-400 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Subtotal</span>
              <span className="font-medium">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-neutral-500">Tax (8%)</span>
              <span className="font-medium">{formatCurrency(tax)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <span>Total</span>
              <span className="text-brand-500">{formatCurrency(total)}</span>
            </div>
          </div>
        </Card>
      </ScrollAnimate>

      <ScrollAnimate delay={0.2}>
        <Card>
          <Textarea label="Notes (optional)" placeholder="Payment terms, thank you note, etc." value={notes} onChange={e => setNotes(e.target.value)} />
        </Card>
      </ScrollAnimate>

      <ScrollAnimate delay={0.25}>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => handleSave('draft')} className="flex-1" disabled={isSaving || !clientName.trim()}>
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isSaving ? 'Saving...' : 'Save as Draft'}
          </Button>
          <Button onClick={() => handleSave('sent')} className="flex-1" disabled={isSaving || !clientName.trim() || !hasValidItems}>
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {isSaving ? 'Sending...' : 'Send Invoice'}
          </Button>
        </div>
      </ScrollAnimate>
    </div>
  );
}
