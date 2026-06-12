import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { transcription } = await request.json();

    if (!transcription) {
      return NextResponse.json({ error: 'No transcription provided' }, { status: 400 });
    }

    // In production, call OpenAI GPT with structured prompt
    // const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    // const completion = await openai.chat.completions.create({
    //   model: 'gpt-4',
    //   messages: [
    //     { role: 'system', content: quoteGenerationPrompt },
    //     { role: 'user', content: transcription },
    //   ],
    //   response_format: { type: 'json_object' },
    // });

    await new Promise(r => setTimeout(r, 1500));

    return NextResponse.json({
      data: {
        title: 'Panel Replacement',
        description: 'Complete 200A panel replacement',
        items: [
          { description: 'Remove existing 200A panel', quantity: 1, unitPrice: 450 },
          { description: 'Square D 200A breaker panel', quantity: 1, unitPrice: 850 },
          { description: 'New grounding wire to water heater', quantity: 1, unitPrice: 180 },
          { description: 'Circuit breakers (20-pack)', quantity: 1, unitPrice: 320 },
          { description: 'Wiring, connectors, and materials', quantity: 1, unitPrice: 280 },
          { description: 'Labor (8 hours)', quantity: 8, unitPrice: 95 },
        ],
        notes: 'Includes inspection and testing.',
        estimatedDuration: '8 hours',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Quote generation failed' }, { status: 500 });
  }
}
