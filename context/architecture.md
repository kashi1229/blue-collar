# Architecture — Blue-Collar AI

## Stack

| Layer | Technology | Role |
|---|---|---|
| Frontend | Next.js 16 (App Router) | React framework with SSR/SSG |
| Styling | Tailwind CSS 4 | Utility-first CSS |
| Animations | Framer Motion | Scroll animations, transitions |
| Icons | Lucide React | Consistent icon system |
| State | React hooks + Context | Client-side state management |
| Auth | Appwrite SDK | User authentication, sessions |
| Database | Appwrite Cloud | User data, jobs, invoices, parts |
| File Storage | Cloudinary | PDF storage, avatar uploads, document hosting |
| AI - Voice | OpenAI Whisper API (optional) | Voice-to-text transcription (requires OPENAI_API_KEY) |
| AI - Brain | OpenCode Zen Free Models | Code lookup, quote generation, parts, messages (deepseek-v4-flash-free) |
| PDF | @react-pdf/renderer + Cloudinary | Quote and invoice PDF generation and hosting (real) |
| Payments | Stripe + @stripe/stripe-js | Payment processing with webhooks (real) |
| Forms | React Hook Form + Zod | Form validation |
| Notifications | React Hot Toast | User feedback |
| Hosting | Vercel (or Railway) | Deployment |

## System Boundaries

```
app/
├── (auth)/           # Authentication routes (sign-in, sign-up)
│   ├── sign-in/
│   └── sign-up/
├── (dashboard)/      # Protected dashboard routes
│   ├── dashboard/    # Main overview
│   ├── estimator/    # Voice Estimator
│   ├── code-lookup/  # Building code search
│   ├── invoices/     # Invoice & payments
│   ├── parts/        # Parts assistant
│   ├── messages/     # Client texting AI
│   ├── jobs/         # Job history
│   └── settings/     # User settings
├── api/              # API routes (server-side)
│   ├── transcribe/   # Voice transcription endpoint
│   ├── ai/           # AI generation endpoints
│   ├── stripe/       # Stripe payment endpoints
│   └── pdf/          # PDF generation endpoint
├── layout.tsx        # Root layout
└── page.tsx          # Landing page

lib/
├── appwrite.ts       # Appwrite client config
├── auth.ts           # Auth helper functions
├── database.ts       # Database helper functions
├── ai.ts             # AI API helper functions
├── stripe.ts         # Stripe helper functions
├── pdf.ts            # PDF generation helpers
└── utils.ts          # Shared utility functions

components/
├── ui/               # Reusable UI primitives
│   ├── button.tsx
│   ├── card.tsx
│   ├── input.tsx
│   ├── modal.tsx
│   ├── badge.tsx
│   └── ...
├── layout/           # Layout components
│   ├── navbar.tsx
│   ├── sidebar.tsx
│   └── dashboard-layout.tsx
├── landing/          # Landing page sections
├── dashboard/        # Dashboard-specific components
├── estimator/        # Voice estimator components
├── code-lookup/      # Code lookup components
├── invoices/         # Invoice components
├── parts/            # Parts assistant components
├── messages/         # Messaging components
└── jobs/             # Job history components

hooks/
├── use-auth.ts       # Authentication hook
├── use-voice.ts      # Voice recording hook
├── use-ai.ts         # AI generation hook
└── use-media-query.ts # Responsive breakpoint hook

types/
└── index.ts          # Shared TypeScript types
```

## Storage Model

### Appwrite Database Collections

| Collection | Purpose | Key Fields |
|---|---|---|
| users | User profiles | userId, name, email, businessName, trade, serviceArea, phone, plan, createdAt |
| jobs | Job records | jobId, userId, title, description, status, clientName, clientEmail, clientPhone, address, quoteAmount, invoiceAmount, createdAt |
| quotes | Generated quotes | quoteId, jobId, userId, items[], subtotal, tax, total, pdfUrl, status, createdAt |
| invoices | Generated invoices | invoiceId, jobId, userId, quoteId, items[], subtotal, tax, total, stripePaymentId, status, dueDate, createdAt |
| parts | Parts lookups | partId, userId, description, partNumber, supplier, price, availability, createdAt |
| code_lookups | Code search history | lookupId, userId, question, answer, codeReference, createdAt |
| messages | Client messages | messageId, jobId, userId, clientPhone, direction, content, aiGenerated, sentAt |

### File Storage
- PDF documents stored in Cloudinary (folder: blue-collar-ai/pdfs)
- User profile images stored in Cloudinary (folder: blue-collar-ai/avatars)
- Cloudinary provides automatic optimization, transforms, and CDN delivery

## Auth Model

- Appwrite Email/Password authentication
- Session-based auth with Appwrite SDK
- Server-side auth checks in API routes via Appwrite session cookie
- Client-side auth state via `useAuth` hook
- Protected routes redirect to /sign-in if unauthenticated
- Public routes: / (landing), /sign-in, /sign-up

## AI Model

All AI operations go through Next.js API routes (server-side):
1. Client sends request to `/api/ai/*` or `/api/transcribe`
2. API route validates auth (Appwrite session)
3. API route calls OpenCode Zen API (OpenAI-compatible) with appropriate prompt
4. Response returned to client
5. AI prompts are carefully engineered per feature:
   - **Voice Estimator**: Transcription → structured quote with line items
   - **Code Lookup**: Question → NEC code reference + explanation
   - **Parts**: Description → part numbers + specifications
   - **Client Messages**: Context → appropriate auto-response

### OpenCode Zen Free Models
- Primary: `deepseek-v4-flash-free` (DeepSeek V4 Flash, free tier)
- Fallback: `big-pickle` (stealth model, free tier)
- Base URL: `https://opencode.ai/zen/v1` (OpenAI-compatible)
- API key: `OPENCODE_API_KEY` (free at https://opencode.ai/auth)

### Voice Transcription (Primary: Local Whisper)
- **Primary:** Local Whisper via `@huggingface/transformers` v4 (free, in-browser, no API key)
  - Model: `onnx-community/whisper-base` (~150MB, downloaded once, cached in browser)
  - WebGPU acceleration when available (Chrome 113+), automatic WASM fallback
  - Preloaded on app mount (3s after page load) — first transcription is fast
  - Supports English and Urdu
  - Retry logic: retries once on transient failures before showing error
  - Progress tracking during model download
- **Live Interim Display:** Browser Web Speech API (optional, best-effort)
  - Used ONLY for showing live text while recording (nice-to-have)
  - If it fails, no problem — Whisper handles the real transcription
- **Fallback:** OpenAI Whisper via `/api/transcribe` (requires OPENAI_API_KEY)
  - Server-side transcription with 25MB file limit
  - Used only if local Whisper fails completely

### Real-Time Updates
- Appwrite Real-Time subscriptions via `hooks/use-realtime.ts`
- Dashboard: live updates for jobs and invoices (stats update instantly)
- Messages: new inbound messages appear instantly with toast notification
- Uses ref-based callback pattern for React 19 compatibility

## Invariants

1. **Auth is enforced at every mutation boundary** — Every API route that creates, updates, or deletes data must verify the user's Appwrite session.
2. **AI prompts never expose system instructions** — AI prompt templates live only in server-side API routes, never sent to the client.
3. **Financial data is immutable once finalized** — Invoices and quotes with status "sent" or "paid" cannot be edited, only voided.
4. **All PDFs are generated server-side** — PDF generation never happens in the browser to ensure consistent output and prevent prompt leakage.
5. **User data is isolated** — Every database query includes a userId filter; users can never access other users' data.
6. **Voice transcriptions are processed immediately** — Audio is transcribed server-side and not stored permanently (privacy requirement).
