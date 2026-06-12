import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audio = formData.get('audio') as File | null;

    if (!audio) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    // In production, forward to OpenAI Whisper API:
    // const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    // const transcription = await openai.audio.transcriptions.create({
    //   file: audio,
    //   model: 'whisper-1',
    // });

    // Mock transcription for demo
    await new Promise(r => setTimeout(r, 1000));

    return NextResponse.json({
      data: {
        text: 'Replace 200 amp panel in residential home. Remove existing panel, install new Square D 200 amp breaker panel. Run new grounding wire to water heater. Install 20 new circuit breakers. Complete inspection and testing. Estimated time: 8 hours.',
        duration: 45,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Transcription failed' }, { status: 500 });
  }
}
