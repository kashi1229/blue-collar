import { NextRequest, NextResponse } from 'next/server';
import { constructWebhookEvent, isStripeConfigured } from '@/lib/stripe';
import { updateInvoice } from '@/lib/database';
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
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const invoiceId = session.metadata?.invoiceId;

        if (invoiceId) {
          try {
            await updateInvoice(invoiceId, {
              status: 'paid',
              paidAt: new Date().toISOString(),
              stripePaymentId: session.payment_intent as string || session.id,
            });
            console.log(`Invoice ${invoiceId} marked as paid via webhook`);
          } catch (err) {
            console.error(`Failed to update invoice ${invoiceId}:`, err);
            // Return 200 to prevent Stripe retries for database errors
            // We'll handle reconciliation manually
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
            console.log(`Invoice ${invoiceId} reset to draft (checkout expired)`);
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
            console.log(`Invoice ${invoiceId} marked as overdue (payment failed)`);
          } catch (err) {
            console.error(`Failed to update invoice ${invoiceId}:`, err);
          }
        }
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
    // Return 200 to prevent Stripe retries for unexpected errors
    // Log for manual investigation
    return NextResponse.json({ received: true });
  }
}

// Stripe webhooks must use POST
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
