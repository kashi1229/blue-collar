import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { getStripe, findOrCreateCustomer, isStripeConfigured } from '@/lib/stripe';
import { updateUser, getUser } from '@/lib/database';
import { updateUserPrefs } from '@/lib/auth';
import { PLANS } from '@/lib/plans';
import type Stripe from 'stripe';

function getRequiredStringField(
  user: Record<string, unknown>,
  field: string
): string | null {
  const val = user[field];
  if (typeof val === 'string' && val.length > 0) return val;
  return null;
}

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

    // 3. Check Stripe config
    if (!isStripeConfigured()) {
      return NextResponse.json(
        { error: 'Stripe is not configured. Add STRIPE_SECRET_KEY to .env.local.' },
        { status: 503 }
      );
    }

    // 4. CSRF check — reject requests without Origin or Referer
    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');
    const requestUrl = new URL(request.url);
    if (origin || referer) {
      const source = origin || referer || '';
      try {
        const sourceHost = new URL(source).host;
        if (sourceHost !== requestUrl.host) {
          return NextResponse.json(
            { error: 'CSRF check failed' },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json(
          { error: 'CSRF check failed' },
          { status: 403 }
        );
      }
    }

    // 5. Parse request
    const body = await request.json();
    const { action, planId } = body;

    if (!action || typeof action !== 'string') {
      return NextResponse.json(
        { error: 'Missing action parameter' },
        { status: 400 }
      );
    }

    const stripe = getStripe();
    const baseUrl = requestUrl.origin;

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
        await updateUser(authUser.$id, { stripeCustomerId: customer.id });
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
        success_url: `${baseUrl}/settings?tab=billing&upgraded=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/settings?tab=billing`,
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

      const stripeSubId = getRequiredStringField(fullUser, 'stripeSubscriptionId');
      if (!stripeSubId) {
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

      // Retrieve current subscription to get the item ID
      const subscription = await stripe.subscriptions.retrieve(stripeSubId) as unknown as Stripe.Subscription;
      const currentItem = subscription.items.data[0];

      if (!currentItem) {
        return NextResponse.json(
          { error: 'No subscription items found' },
          { status: 400 }
        );
      }

      // Schedule the price change at period end by updating the item.
      // proration_behavior: 'none' means no immediate charge/credit.
      // The webhook 'customer.subscription.updated' will fire when the
      // price actually changes and update the plan in the DB.
      await stripe.subscriptionItems.update(currentItem.id, {
        price: newPriceId,
        proration_behavior: 'none',
      });

      // Do NOT update the plan in the DB here.
      // The webhook handler will update the plan when the price change
      // takes effect at period end.

      return NextResponse.json({
        data: {
          message: `Plan will change to ${planDef.name} at the end of the current billing period`,
        },
      });
    }

    // ─── Cancel Subscription ─────────────────────────────
    if (action === 'cancel') {
      const stripeSubId = getRequiredStringField(fullUser, 'stripeSubscriptionId');
      if (!stripeSubId) {
        return NextResponse.json(
          { error: 'No active subscription found' },
          { status: 400 }
        );
      }

      // Cancel at period end (don't revoke access immediately)
      await stripe.subscriptions.update(stripeSubId, {
        cancel_at_period_end: true,
      });

      // Update user subscription status
      await updateUser(authUser.$id, { subscriptionStatus: 'canceled' });
      await updateUserPrefs({ subscriptionStatus: 'canceled' });

      return NextResponse.json({
        data: {
          message: 'Subscription will be cancelled at the end of the billing period',
        },
      });
    }

    // ─── Stripe Customer Portal ──────────────────────────
    if (action === 'portal') {
      const stripeCustomerId = getRequiredStringField(fullUser, 'stripeCustomerId');
      if (!stripeCustomerId) {
        return NextResponse.json(
          { error: 'No Stripe customer found. Subscribe to a plan first.' },
          { status: 400 }
        );
      }

      const session = await stripe.billingPortal.sessions.create({
        customer: stripeCustomerId,
        return_url: `${baseUrl}/settings?tab=billing`,
      });

      return NextResponse.json({
        data: { url: session.url },
      });
    }

    // ─── Reactivate (undo cancel) ────────────────────────
    if (action === 'reactivate') {
      const stripeSubId = getRequiredStringField(fullUser, 'stripeSubscriptionId');
      if (!stripeSubId) {
        return NextResponse.json(
          { error: 'No active subscription found' },
          { status: 400 }
        );
      }

      await stripe.subscriptions.update(stripeSubId, {
        cancel_at_period_end: false,
      });

      await updateUser(authUser.$id, { subscriptionStatus: 'active' });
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
