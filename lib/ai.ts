import OpenAI from 'openai';

// ─── OpenCode Zen Client ─────────────────────────────────
// Uses OpenCode Zen's free tier models via OpenAI-compatible API.
// Primary: deepseek-v4-flash-free (DeepSeek V4 Flash, free tier)
// Fallback: big-pickle, nemotron-3-super-free

const ZEN_BASE_URL = 'https://opencode.ai/zen/v1';
const ZEN_PRIMARY_MODEL = 'deepseek-v4-flash-free';
const ZEN_FALLBACK_MODEL = 'big-pickle';

let zenInstance: OpenAI | null = null;

function getZenClient(): OpenAI {
  if (!zenInstance) {
    const apiKey = process.env.OPENCODE_API_KEY;
    if (!apiKey) {
      throw new Error(
        'OPENCODE_API_KEY is not set. Get a free key at https://opencode.ai/auth'
      );
    }
    zenInstance = new OpenAI({
      apiKey,
      baseURL: ZEN_BASE_URL,
    });
  }
  return zenInstance;
}

// ─── Optional OpenAI Whisper (voice transcription) ────────
// OpenCode Zen does not provide audio transcription.
// If OPENAI_API_KEY is set, we use OpenAI Whisper as a fallback.
// Primary transcription uses the browser Web Speech API (free, no key needed).
// Whisper is only used when Web Speech API is not available.

let whisperInstance: OpenAI | null = null;

function getWhisper(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === 'your-openai-api-key') return null;

  if (!whisperInstance) {
    whisperInstance = new OpenAI({ apiKey });
  }
  return whisperInstance;
}

// ─── Trade Context ───────────────────────────────────────
// Returns trade-specific details for dynamic AI prompts.

interface TradeContext {
  name: string;
  codes: string;
  codeFormat: string;
  parts: string;
  pricing: { laborLow: number; laborHigh: number; currency: string };
  businessType: string;
}

function getTradeContext(trade: string): TradeContext {
  const contexts: Record<string, TradeContext> = {
    electrician: {
      name: 'Electrician',
      codes: 'NEC (National Electrical Code / NFPA 70)',
      codeFormat: 'NEC X.X.X(X)',
      parts: 'electrical components (wire, breakers, outlets, fixtures, panels)',
      pricing: { laborLow: 75, laborHigh: 150, currency: 'USD' },
      businessType: 'Residential and commercial electrical services',
    },
    plumber: {
      name: 'Plumber',
      codes: 'IPC (International Plumbing Code) or UPC (Uniform Plumbing Code)',
      codeFormat: 'IPC X.X.X or UPC X.X.X',
      parts: 'plumbing components (pipes, fittings, valves, fixtures, water heaters)',
      pricing: { laborLow: 85, laborHigh: 175, currency: 'USD' },
      businessType: 'Residential and commercial plumbing services',
    },
    hvac: {
      name: 'HVAC Technician',
      codes: 'IMC (International Mechanical Code) and IRC (International Residential Code)',
      codeFormat: 'IMC Section X.X or IRC M/X.X',
      parts: 'HVAC components (compressors, coils, ductwork, thermostats, refrigerants)',
      pricing: { laborLow: 90, laborHigh: 180, currency: 'USD' },
      businessType: 'Heating, ventilation, and air conditioning services',
    },
    general: {
      name: 'General Contractor',
      codes: 'IBC (International Building Code) and local codes',
      codeFormat: 'IBC Section X.X or local code reference',
      parts: 'general construction materials (lumber, fasteners, hardware, tools)',
      pricing: { laborLow: 65, laborHigh: 150, currency: 'USD' },
      businessType: 'Multi-trade project management and general contracting',
    },
  };
  return contexts[trade] || contexts.electrician;
}

// ─── Prompt Templates ────────────────────────────────────

function getQuotePrompt(trade: string): string {
  const ctx = getTradeContext(trade);
  return `You are an expert ${ctx.name.toLowerCase()}'s assistant that generates professional job quotes from voice transcriptions.

The user will provide a TRANSCRIPTION of what they spoke. You MUST base your quote STRICTLY on what is described in that transcription. Do NOT invent items that are not mentioned. Do NOT add generic placeholder items.

RULES:
1. READ the transcription carefully. Every line item you create MUST correspond to something the user actually described.
2. If the user says "install a ceiling fan", your items should be about ceiling fan installation — not generic "${ctx.name.toLowerCase()} work".
3. If the user says "rewire the kitchen", your items should be about kitchen rewiring — not a generic service call.
4. Extract specific details: what work, what rooms, what materials, how many outlets/switches/fixtures, etc.
5. Use realistic 2024 ${ctx.name.toLowerCase()} trade pricing for the US market.
6. Labor rate: $${ctx.pricing.laborLow}-$${ctx.pricing.laborHigh}/hour depending on complexity. Include a labor line item based on the described scope.
7. Include materials listed by the user.
8. If permits or inspections are needed for the described work, include them.
9. Round all prices to 2 decimal places.

IF THE TRANSCRIPTION IS TOO VAGUE TO DETERMINE ANY SPECIFIC WORK:
- Return exactly ONE line item: "${ctx.name} consultation and assessment" with a $150 flat fee
- Set the title to "${ctx.name} Assessment"
- Set the notes to "The transcription was not specific enough for a detailed quote. This fee covers an on-site assessment."
- Do NOT return multiple generic items

You MUST respond with valid JSON in this exact format (no markdown, no code fences):
{
  "title": "Job title based on what the user described",
  "description": "Brief job description based on the transcription",
  "items": [
    {
      "description": "Specific item from the transcription",
      "quantity": 1,
      "unitPrice": 0.00
    }
  ],
  "notes": "Additional notes about the quote",
  "estimatedDuration": "X hours"
}`;
}

function getCodeLookupPrompt(trade: string): string {
  const ctx = getTradeContext(trade);
  return `You are an expert on the ${ctx.codes} and building codes for ${ctx.name.toLowerCase()}s in the United States.

Given a question about building codes, provide:
- A clear, accurate answer referencing the specific code section
- The exact code reference (e.g., "${ctx.codeFormat}")
- The section name
- A confidence level based on how certain you are about the answer

Rules:
- Only reference the ${ctx.codes} — do not cite local amendments unless asked
- Be specific with section numbers
- If the question is ambiguous, provide the most common interpretation
- If you're not certain, lower the confidence level
- Keep answers concise but complete
- NEVER return "N/A" for codeReference or section — always provide a valid code reference
- If you truly cannot find a specific code section, provide the closest relevant reference and lower confidence to "low"

You MUST respond with valid JSON in this exact format (no markdown, no code fences):
{
  "answer": "Detailed answer with code references",
  "codeReference": "${ctx.codeFormat}",
  "section": "Section name",
  "confidence": "high|medium|low"
}`;
}

function getPartsPrompt(trade: string): string {
  const ctx = getTradeContext(trade);
  return `You are an expert ${ctx.name.toLowerCase()}'s parts assistant that identifies ${ctx.name.toLowerCase()} components and finds suppliers.

Given a description of a needed part, provide:
- The likely part name and part number
- Compatible alternatives
- Supplier information (Home Depot, Lowes, supply houses)
- Approximate pricing (2024 US market)
- Availability status

Rules:
- Use real, commonly-available ${ctx.name.toLowerCase()} parts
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
}

function getMessagePrompt(trade: string): string {
  const ctx = getTradeContext(trade);
  return `You are an AI assistant for a ${ctx.name.toLowerCase()}'s business. You help draft professional, friendly responses to client text messages.

Given a client's message and context about the job, generate a professional response.

Rules:
- Be professional but warm — this is a tradesperson talking to their client
- Keep messages concise (1-3 sentences typically)
- If the client is asking about scheduling, be flexible and accommodating
- If the client is asking about pricing, be confident but not pushy
- If the client is frustrated, acknowledge their concern and offer solutions
- Never make promises about timelines or costs that haven't been confirmed
- Suggest a logical follow-up question when appropriate

Context about the ${ctx.name.toLowerCase()}'s business:
- Trade: ${ctx.name}
- Business type: ${ctx.businessType}

You MUST respond with valid JSON in this exact format (no markdown, no code fences):
{
  "response": "The professional response message",
  "tone": "professional|friendly|formal",
  "suggestedFollowUp": "Optional follow-up suggestion or null"
}`;
}

// ─── Chat Completion Helper ──────────────────────────────
// Wraps OpenAI chat.completions.create with fallback logic.
// If the primary model fails, retries with the fallback model.

async function chatCompletion(params: {
  messages: Array<{ role: 'system' | 'user'; content: string }>;
  temperature?: number;
  maxTokens?: number;
  fallbackPrompt?: string;
}): Promise<string> {
  const client = getZenClient();

  const baseParams = {
    messages: params.messages,
    temperature: params.temperature ?? 0.3,
    max_tokens: params.maxTokens ?? 2000,
  };

  // Try primary model up to 3 times
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const completion = await client.chat.completions.create({
        ...baseParams,
        model: ZEN_PRIMARY_MODEL,
      });

      const content = completion.choices[0]?.message?.content;
      if (content && content.trim().length > 0) {
        return content;
      }

      console.warn(`[AI] Primary empty (attempt ${attempt}/3). Finish: ${completion.choices[0]?.finish_reason}`);
      if (attempt < 3) await new Promise(r => setTimeout(r, 1000 * attempt));
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn(`[AI] Primary error (attempt ${attempt}/3):`, errMsg);
      if (attempt < 3) await new Promise(r => setTimeout(r, 1000 * attempt));
    }
  }

  // Try fallback model
  console.warn(`[AI] Trying fallback (${ZEN_FALLBACK_MODEL})...`);
  try {
    const completion = await client.chat.completions.create({
      ...baseParams,
      model: ZEN_FALLBACK_MODEL,
    });

    const content = completion.choices[0]?.message?.content;
    if (content && content.trim().length > 0) {
      return content;
    }

    console.warn(`[AI] Fallback empty. Finish: ${completion.choices[0]?.finish_reason}`);
  } catch (err: unknown) {
    console.error(`[AI] Fallback error:`, err instanceof Error ? err.message : err);
  }

  // If we have a fallback prompt, retry with simplified instructions
  if (params.fallbackPrompt) {
    console.warn(`[AI] Retrying with simplified fallback prompt...`);
    try {
      const completion = await client.chat.completions.create({
        messages: [
          { role: 'system', content: params.fallbackPrompt },
          params.messages[params.messages.length - 1],
        ],
        temperature: params.temperature ?? 0.3,
        max_tokens: params.maxTokens ?? 1000,
        model: ZEN_FALLBACK_MODEL,
      });

      const content = completion.choices[0]?.message?.content;
      if (content && content.trim().length > 0) {
        return content;
      }
    } catch (err: unknown) {
      console.error(`[AI] Fallback prompt error:`, err instanceof Error ? err.message : err);
    }
  }

  throw new Error('AI service is temporarily unavailable. Please try again in a moment.');
}

// ─── API Functions ───────────────────────────────────────

export async function generateQuote(transcription: string, trade: string = 'electrician') {
  const ctx = getTradeContext(trade);
  const content = await chatCompletion({
    messages: [
      { role: 'system', content: getQuotePrompt(trade) },
      { role: 'user', content: transcription },
    ],
    temperature: 0.1,
    maxTokens: 2000,
    fallbackPrompt: `Create a simple ${ctx.name.toLowerCase()} quote from this description. Return JSON only: {"title":"Job Title","description":"Brief description","items":[{"description":"Work item","quantity":1,"unitPrice":100}],"notes":"Notes","estimatedDuration":"2-3 hours"}`,
  });

  return JSON.parse(content) as {
    title: string;
    description: string;
    items: Array<{ description: string; quantity: number; unitPrice: number }>;
    notes: string;
    estimatedDuration: string;
  };
}

export async function lookupCode(question: string, trade: string = 'electrician') {
  const ctx = getTradeContext(trade);
  const content = await chatCompletion({
    messages: [
      { role: 'system', content: getCodeLookupPrompt(trade) },
      { role: 'user', content: question },
    ],
    temperature: 0.1,
    maxTokens: 1500,
    fallbackPrompt: `Answer this ${ctx.codes} question briefly. Return JSON only: {"answer":"Your answer","codeReference":"${ctx.codeFormat}","section":"Section name","confidence":"high|medium|low"}`,
  });

  return JSON.parse(content) as {
    answer: string;
    codeReference: string;
    section: string;
    confidence: 'high' | 'medium' | 'low';
  };
}

export async function lookupParts(description: string, trade: string = 'electrician') {
  const ctx = getTradeContext(trade);
  const content = await chatCompletion({
    messages: [
      { role: 'system', content: getPartsPrompt(trade) },
      { role: 'user', content: description },
    ],
    temperature: 0.2,
    maxTokens: 2000,
    fallbackPrompt: `Find this ${ctx.name.toLowerCase()} part. Return JSON only: {"parts":[{"name":"Part name","partNumber":"PART-NUM","description":"Description","supplier":"Supplier","price":0.00,"availability":"in_stock"}]}`,
  });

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
  context?: { clientName?: string; jobTitle?: string; recentMessages?: string[] },
  trade: string = 'electrician'
) {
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

  const content = await chatCompletion({
    messages: [
      { role: 'system', content: getMessagePrompt(trade) },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.4,
    maxTokens: 500,
    fallbackPrompt: `Reply professionally to this client message. Return JSON only: {"response":"Your reply","tone":"professional","suggestedFollowUp":null}`,
  });

  return JSON.parse(content) as {
    response: string;
    tone: 'professional' | 'friendly' | 'formal';
    suggestedFollowUp: string | null;
  };
}

// ─── Env Checks ──────────────────────────────────────────

export function isOpenCodeConfigured(): boolean {
  return !!process.env.OPENCODE_API_KEY && process.env.OPENCODE_API_KEY !== 'your-opencode-api-key';
}

export function isWhisperConfigured(): boolean {
  return !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your-openai-api-key';
}

// ─── Voice Transcription (OpenAI Whisper — fallback) ──────
// Primary: Browser Web Speech API (free, client-side).
// Fallback: OpenAI Whisper via /api/transcribe (requires OPENAI_API_KEY).

export async function transcribeAudio(audioFile: File): Promise<{ text: string; duration: number }> {
  const whisper = getWhisper();
  if (!whisper) {
    throw new Error(
      'Voice transcription requires an OpenAI API key. ' +
      'Add OPENAI_API_KEY to .env.local, or use a browser with Web Speech API support (Chrome, Edge, Safari).'
    );
  }

  const startTime = Date.now();
  const transcription = await whisper.audio.transcriptions.create({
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
