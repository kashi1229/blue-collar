import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { question } = await request.json();

    if (!question) {
      return NextResponse.json({ error: 'No question provided' }, { status: 400 });
    }

    await new Promise(r => setTimeout(r, 1000));

    return NextResponse.json({
      data: {
        answer: 'According to NEC 210.11(C)(1), at least one 20-ampere branch circuit shall be provided to supply a bathroom receptacle outlet(s). Such circuits shall have no other outlets.',
        codeReference: 'NEC 210.11(C)(1)',
        section: 'Branch Circuits Required',
        confidence: 'high',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Code lookup failed' }, { status: 500 });
  }
}
