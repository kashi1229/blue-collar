import OpenAI from 'openai';

// ─── Client ──────────────────────────────────────────────

let openaiInstance: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (!openaiInstance) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not set. Add it to .env.local.');
    }
    openaiInstance = new OpenAI({ apiKey });
  }
  return openaiInstance;
}

// ─── Prompt Templates ────────────────────────────────────

const QUOTE_SYSTEM_PROMPT = `You are an expert electrician's assistant that generates professional job quotes from voice transcriptions.

Given a transcription of a voice description of an electrical job, generate a structured quote with line items.

Rules:
- Each line item must have: description, quantity, unitPrice (in USD)
- Use realistic 2024 electrical trade pricing for the US market
- Include materials, labor, and any permits/inspection fees
- Labor rate should be $75-$150/hour depending on complexity
- Round all prices to 2 decimal places
- Provide a brief title and description for the job
- Include helpful notes about what the quote covers

You MUST respond with valid JSON in this exact format (no markdown, no code fences):
{
  "title": "Job title",
  "description": "Brief job description",
  "items": [
    {
      "description": "Line item description",
      "quantity": 1,
      "unitPrice": 0.00
    }
  ],
  "notes": "Additional notes about the quote",
  "estimatedDuration": "X hours"
}`;

const CODE_LOOKUP_SYSTEM_PROMPT = `You are an expert on the National Electrical Code (NEC) and building codes for electricians in the United States.

Given a question about electrical codes, provide:
- A clear, accurate answer referencing the specific NEC section
- The exact code reference (e.g., "NEC 210.11(C)(1)")
- The section name
- A confidence level based on how certain you are about the answer

Rules:
- Only reference the NEC (NFPA 70) — do not cite local amendments unless asked
- Be specific with section numbers
- If the question is ambiguous, provide the most common interpretation
- If you're not certain, lower the confidence level
- Keep answers concise but complete

You MUST respond with valid JSON in this exact format (no markdown, no code fences):
{
  "answer": "Detailed answer with code references",
  "codeReference": "NEC X.X.X(X)",
  "section": "Section name",
  "confidence": "high|medium|low"
}`;

const PARTS_SYSTEM_PROMPT = `You are an expert electrician's parts assistant that identifies electrical components and finds suppliers.

Given a description of a needed part, provide:
- The likely part name and part number
- Compatible alternatives
- Supplier information (Home Depot, Lowes, supply houses)
- Approximate pricing (2024 US market)
- Availability status

Rules:
- Use real, commonly-available electrical parts
- Provide accurate part numbers when possible
- Price ranges are acceptable if exact pricing is uncertain
- Include both brand-name and generic alternatives when relevant

You MUST respond with valid JSON in this exact format (no markdown, no code fences):
{
  "parts": [
    {
      "name": "Full part name",
      "partNumber": "PART-NUM",
      "description": "Brief description",
      "supplier": "Supplier name",
      "price": 0.00,
      "availability": "in_stock|limited|out_of_stock|unknown"
    }
  ]
}`;

const MESSAGE_SYSTEM_PROMPT = `You are an AI assistant for an electrician's business. You help draft professional, friendly responses to client text messages.

Given a client's message and context about the job, generate a professional response.

Rules:
- Be professional but warm — this is a tradesperson talking to their client
- Keep messages concise (1-3 sentences typically)
- If the client is asking about scheduling, be flexible and accommodating
- If the client is asking about pricing, be confident but not pushy
- If the client is frustrated, acknowledge their concern and offer solutions
- Never make promises about timelines or costs that haven't been confirmed
- Suggest a logical follow-up question when appropriate

Context about the electrician's business:
- Trade: Electrician
- Business type: Residential and commercial electrical services

You MUST respond with valid JSON in this exact format (no markdown, no code fences):
{
  "response": "The professional response message",
  "tone": "professional|friendly|formal",
  "suggestedFollowUp": "Optional follow-up suggestion or null"
}`;

// ─── API Functions ───────────────────────────────────────

export async function generateQuote(transcription: string) {
  const openai = getOpenAI();

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: QUOTE_SYSTEM_PROMPT },
      { role: 'user', content: transcription },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
    max_tokens: 2000,
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error('No response from AI');

  return JSON.parse(content) as {
    title: string;
    description: string;
    items: Array<{ description: string; quantity: number; unitPrice: number }>;
    notes: string;
    estimatedDuration: string;
  };
}

export async function lookupCode(question: string) {
  const openai = getOpenAI();

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: CODE_LOOKUP_SYSTEM_PROMPT },
      { role: 'user', content: question },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1,
    max_tokens: 1500,
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error('No response from AI');

  return JSON.parse(content) as {
    answer: string;
    codeReference: string;
    section: string;
    confidence: 'high' | 'medium' | 'low';
  };
}

export async function lookupParts(description: string) {
  const openai = getOpenAI();

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: PARTS_SYSTEM_PROMPT },
      { role: 'user', content: description },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.2,
    max_tokens: 2000,
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error('No response from AI');

  return JSON.parse(content) as {
    parts: Array<{
      name: string;
      partNumber: string;
      description: string;
      supplier: string;
      price: number;
      availability: 'in_stock' | 'limited' | 'out_of_stock' | 'unknown';
    }>;
  };
}

export async function generateMessageResponse(
  message: string,
  context?: { clientName?: string; jobTitle?: string; recentMessages?: string[] }
) {
  const openai = getOpenAI();

  let userPrompt = `Client message: "${message}"`;
  if (context) {
    const parts: string[] = [];
    if (context.clientName) parts.push(`Client name: ${context.clientName}`);
    if (context.jobTitle) parts.push(`Job: ${context.jobTitle}`);
    if (context.recentMessages?.length) {
      parts.push(`Recent conversation:\n${context.recentMessages.join('\n')}`);
    }
    if (parts.length) userPrompt += `\n\nContext:\n${parts.join('\n')}`;
  }

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: MESSAGE_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.4,
    max_tokens: 500,
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error('No response from AI');

  return JSON.parse(content) as {
    response: string;
    tone: 'professional' | 'friendly' | 'formal';
    suggestedFollowUp: string | null;
  };
}

export async function transcribeAudio(audioFile: File): Promise<{ text: string; duration: number }> {
  const openai = getOpenAI();

  const startTime = Date.now();
  const transcription = await openai.audio.transcriptions.create({
    file: audioFile,
    model: 'whisper-1',
    language: 'en',
    response_format: 'verbose_json',
  });

  const duration = Math.round((Date.now() - startTime) / 1000);

  return {
    text: transcription.text,
    duration: duration,
  };
}

// ─── Env Check ───────────────────────────────────────────

export function isOpenAIConfigured(): boolean {
  return !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your-openai-api-key';
}
