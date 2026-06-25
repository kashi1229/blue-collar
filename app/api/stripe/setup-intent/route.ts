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
    const { stripeCustomerId } = body;

    if (!stripeCustomerId) {
      return NextResponse.json({ error: 'No Stripe customer ID' }, { status: 400 });
    }

    const stripe = getStripe();

    const setupIntent = await stripe.setupIntents.create({
      customer: stripeCustomerId,
      metadata: {
        userId: authUser.$id,
      },
    });

    return NextResponse.json({
      data: {
        clientSecret: setupIntent.client_secret,
        setupIntentId: setupIntent.id,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create setup intent';
    console.error('Setup intent error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
