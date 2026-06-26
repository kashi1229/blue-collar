/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { lookupCode, isOpenCodeConfigured } from '@/lib/ai';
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
      console.warn('[Code Lookup API] Server Appwrite not configured — usage enforcement disabled');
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
          user.$id, 'codeLookups',
          planId as any,
          userDoc?.currentPeriodEnd as string | undefined | null,
          userDoc?.billingInterval as string | undefined | null
        );
        if (!usage.allowed) {
          return NextResponse.json(
            { error: `Monthly code lookup limit reached (${usage.used}/${usage.limit})`, data: { usage } },
            { status: 429 }
          );
        }
      } catch (err) {
        console.warn('[Code Lookup API] Failed to fetch user plan/trade, using defaults:', err);
      }
    }

    // 4. Parse and validate request body
    const body = await request.json();
    const { question } = body;

    if (!question || typeof question !== 'string') {
      return NextResponse.json(
        { error: 'No question provided' },
        { status: 400 }
      );
    }

    if (question.trim().length < 5) {
      return NextResponse.json(
        { error: 'Question is too short. Please provide more detail.' },
        { status: 400 }
      );
    }

    if (question.length > 1000) {
      return NextResponse.json(
        { error: 'Question is too long. Maximum 1000 characters.' },
        { status: 400 }
      );
    }

    // 4. Look up code with AI
    const result = await lookupCode(question.trim(), trade);

    // 5. Validate AI response structure
    if (!result.answer || !result.codeReference) {
      console.error('Invalid AI code lookup response:', result);
      return NextResponse.json(
        { error: 'AI returned an invalid response. Please try again.' },
        { status: 500 }
      );
    }

    // 6. Normalize fields — AI sometimes returns "N/A" or "N/A" variants
    const normalizeRef = (val: string): string => {
      const trimmed = val.trim();
      if (/^n\/?a$/i.test(trimmed) || trimmed === '-' || trimmed === 'N/A') return '';
      return trimmed;
    };

    const codeRef = normalizeRef(String(result.codeReference));
    const section = normalizeRef(String(result.section || ''));

    // 7. Validate confidence
    const validConfidence = ['high', 'medium', 'low'].includes(result.confidence)
      ? result.confidence
      : 'medium';

    return NextResponse.json({
      data: {
        answer: String(result.answer).slice(0, 3000),
        codeReference: codeRef.slice(0, 100),
        section: section.slice(0, 200),
        confidence: validConfidence,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Code lookup failed';

    if (message.includes('Unauthorized')) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.error('Code lookup error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
