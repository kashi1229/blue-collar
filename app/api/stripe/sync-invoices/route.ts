/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { getStripe, isStripeConfigured } from '@/lib/stripe';

export async function POST(request: NextRequest) {
  try {
    const { user: authUser, error } = await verifyAuth(request);
    if (error || !authUser) return error!;

    if (!isStripeConfigured()) {
      return NextResponse.json({ error: 'Stripe not configured' }, { status: 503 });
    }

    const body = await request.json();
    const { stripeCustomerId, limit = 12 } = body;

    if (!stripeCustomerId) {
      return NextResponse.json({ error: 'No Stripe customer ID' }, { status: 400 });
    }

    const stripe = getStripe();

    const [invoices] = await Promise.all([
      stripe.invoices.list({
        customer: stripeCustomerId,
        limit: Math.min(limit, 100),
      }),
    ]);

    const mappedInvoices = invoices.data.map((inv: any) => ({
      id: inv.id,
      number: inv.number,
      status: inv.status,
      amountDue: inv.amount_due,
      amountPaid: inv.amount_paid,
      amountRemaining: inv.amount_remaining,
      currency: inv.currency,
      created: inv.created,
      paidAt: inv.status_transitions?.paid_at,
      pdfUrl: inv.invoice_pdf,
      hostedUrl: inv.hosted_invoice_url,
      lines: inv.lines.data.map((line: any) => ({
        description: line.description,
        amount: line.amount,
        periodStart: line.period?.start,
        periodEnd: line.period?.end,
      })),
    }));

    return NextResponse.json({
      data: { invoices: mappedInvoices },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to sync invoices';
    console.error('Sync invoices error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
