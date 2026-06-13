import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { createCheckoutSession, isStripeConfigured } from '@/lib/stripe';
import { getInvoice, updateInvoice } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    // 1. Verify authentication
    const { user, error } = await verifyAuth(request);
    if (error || !user) return error!;

    // 2. Check Stripe config
    if (!isStripeConfigured()) {
      return NextResponse.json(
        { error: 'Stripe is not configured. Add STRIPE_SECRET_KEY to .env.local.' },
        { status: 503 }
      );
    }

    // 3. Parse and validate request body
    const body = await request.json();
    const { invoiceId } = body;

    if (!invoiceId || typeof invoiceId !== 'string') {
      return NextResponse.json(
        { error: 'No invoice ID provided' },
        { status: 400 }
      );
    }

    // 4. Fetch invoice from Appwrite
    const invoiceDoc = await getInvoice(invoiceId) as Record<string, unknown>;

    if (!invoiceDoc) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // 5. Verify ownership
    if (invoiceDoc.userId !== user.$id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // 6. Check invoice status — can't pay already-paid or void invoices
    if (invoiceDoc.status === 'paid') {
      return NextResponse.json(
        { error: 'This invoice has already been paid.' },
        { status: 400 }
      );
    }

    if (invoiceDoc.status === 'void') {
      return NextResponse.json(
        { error: 'This invoice has been voided and cannot be paid.' },
        { status: 400 }
      );
    }

    // 7. Calculate total amount
    let amount = Number(invoiceDoc.total) || 0;
    if (amount <= 0 && invoiceDoc.items) {
      try {
        const items = Array.isArray(invoiceDoc.items)
          ? invoiceDoc.items
          : JSON.parse(String(invoiceDoc.items));
        amount = items.reduce(
          (sum: number, item: { quantity: number; unitPrice: number }) =>
            sum + (item.quantity * item.unitPrice),
          0
        );
        const taxRate = Number(invoiceDoc.taxRate) || 0.08;
        amount = Math.round(amount * (1 + taxRate) * 100) / 100;
      } catch {
        // Fall back to total field
      }
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Invoice has no amount to charge.' },
        { status: 400 }
      );
    }

    // 8. Get origin for success/cancel URLs
    const origin = request.headers.get('origin') || new URL(request.url).origin;

    // 9. Create Stripe Checkout Session
    const session = await createCheckoutSession({
      invoiceId,
      amount,
      description: `Invoice #${String(invoiceDoc.$id || '').slice(-8) || 'Unknown'}`,
      customerEmail: user.email || undefined,
      successUrl: `${origin}/invoices?paid=true&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${origin}/invoices`,
      metadata: {
        userId: user.$id,
      },
    });

    // 10. Update invoice with Stripe session ID
    await updateInvoice(invoiceId, {
      stripePaymentId: session.sessionId,
      status: 'sent',
    });

    return NextResponse.json({ data: session });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Checkout creation failed';

    if (message.includes('Unauthorized') || message.includes('Not authenticated')) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.error('Stripe checkout error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
