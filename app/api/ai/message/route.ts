import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { message, context } = await request.json();

    if (!message) {
      return NextResponse.json({ error: 'No message provided' }, { status: 400 });
    }

    await new Promise(r => setTimeout(r, 800));

    return NextResponse.json({
      data: {
        response: 'Thank you for reaching out! I\'ll get back to you shortly with more details about your project.',
        tone: 'professional',
        suggestedFollowUp: 'Would you like to schedule a time for me to come take a look?',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Message generation failed' }, { status: 500 });
  }
}
