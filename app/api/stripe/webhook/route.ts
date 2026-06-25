/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { getStripe, constructWebhookEvent, isStripeConfigured } from '@/lib/stripe';
import { getAdminDatabases, isServerAppwriteConfigured } from '@/lib/server-appwrite';
import { appwriteConfig } from '@/lib/appwrite-config';
import { PLANS } from '@/lib/plans';
import type Stripe from 'stripe';

export async function POST(request: NextRequest) {
  try {
    if (!isStripeConfigured()) {
      return NextResponse.json({ error: 'Stripe not configured' }, { status: 503 });
    }

    if (!isServerAppwriteConfigured()) {
      return NextResponse.json({ error: 'Server Appwrite not configured' }, { status: 503 });
    }

    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      return NextResponse.json({ error: 'Missing stripe-signature' }, { status: 400 });
    }

    let event: Stripe.Event;
    try {
      event = constructWebhookEvent(body, signature);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const db = getAdminDatabases();
    const usersCollection = appwriteConfig.collections.users;

    const findPlanByPriceId = (priceId: string) =>
      PLANS.find(p => p.stripePriceId === priceId || p.stripePriceIdAnnual === priceId);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.mode === 'subscription' && session.subscription) {
          const userId = session.metadata?.userId;
          const planId = session.metadata?.planId;
          const billingInterval = session.metadata?.billingInterval as 'month' | 'year' | undefined;
          const stripe = getStripe();
          const sub = await stripe.subscriptions.retrieve(session.subscription as string) as any;
          const currentPeriodEnd = sub.current_period_end
            ? new Date(sub.current_period_end * 1000).toISOString()
            : '';

          if (userId) {
            try {
              await db.updateDocument(appwriteConfig.databaseId, usersCollection, userId, {
                plan: planId || 'free',
                stripeSubscriptionId: sub.id,
                stripeCustomerId: session.customer as string,
                subscriptionStatus: sub.status === 'active' ? 'active' : 'trialing',
                currentPeriodEnd,
                billingInterval: billingInterval || 'month',
                stripeDefaultPaymentMethodId: '',
              });
            } catch (err) {
              console.error(`Failed to update user ${userId} after checkout:`, err);
            }
          }
        }

        const invoiceId = session.metadata?.invoiceId;
        if (invoiceId) {
          try {
            const invoicesCollection = appwriteConfig.collections.invoices;
            await db.updateDocument(appwriteConfig.databaseId, invoicesCollection, invoiceId, {
              status: 'paid',
              paidAt: new Date().toISOString(),
              stripePaymentId: (session.payment_intent as string) || session.id,
            });
          } catch (err) {
            console.error(`Failed to update invoice ${invoiceId}:`, err);
          }
        }
        break;
      }

      case 'checkout.session.expired': {
        const session = event.data.object as Stripe.Checkout.Session;
        const invoiceId = session.metadata?.invoiceId;
        if (invoiceId) {
          try {
            const invoicesCollection = appwriteConfig.collections.invoices;
            await db.updateDocument(appwriteConfig.databaseId, invoicesCollection, invoiceId, {
              status: 'draft',
              stripePaymentId: '',
            });
          } catch (err) {
            console.error(`Failed to reset invoice ${invoiceId}:`, err);
          }
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as any;
        const userId = subscription.metadata?.userId;

        if (!userId) {
          break;
        }

        try {
          const statusMap: Record<string, string> = {
            active: 'active',
            canceled: 'canceled',
            past_due: 'past_due',
            trialing: 'trialing',
            unpaid: 'past_due',
            incomplete_expired: 'canceled',
            incomplete: '',
            paused: 'canceled',
          };
          const mappedStatus = statusMap[subscription.status] || '';

          const currentPeriodEnd = subscription.current_period_end
            ? new Date(subscription.current_period_end * 1000).toISOString()
            : '';

          let planIdFromPrice: string | undefined;
          const priceId = subscription.items?.data[0]?.price?.id;
          if (priceId) {
            const planDef = findPlanByPriceId(priceId);
            if (planDef) {
              planIdFromPrice = planDef.id;
            }
          }

          await db.updateDocument(appwriteConfig.databaseId, usersCollection, userId, {
            plan: planIdFromPrice || 'free',
            subscriptionStatus: mappedStatus,
            currentPeriodEnd,
          });
        } catch (err) {
          console.error(`Failed to update subscription for user ${userId}:`, err);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as any;
        const userId = subscription.metadata?.userId;

        if (userId) {
          try {
            await db.updateDocument(appwriteConfig.databaseId, usersCollection, userId, {
              plan: 'free',
              stripeSubscriptionId: '',
              subscriptionStatus: '',
              currentPeriodEnd: '',
              billingInterval: 'month',
              stripeDefaultPaymentMethodId: '',
            });
          } catch (err) {
            console.error(`Failed to process subscription deletion for user ${userId}:`, err);
          }
        }
        break;
      }

      case 'invoice.paid': {
        break;
      }

      case 'invoice.payment_failed': {
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const invoiceId = paymentIntent.metadata?.invoiceId;

        if (invoiceId) {
          try {
            const invoicesCollection = appwriteConfig.collections.invoices;
            await db.updateDocument(appwriteConfig.databaseId, invoicesCollection, invoiceId, {
              status: 'overdue',
            });
          } catch (err) {
            console.error(`Failed to update invoice ${invoiceId}:`, err);
          }
        }
        break;
      }

      case 'payment_method.attached': {
        const paymentMethod = event.data.object as Stripe.PaymentMethod;
        if (paymentMethod.customer && typeof paymentMethod.customer === 'string') {
          try {
            const stripe = getStripe();
            const customer = await stripe.customers.retrieve(paymentMethod.customer);
            if (!customer.deleted && customer.metadata?.userId) {
              await db.updateDocument(appwriteConfig.databaseId, usersCollection, customer.metadata.userId, {
                stripeDefaultPaymentMethodId: paymentMethod.id,
              });
            }
          } catch (err) {
            console.error('Failed to update default payment method:', err);
          }
        }
        break;
      }

      case 'setup_intent.succeeded': {
        const setupIntent = event.data.object as Stripe.SetupIntent;
        if (setupIntent.metadata?.userId && setupIntent.payment_method) {
          const pmId = typeof setupIntent.payment_method === 'string'
            ? setupIntent.payment_method
            : setupIntent.payment_method.id;
          try {
            await db.updateDocument(appwriteConfig.databaseId, usersCollection, setupIntent.metadata.userId, {
              stripeDefaultPaymentMethodId: pmId,
            });
          } catch (err) {
            console.error('Failed to save default payment method from setup intent:', err);
          }
        }
        break;
      }

      default:
        break;
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return NextResponse.json({ received: true });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
