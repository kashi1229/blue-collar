import { NextRequest, NextResponse } from 'next/server';
import { getStripe, constructWebhookEvent, isStripeConfigured } from '@/lib/stripe';
import { updateUser, updateInvoice } from '@/lib/database';
import { PLANS, type PlanId } from '@/lib/plans';
import type Stripe from 'stripe';

export async function POST(request: NextRequest) {
  try {
    // 1. Check Stripe config
    if (!isStripeConfigured()) {
      return NextResponse.json(
        { error: 'Stripe is not configured' },
        { status: 503 }
      );
    }

    // 2. Get raw body and signature
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing stripe-signature header' },
        { status: 400 }
      );
    }

    // 3. Verify webhook signature and construct event
    let event: Stripe.Event;
    try {
      event = constructWebhookEvent(body, signature);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    // 4. Handle the event
    switch (event.type) {
      // ─── Invoice Payment Events (one-time + subscription) ───
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;

        // Handle subscription checkout completion
        if (session.mode === 'subscription' && session.subscription) {
          const userId = session.metadata?.userId;
          const planId = session.metadata?.planId as PlanId | undefined;

            if (userId && planId) {
              try {
                const stripe = getStripe();
                const subscription = await stripe.subscriptions.retrieve(
                  session.subscription as string
                ) as unknown as Stripe.Subscription;

                await updateUser(userId, {
                  plan: planId,
                  stripeSubscriptionId: subscription.id,
                  stripeCustomerId: session.customer as string,
                  subscriptionStatus: 'active',
                });
            } catch (err) {
              console.error(`Failed to process subscription checkout for user ${userId}:`, err);
            }
          }
          break;
        }

        // Handle invoice payment checkout completion (existing flow)
        const invoiceId = session.metadata?.invoiceId;
        if (invoiceId) {
          try {
            await updateInvoice(invoiceId, {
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
            await updateInvoice(invoiceId, {
              status: 'draft',
              stripePaymentId: '',
            });
          } catch (err) {
            console.error(`Failed to reset invoice ${invoiceId}:`, err);
          }
        }
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const invoiceId = paymentIntent.metadata?.invoiceId;

        if (invoiceId) {
          try {
            await updateInvoice(invoiceId, {
              status: 'overdue',
            });
          } catch (err) {
            console.error(`Failed to update invoice ${invoiceId}:`, err);
          }
        }
        break;
      }

      // ─── Subscription Lifecycle Events ─────────────────────
      case 'customer.subscription.created': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;
        const planId = subscription.metadata?.planId as PlanId | undefined;

        if (userId && planId) {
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
            const mappedStatus = (statusMap[subscription.status] || '') as '' | 'active' | 'canceled' | 'past_due' | 'trialing';

            await updateUser(userId, {
              plan: planId,
              stripeSubscriptionId: subscription.id,
              subscriptionStatus: mappedStatus,
            });
          } catch (err) {
            console.error(`Failed to process subscription creation for user ${userId}:`, err);
          }
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          try {
            const statusMap: Record<string, '' | 'active' | 'canceled' | 'past_due' | 'trialing'> = {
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

            await updateUser(userId, {
              subscriptionStatus: mappedStatus,
            });

            // If plan changed via upgrade/downgrade, update the plan
            const newPlanId = subscription.items.data[0]?.price?.id;
            if (newPlanId) {
              // Find plan by Stripe price ID
              const planDef = PLANS.find(p => p.stripePriceId === newPlanId);
              if (planDef) {
                await updateUser(userId, { plan: planDef.id });
              }
            }
          } catch (err) {
            console.error(`Failed to process subscription update for user ${userId}:`, err);
          }
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          try {
            await updateUser(userId, {
              plan: 'free',
              stripeSubscriptionId: '',
              subscriptionStatus: '',
              currentPeriodEnd: '',
            });
          } catch (err) {
            console.error(`Failed to process subscription cancellation for user ${userId}:`, err);
          }
        }
        break;
      }

      case 'invoice.paid': {
        // Subscription invoice paid — the subscription.created/updated events handle status
        break;
      }

      case 'invoice.payment_failed': {
        // Subscription payment failed — the subscription.updated event handles status
        break;
      }

      default:
        // Unhandled event type — acknowledge silently
        break;
    }

    // 5. Always return 200 to acknowledge receipt
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return NextResponse.json({ received: true });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
