import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { transcribeAudio, isWhisperConfigured } from '@/lib/ai';

export async function POST(request: NextRequest) {
  try {
    // 1. Verify authentication
    const { user, error } = await verifyAuth(request);
    if (error || !user) return error!;

    // 2. Check if voice transcription is available (requires OpenAI API key)
    if (!isWhisperConfigured()) {
      return NextResponse.json(
        {
          error: 'Voice transcription is not configured.',
          details: 'Add OPENAI_API_KEY to .env.local to enable Whisper fallback, or use a browser with Web Speech API support (Chrome, Edge, Safari).',
          configured: false,
        },
        { status: 503 }
      );
    }

    // 3. Parse form data
    const formData = await request.formData();
    const audio = formData.get('audio') as File | null;

    if (!audio) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    // 4. Validate file type
    const allowedTypes = ['audio/webm', 'audio/wav', 'audio/mp3', 'audio/mpeg', 'audio/ogg', 'audio/mp4', 'audio/x-m4a'];
    if (!allowedTypes.includes(audio.type) && !audio.name.match(/\.(webm|wav|mp3|mpeg|ogg|m4a)$/i)) {
      return NextResponse.json(
        { error: 'Invalid audio format. Supported: WebM, WAV, MP3, OGG, M4A' },
        { status: 400 }
      );
    }

    // 5. Validate file size (25MB limit for Whisper)
    if (audio.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Audio file too large. Maximum size is 25MB.' },
        { status: 400 }
      );
    }

    // 6. Transcribe with OpenAI Whisper
    const result = await transcribeAudio(audio);

    return NextResponse.json({ data: result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Transcription failed';

    if (message.includes('Unauthorized')) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    console.error('Transcription error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// 7. Reject non-POST methods
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
