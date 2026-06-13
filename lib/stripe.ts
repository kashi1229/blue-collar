import Stripe from 'stripe';

// ─── Client ──────────────────────────────────────────────

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeInstance) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY is not set. Add it to .env.local.');
    }
    stripeInstance = new Stripe(secretKey, {
      apiVersion: '2026-05-27.dahlia',
      typescript: true,
    });
  }
  return stripeInstance;
}

// ─── Checkout Session ────────────────────────────────────

export interface CreateCheckoutParams {
  readonly invoiceId: string;
  readonly amount: number;
  readonly currency?: string;
  readonly description: string;
  readonly customerEmail?: string;
  readonly successUrl: string;
  readonly cancelUrl: string;
  readonly metadata?: Record<string, string>;
}

export async function createCheckoutSession(params: CreateCheckoutParams) {
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: params.currency || 'usd',
          product_data: {
            name: params.description,
            metadata: {
              invoiceId: params.invoiceId,
            },
          },
          unit_amount: Math.round(params.amount * 100), // Convert dollars to cents
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    customer_email: params.customerEmail,
    metadata: {
      invoiceId: params.invoiceId,
      ...params.metadata,
    },
  });

  return {
    sessionId: session.id,
    url: session.url,
  };
}

// ─── Webhook Verification ────────────────────────────────

export function constructWebhookEvent(
  body: string | Buffer,
  signature: string
): Stripe.Event {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not set. Add it to .env.local.');
  }

  return stripe.webhooks.constructEvent(body, signature, webhookSecret);
}

// ─── Payment Intent (for advanced use) ───────────────────

export async function createPaymentIntent(
  amount: number,
  currency: string = 'usd',
  metadata?: Record<string, string>
) {
  const stripe = getStripe();

  return stripe.paymentIntents.create({
    amount: Math.round(amount * 100),
    currency,
    metadata,
    automatic_payment_methods: { enabled: true },
  });
}

// ─── Customer Management ─────────────────────────────────

export async function findOrCreateCustomer(
  email: string,
  name?: string
): Promise<Stripe.Customer> {
  const stripe = getStripe();

  const existing = await stripe.customers.list({ email, limit: 1 });
  if (existing.data.length > 0) {
    return existing.data[0];
  }

  return stripe.customers.create({ email, name });
}

// ─── Env Check ───────────────────────────────────────────

export function isStripeConfigured(): boolean {
  return (
    !!process.env.STRIPE_SECRET_KEY &&
    process.env.STRIPE_SECRET_KEY !== 'your-stripe-secret-key'
  );
}
