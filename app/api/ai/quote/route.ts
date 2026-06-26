/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { generateQuote, isOpenCodeConfigured } from '@/lib/ai';
import { getAdminDatabases, isServerAppwriteConfigured } from '@/lib/server-appwrite';
import { appwriteConfig } from '@/lib/appwrite-config';
import { getUsage } from '@/lib/usage-enforcement';

export async function POST(request: NextRequest) {
  try {
    // 1. Verify authentication
    const { user, error } = await verifyAuth(request);
    if (error || !user) return error!;

    // 2. Check configs
    if (!isOpenCodeConfigured()) {
      return NextResponse.json(
        { error: 'AI features are not configured. Add OPENCODE_API_KEY to .env.local.' },
        { status: 503 }
      );
    }

    if (!isServerAppwriteConfigured()) {
      console.warn('[Quote API] Server Appwrite not configured — usage enforcement disabled');
    }

    // 3. Fetch user plan info for usage enforcement (graceful fallback if admin SDK unavailable)
    let planId = 'free';
    let trade = 'electrician';
    if (isServerAppwriteConfigured()) {
      try {
        const db = getAdminDatabases();
        const userDoc = await db.getDocument(
          appwriteConfig.databaseId,
          appwriteConfig.collections.users,
          user.$id
        ) as any;
        planId = (userDoc?.plan as string) || 'free';
        trade = (userDoc?.trade as string) || 'electrician';
        const usage = await getUsage(
          user.$id, 'quotes',
          planId as any,
          userDoc?.currentPeriodEnd as string | undefined | null,
          userDoc?.billingInterval as string | undefined | null
        );
        if (!usage.allowed) {
          return NextResponse.json(
            { error: `Monthly quote limit reached (${usage.used}/${usage.limit})`, data: { usage } },
            { status: 429 }
          );
        }
      } catch (err) {
        console.warn('[Quote API] Failed to fetch user plan/trade, using defaults:', err);
      }
    }

    // 4. Parse and validate request body
    const body = await request.json();
    const { transcription } = body;

    if (!transcription || typeof transcription !== 'string') {
      return NextResponse.json(
        { error: 'No transcription provided' },
        { status: 400 }
      );
    }

    if (transcription.trim().length < 10) {
      return NextResponse.json(
        { error: 'Transcription is too short. Please provide more detail about the job.' },
        { status: 400 }
      );
    }

    if (transcription.length > 5000) {
      return NextResponse.json(
        { error: 'Transcription is too long. Maximum 5000 characters.' },
        { status: 400 }
      );
    }

    // 5. Generate quote with AI
    console.log('[Quote API] Transcription received:', transcription.slice(0, 200));
    const result = await generateQuote(transcription.trim(), trade);
    console.log('[Quote API] AI response:', JSON.stringify(result, null, 2).slice(0, 500));

    // 6. Validate AI response structure
    if (!result.title || !Array.isArray(result.items)) {
      console.error('Invalid AI quote response structure:', result);
      return NextResponse.json(
        { error: 'AI returned an invalid response. Please try again.' },
        { status: 500 }
      );
    }

    // 7. Handle empty items — AI couldn't determine scope
    if (result.items.length === 0) {
      return NextResponse.json(
        {
          error: 'Could not generate a quote from that description.',
          details: 'The transcription was too vague. Please describe the job in more detail — include what work needs to be done, materials needed, and approximate scope.',
          empty: true,
        },
        { status: 422 }
      );
    }

    // 8. Sanitize and validate line items
    const sanitizedItems = result.items.map((item) => ({
      description: String(item.description || '').slice(0, 500),
      quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
      unitPrice: Math.max(0, Math.round(Number(item.unitPrice) * 100) / 100),
    }));

    return NextResponse.json({
      data: {
        title: String(result.title).slice(0, 200),
        description: String(result.description || '').slice(0, 1000),
        items: sanitizedItems,
        notes: String(result.notes || '').slice(0, 1000),
        estimatedDuration: String(result.estimatedDuration || '').slice(0, 100),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Quote generation failed';

    if (message.includes('Unauthorized')) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.error('Quote generation error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
