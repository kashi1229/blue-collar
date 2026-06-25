/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { getStripe, findOrCreateCustomer, isStripeConfigured } from '@/lib/stripe';
import { getAdminDatabases, isServerAppwriteConfigured } from '@/lib/server-appwrite';
import { appwriteConfig } from '@/lib/appwrite-config';
import { getStripePriceId, getPlanById, type BillingInterval } from '@/lib/plans';

export async function POST(request: NextRequest) {
  try {
    const { user: authUser, error } = await verifyAuth(request);
    if (error || !authUser) return error!;

    if (!isStripeConfigured()) {
      return NextResponse.json(
        { error: 'Stripe is not configured' },
        { status: 503 }
      );
    }

    if (!isServerAppwriteConfigured()) {
      return NextResponse.json(
        { error: 'Server Appwrite not configured' },
        { status: 503 }
      );
    }

    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');
    const requestUrl = new URL(request.url);
    if (origin || referer) {
      const source = origin || referer || '';
      try {
        const sourceHost = new URL(source).host;
        if (sourceHost !== requestUrl.host) {
          return NextResponse.json({ error: 'CSRF check failed' }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: 'CSRF check failed' }, { status: 403 });
      }
    }

    const body = await request.json();
    const { action, planId, billingInterval } = body as {
      action?: string;
      planId?: string;
      billingInterval?: BillingInterval;
    };

    if (!action || typeof action !== 'string') {
      return NextResponse.json({ error: 'Missing action' }, { status: 400 });
    }

    const stripe = getStripe();
    const baseUrl = requestUrl.origin;
    const db = getAdminDatabases();
    const usersCollection = appwriteConfig.collections.users;
    const interval: BillingInterval = billingInterval === 'year' ? 'year' : 'month';

    if (action === 'upgrade' || action === 'subscribe') {
      if (!planId || typeof planId !== 'string') {
        return NextResponse.json({ error: 'Missing planId' }, { status: 400 });
      }

      const planDef = getPlanById(planId as any);
      if (planDef.monthlyPrice === 0) {
        return NextResponse.json({ error: 'Cannot subscribe to free plan' }, { status: 400 });
      }

      const priceId = getStripePriceId(planDef.id, interval);
      if (!priceId) {
        return NextResponse.json(
          { error: `Stripe Price ID not configured for ${planDef.name} (${interval})` },
          { status: 500 }
        );
      }

      const customer = await findOrCreateCustomer(authUser.email, authUser.name);

      try {
        await db.updateDocument(appwriteConfig.databaseId, usersCollection, authUser.$id, {
          stripeCustomerId: customer.id,
        });
      } catch { }

      const session = await stripe.checkout.sessions.create({
        customer: customer.id,
        payment_method_types: ['card'],
        line_items: [{ price: priceId, quantity: 1 }],
        mode: 'subscription',
        success_url: `${baseUrl}/billing?upgraded=true&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/billing`,
        metadata: {
          userId: authUser.$id,
          planId: planDef.id,
          billingInterval: interval,
        },
        subscription_data: {
          metadata: {
            userId: authUser.$id,
            planId: planDef.id,
            billingInterval: interval,
          },
        },
      });

      return NextResponse.json({ data: { url: session.url, sessionId: session.id } });
    }

    if (action === 'downgrade') {
      if (!planId || typeof planId !== 'string') {
        return NextResponse.json({ error: 'Missing planId' }, { status: 400 });
      }

      const userDoc = await db.getDocument(appwriteConfig.databaseId, usersCollection, authUser.$id);
      const stripeSubId = (userDoc as any).stripeSubscriptionId as string | undefined;
      if (!stripeSubId) {
        return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
      }

      const planDef = getPlanById(planId as any);
      const newPriceId = getStripePriceId(planDef.id, interval);
      if (!newPriceId) {
        return NextResponse.json({ error: 'Price ID not configured' }, { status: 500 });
      }

      const sub = await stripe.subscriptions.retrieve(stripeSubId) as any;
      const currentItem = sub.items.data[0];
      if (!currentItem) {
        return NextResponse.json({ error: 'No subscription items' }, { status: 400 });
      }

      await stripe.subscriptionItems.update(currentItem.id, {
        price: newPriceId,
        proration_behavior: 'none',
      });

      return NextResponse.json({
        data: { message: `Plan will change to ${planDef.name} at period end` },
      });
    }

    if (action === 'cancel') {
      const userDoc = await db.getDocument(appwriteConfig.databaseId, usersCollection, authUser.$id);
      const stripeSubId = (userDoc as any).stripeSubscriptionId as string | undefined;
      if (!stripeSubId) {
        return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
      }

      await stripe.subscriptions.update(stripeSubId, { cancel_at_period_end: true });

      await db.updateDocument(appwriteConfig.databaseId, usersCollection, authUser.$id, {
        subscriptionStatus: 'canceled',
      });

      return NextResponse.json({
        data: { message: 'Subscription will be canceled at period end' },
      });
    }

    if (action === 'portal') {
      const userDoc = await db.getDocument(appwriteConfig.databaseId, usersCollection, authUser.$id);
      const stripeCustomerId = (userDoc as any).stripeCustomerId as string | undefined;
      if (!stripeCustomerId) {
        return NextResponse.json({ error: 'No Stripe customer found' }, { status: 400 });
      }

      const session = await stripe.billingPortal.sessions.create({
        customer: stripeCustomerId,
        return_url: `${baseUrl}/billing`,
      });

      return NextResponse.json({ data: { url: session.url } });
    }

    if (action === 'reactivate') {
      const userDoc = await db.getDocument(appwriteConfig.databaseId, usersCollection, authUser.$id);
      const stripeSubId = (userDoc as any).stripeSubscriptionId as string | undefined;
      if (!stripeSubId) {
        return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
      }

      await stripe.subscriptions.update(stripeSubId, { cancel_at_period_end: false });

      await db.updateDocument(appwriteConfig.databaseId, usersCollection, authUser.$id, {
        subscriptionStatus: 'active',
      });

      return NextResponse.json({ data: { message: 'Subscription reactivated' } });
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
