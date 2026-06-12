import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { invoiceId } = await request.json();

    if (!invoiceId) {
      return NextResponse.json({ error: 'No invoice ID provided' }, { status: 400 });
    }

    // In production, create Stripe Checkout Session:
    // const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    // const session = await stripe.checkout.sessions.create({
    //   payment_method_types: ['card'],
    //   line_items: [...],
    //   mode: 'payment',
    //   success_url: `${origin}/invoices/success?session_id={CHECKOUT_SESSION_ID}`,
    //   cancel_url: `${origin}/invoices`,
    // });

    await new Promise(r => setTimeout(r, 500));

    return NextResponse.json({
      data: {
        sessionId: 'cs_mock_' + Math.random().toString(36).substr(2, 9),
        url: 'https://checkout.stripe.com/pay/mock_session',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Checkout creation failed' }, { status: 500 });
  }
}
