/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { lookupParts, isOpenCodeConfigured } from '@/lib/ai';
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
      console.warn('[Parts API] Server Appwrite not configured — usage enforcement disabled');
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
          user.$id, 'parts',
          planId as any,
          userDoc?.currentPeriodEnd as string | undefined | null,
          userDoc?.billingInterval as string | undefined | null
        );
        if (!usage.allowed) {
          return NextResponse.json(
            { error: `Monthly part search limit reached (${usage.used}/${usage.limit})`, data: { usage } },
            { status: 429 }
          );
        }
      } catch (err) {
        console.warn('[Parts API] Failed to fetch user plan/trade, using defaults:', err);
      }
    }

    // 4. Parse and validate request body
    const body = await request.json();
    const { description } = body;

    if (!description || typeof description !== 'string') {
      return NextResponse.json(
        { error: 'No description provided' },
        { status: 400 }
      );
    }

    if (description.trim().length < 3) {
      return NextResponse.json(
        { error: 'Description is too short. Please provide more detail.' },
        { status: 400 }
      );
    }

    if (description.length > 1000) {
      return NextResponse.json(
        { error: 'Description is too long. Maximum 1000 characters.' },
        { status: 400 }
      );
    }

    // 4. Look up parts with AI
    const result = await lookupParts(description.trim(), trade);

    // 5. Validate AI response structure
    if (!result.parts || !Array.isArray(result.parts) || result.parts.length === 0) {
      console.error('Invalid AI parts response:', result);
      return NextResponse.json(
        { error: 'AI returned no matching parts. Try a different description.' },
        { status: 404 }
      );
    }

    // 6. Sanitize and validate parts
    const validAvailability = ['in_stock', 'limited', 'out_of_stock', 'unknown'];
    const sanitizedParts = result.parts.map((part) => ({
      name: String(part.name || '').slice(0, 300),
      partNumber: String(part.partNumber || '').slice(0, 100),
      description: String(part.description || '').slice(0, 500),
      supplier: String(part.supplier || '').slice(0, 100),
      price: Math.max(0, Math.round(Number(part.price) * 100) / 100),
      availability: validAvailability.includes(part.availability)
        ? part.availability
        : 'unknown' as const,
    }));

    return NextResponse.json({ data: sanitizedParts });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Parts lookup failed';

    if (message.includes('Unauthorized')) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.error('Parts lookup error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
