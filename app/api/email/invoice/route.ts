import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { sendInvoiceEmail, isEmailConfigured, getEmailConfigError, isValidEmail } from '@/lib/email';
import type { InvoiceEmailData } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    // 1. Verify authentication
    const { user, error } = await verifyAuth(request);
    if (error || !user) {
      return error || NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // 2. Check email configuration
    if (!isEmailConfigured()) {
      return NextResponse.json(
        { error: getEmailConfigError() || 'Email is not configured' },
        { status: 503 }
      );
    }

    // 3. Parse request body
    const body = await request.json();
    const {
      invoiceId,
      invoiceNumber,
      clientName,
      clientEmail,
      businessName,
      businessEmail,
      businessPhone,
      items,
      subtotal,
      tax,
      taxRate,
      total,
      dueDate,
      notes,
      status,
    } = body;

    // 4. Validate required fields
    if (!invoiceId) {
      return NextResponse.json({ error: 'Invoice ID is required' }, { status: 400 });
    }

    if (!clientEmail || !isValidEmail(clientEmail)) {
      return NextResponse.json({ error: 'Valid client email is required' }, { status: 400 });
    }

    if (!clientName) {
      return NextResponse.json({ error: 'Client name is required' }, { status: 400 });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'At least one invoice item is required' }, { status: 400 });
    }

    if (!businessName) {
      return NextResponse.json({ error: 'Business name is required' }, { status: 400 });
    }

    if (total == null || total <= 0) {
      return NextResponse.json({ error: 'Valid total amount is required' }, { status: 400 });
    }

    if (!dueDate) {
      return NextResponse.json({ error: 'Due date is required' }, { status: 400 });
    }

    // 5. Build email data
    const emailData: InvoiceEmailData = {
      invoiceId,
      invoiceNumber: invoiceNumber || `INV-${invoiceId.slice(-8).toUpperCase()}`,
      clientName,
      clientEmail,
      businessName,
      businessEmail: businessEmail || user.email,
      businessPhone: businessPhone || '',
      items: items.map((item: Record<string, unknown>) => ({
        description: String(item.description || ''),
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        total: Number(item.total) || 0,
      })),
      subtotal: Number(subtotal) || 0,
      tax: Number(tax) || 0,
      taxRate: Number(taxRate) || 0,
      total: Number(total),
      dueDate,
      notes: notes || '',
      status: status || 'sent',
    };

    // 6. Send the email
    const result = await sendInvoiceEmail(emailData);

    if (!result.success) {
      console.error('Invoice email failed:', result.error);
      return NextResponse.json(
        { error: result.error || 'Failed to send invoice email' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      data: {
        success: true,
        messageId: result.messageId,
        message: `Invoice sent to ${clientEmail}`,
      },
    });
  } catch (err) {
    console.error('Email API error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
