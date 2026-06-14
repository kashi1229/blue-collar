import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { getAppwriteDatabases, appwriteConfig } from '@/lib/appwrite';

export async function POST(request: NextRequest) {
  try {
    const { user, error } = await verifyAuth(request);
    if (error || !user) return error!;

    const body = await request.json();
    const { phone, message, clientName, aiGenerated } = body;

    if (!phone || typeof phone !== 'string') {
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json({ error: 'Message content is required' }, { status: 400 });
    }

    if (message.length > 1600) {
      return NextResponse.json({ error: 'Message too long. Maximum 1600 characters.' }, { status: 400 });
    }

    const databases = getAppwriteDatabases();

    const doc = await databases.createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.collections.messages,
      'unique()',
      {
        userId: user.$id,
        clientPhone: phone.trim(),
        clientName: typeof clientName === 'string' ? clientName.trim() : '',
        direction: 'outbound',
        content: message.trim(),
        aiGenerated: aiGenerated === true,
      }
    );

    return NextResponse.json({
      data: {
        $id: doc.$id,
        success: true,
        provider: 'mock',
        note: 'MVP mock SMS — message saved to conversation history. Real SMS integration (Twilio) coming in production.',
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'SMS send failed';
    console.error('SMS send error:', err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
