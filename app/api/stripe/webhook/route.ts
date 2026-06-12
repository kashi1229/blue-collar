import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const sig = request.headers.get('stripe-signature');

    // In production, verify webhook signature:
    // const event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!);
    // if (event.type === 'checkout.session.completed') {
    //   Update invoice status to 'paid' in Appwrite
    // }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Webhook handling failed' }, { status: 500 });
  }
}
