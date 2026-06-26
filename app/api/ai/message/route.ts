/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { generateMessageResponse, isOpenCodeConfigured } from '@/lib/ai';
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
      console.warn('[Message API] Server Appwrite not configured — usage enforcement disabled');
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
          user.$id, 'messages',
          planId as any,
          userDoc?.currentPeriodEnd as string | undefined | null,
          userDoc?.billingInterval as string | undefined | null
        );
        if (!usage.allowed) {
          return NextResponse.json(
            { error: `Monthly message limit reached (${usage.used}/${usage.limit})`, data: { usage } },
            { status: 429 }
          );
        }
      } catch (err) {
        console.warn('[Message API] Failed to fetch user plan/trade, using defaults:', err);
      }
    }

    // 4. Parse and validate request body
    const body = await request.json();
    const { message, context } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'No message provided' },
        { status: 400 }
      );
    }

    if (message.trim().length < 2) {
      return NextResponse.json(
        { error: 'Message is too short.' },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { error: 'Message is too long. Maximum 2000 characters.' },
        { status: 400 }
      );
    }

    // 4. Build context object
    const aiContext = context && typeof context === 'object'
      ? {
          clientName: typeof context.clientName === 'string' ? context.clientName.slice(0, 100) : undefined,
          jobTitle: typeof context.jobTitle === 'string' ? context.jobTitle.slice(0, 200) : undefined,
          recentMessages: Array.isArray(context.recentMessages)
            ? context.recentMessages.slice(-10).map((m: string) => String(m).slice(0, 500))
            : undefined,
        }
      : undefined;

    // 5. Generate response with AI
    const result = await generateMessageResponse(message.trim(), aiContext, trade);

    // 6. Validate AI response
    if (!result.response) {
      console.error('Invalid AI message response:', result);
      return NextResponse.json(
        { error: 'AI returned an invalid response. Please try again.' },
        { status: 500 }
      );
    }

    // 7. Validate tone
    const validTones = ['professional', 'friendly', 'formal'];
    const tone = validTones.includes(result.tone) ? result.tone : 'professional';

    return NextResponse.json({
      data: {
        response: String(result.response).slice(0, 1000),
        tone,
        suggestedFollowUp: result.suggestedFollowUp
          ? String(result.suggestedFollowUp).slice(0, 500)
          : null,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Message generation failed';

    if (message.includes('Unauthorized')) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.error('Message generation error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
