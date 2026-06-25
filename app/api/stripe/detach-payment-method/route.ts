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
    const { paymentMethodId } = body;

    if (!paymentMethodId) {
      return NextResponse.json({ error: 'No payment method ID' }, { status: 400 });
    }

    const stripe = getStripe();

    const detached = await stripe.paymentMethods.detach(paymentMethodId);

    return NextResponse.json({
      data: { id: detached.id, message: 'Payment method removed' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to detach payment method';
    console.error('Detach payment method error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
