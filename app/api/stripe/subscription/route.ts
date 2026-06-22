import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { getStripe, findOrCreateCustomer, isStripeConfigured } from '@/lib/stripe';
import { updateUser, getUser } from '@/lib/database';
import { updateUserPrefs } from '@/lib/auth';
import { PLANS, type PlanId } from '@/lib/plans';
import type Stripe from 'stripe';

export async function POST(request: NextRequest) {
  try {
    // 1. Verify authentication
    const { user: authUser, error } = await verifyAuth(request);
    if (error || !authUser) return error!;

    // 2. Fetch full user data from DB
    let fullUser: Record<string, unknown>;
    try {
      fullUser = await getUser(authUser.$id);
    } catch {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // 2. Check Stripe config
    if (!isStripeConfigured()) {
      return NextResponse.json(
        { error: 'Stripe is not configured. Add STRIPE_SECRET_KEY to .env.local.' },
        { status: 503 }
      );
    }

    // 3. Parse request
    const body = await request.json();
    const { action, planId } = body;

    if (!action || typeof action !== 'string') {
      return NextResponse.json(
        { error: 'Missing action parameter' },
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const origin = request.headers.get('origin') || new URL(request.url).origin;

    // ─── Create Subscription Checkout Session ────────────
    if (action === 'upgrade' || action === 'subscribe') {
      if (!planId || typeof planId !== 'string') {
        return NextResponse.json(
          { error: 'Missing planId parameter' },
          { status: 400 }
        );
      }

      const planDef = PLANS.find(p => p.id === planId);
      if (!planDef) {
        return NextResponse.json(
          { error: 'Invalid plan' },
          { status: 400 }
        );
      }

      if (planDef.price === 0) {
        return NextResponse.json(
          { error: 'Cannot subscribe to free plan' },
          { status: 400 }
        );
      }

      if (!planDef.stripePriceId) {
        return NextResponse.json(
          { error: 'Stripe Price ID not configured for this plan. Add NEXT_PUBLIC_STRIPE_PRICE_' + planId.toUpperCase() + ' to .env.local.' },
          { status: 500 }
        );
      }

      // Find or create Stripe customer
      const customer = await findOrCreateCustomer(authUser.email, authUser.name);

      // Save Stripe customer ID to user
      try {
        await updateUser(authUser.$id, { stripeCustomerId: customer.id } as Record<string, unknown>);
        await updateUserPrefs({ stripeCustomerId: customer.id });
      } catch {
        // Best-effort — continue with checkout even if DB sync fails
      }

      // Create subscription checkout session
      const session = await stripe.checkout.sessions.create({
        customer: customer.id,
        payment_method_types: ['card'],
        line_items: [
          {
            price: planDef.stripePriceId,
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: `${origin}/settings?tab=billing&upgraded=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/settings?tab=billing`,
        metadata: {
          userId: authUser.$id,
          planId: planDef.id,
        },
        subscription_data: {
          metadata: {
            userId: authUser.$id,
            planId: planDef.id,
          },
        },
      });

      return NextResponse.json({
        data: { url: session.url, sessionId: session.id },
      });
    }

    // ─── Downgrade (takes effect at period end) ──────────
    if (action === 'downgrade') {
      if (!planId || typeof planId !== 'string') {
        return NextResponse.json(
          { error: 'Missing planId parameter' },
          { status: 400 }
        );
      }

      if (!fullUser.stripeSubscriptionId) {
        return NextResponse.json(
          { error: 'No active subscription found' },
          { status: 400 }
        );
      }

      const planDef = PLANS.find(p => p.id === planId);
      if (!planDef) {
        return NextResponse.json(
          { error: 'Invalid plan' },
          { status: 400 }
        );
      }

      // Get the new price ID
      const newPriceId = planDef.stripePriceId;
      if (!newPriceId) {
        return NextResponse.json(
          { error: 'Stripe Price ID not configured for this plan' },
          { status: 500 }
        );
      }

      // Update the subscription to the new price at period end
      const subscription = await stripe.subscriptions.retrieve(fullUser.stripeSubscriptionId as string) as unknown as Stripe.Subscription;
      const currentItem = subscription.items.data[0];

      if (currentItem) {
        await stripe.subscriptionItems.update(currentItem.id, {
          price: newPriceId,
        });
      }

      // Update user plan in DB
      await updateUser(authUser.$id, { plan: planId as PlanId });
      await updateUserPrefs({ plan: planId as PlanId });

      return NextResponse.json({
        data: {
          message: `Plan will change to ${planDef.name} at the end of the current billing period`,
        },
      });
    }

    // ─── Cancel Subscription ─────────────────────────────
    if (action === 'cancel') {
      if (!fullUser.stripeSubscriptionId) {
        return NextResponse.json(
          { error: 'No active subscription found' },
          { status: 400 }
        );
      }

      // Cancel at period end (don't revoke access immediately)
      await stripe.subscriptions.update(fullUser.stripeSubscriptionId as string, {
        cancel_at_period_end: true,
      });

      // Update user subscription status
      await updateUser(authUser.$id, { subscriptionStatus: 'canceled' } as Record<string, unknown>);
      await updateUserPrefs({ subscriptionStatus: 'canceled' });

      return NextResponse.json({
        data: {
          message: 'Subscription will be cancelled at the end of the billing period',
        },
      });
    }

    // ─── Stripe Customer Portal ──────────────────────────
    if (action === 'portal') {
      if (!fullUser.stripeCustomerId) {
        return NextResponse.json(
          { error: 'No Stripe customer found. Subscribe to a plan first.' },
          { status: 400 }
        );
      }

      const session = await stripe.billingPortal.sessions.create({
        customer: fullUser.stripeCustomerId as string,
        return_url: `${origin}/settings?tab=billing`,
      });

      return NextResponse.json({
        data: { url: session.url },
      });
    }

    // ─── Reactivate (undo cancel) ────────────────────────
    if (action === 'reactivate') {
      if (!fullUser.stripeSubscriptionId) {
        return NextResponse.json(
          { error: 'No active subscription found' },
          { status: 400 }
        );
      }

      await stripe.subscriptions.update(fullUser.stripeSubscriptionId as string, {
        cancel_at_period_end: false,
      });

      await updateUser(authUser.$id, { subscriptionStatus: 'active' } as Record<string, unknown>);
      await updateUserPrefs({ subscriptionStatus: 'active' });

      return NextResponse.json({
        data: { message: 'Subscription reactivated' },
      });
    }

    return NextResponse.json(
      { error: 'Invalid action. Supported: upgrade, subscribe, downgrade, cancel, portal, reactivate' },
      { status: 400 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Subscription operation failed';

    if (message.includes('Unauthorized') || message.includes('Not authenticated')) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.error('Subscription API error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
