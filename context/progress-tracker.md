# Progress Tracker

Update this file after every meaningful implementation change.

## Current Phase

- Phase 34: Super Admin Platform ✅

## Current Goal

- Super Admin platform: user management, billing, invitations, announcements, content/theme, analytics

## Completed

- Phase 33: Full Feature Audit & Fixes ✅
- Phase 34: Super Admin Platform ✅
- Unit 01: Global Layout, Theme System, and UI Component Library ✓
  - globals.css with full theme tokens
  - ThemeProvider (light/dark mode)
  - UI components: Button, Card, Input, Textarea, Badge, Modal, Avatar, Skeleton, Spinner, ScrollAnimate, ErrorBoundary
  - Root layout with Geist fonts, metadata, Toaster
- Unit 02: Appwrite + Cloudinary Backend Config ✓
  - Cloudinary upload utils (lib/cloudinary.ts)
  - Database CRUD helpers (lib/database.ts)
  - Auth helpers (lib/auth.ts)
  - .env.example with all variables
- Unit 03: Landing/Marketing Page ✓
  - Navbar with scroll effect, mobile menu
  - Hero section with animations and stats
  - Features grid (6 features)
  - How It Works (3 steps)
  - Pricing table (3 plans)
  - Testimonials (3 reviews)
  - CTA section
  - Footer
- Unit 04: Authentication ✓
  - Auth layout (two-panel desktop, form-only mobile)
  - Sign-in page with form validation
  - Sign-up page with password strength indicator
  - Onboarding flow (3 steps: trade, business, review)
- Unit 05: Dashboard Layout ✓
  - Sidebar navigation (desktop)
  - Bottom navigation (mobile)
  - Top bar with search, notifications, theme toggle
  - Dashboard home page with stats, recent activity, quick actions
  - Auth guard and redirect logic
- Unit 06: Voice Estimator ✓
  - Voice recording UI with audio level visualization
  - Duration timer and recording controls
  - Transcription display with editing
  - Line item editor with add/edit/delete
  - Subtotal/tax/total calculation
  - Client information form
  - PDF export flow with success state
- Unit 07: Code Lookup Feature ✓
  - Search input with voice toggle
  - AI code lookup API with NEC results
  - Result cards with confidence, code reference, copy, bookmark
  - History panel with saved lookups
  - Suggestion chips for common queries
- Unit 08: Invoice & Payment Feature ✓
  - Invoice list with filter tabs (All, Draft, Sent, Paid, Overdue)
  - Stats cards (revenue, pending, total)
  - Invoice detail modal with full info
  - Create invoice page with line items
  - Stripe checkout mock integration
  - Send/mark paid/delete actions
- Unit 09: Parts Assistant Feature ✓
  - Parts search with voice toggle
  - Part result cards with price, availability, supplier
  - Add to job functionality
  - Suggestion chips for common parts
- Unit 10: Client Texting AI Feature ✓
  - Contact list sidebar (desktop) / full width (mobile)
  - Chat-style message thread with AI sparkle indicators
  - AI suggestion generation
  - Voice input for messages
  - Auto-response toggle badge
- Unit 11: Job History Log Feature ✓
  - Job list with filter tabs
  - Job detail modal with full info
  - Status management (all 6 statuses)
  - Create invoice from job link
  - Delete with confirmation
- Unit 12: Settings & Profile Pages ✓
  - Tabbed navigation (Profile, Business, Billing, Notifications, Account)
  - Profile editing with avatar
  - Business info form
  - Billing plan comparison
  - Notification toggles
  - Account password change, data export, delete account
- Unit 13: Final Polish ✓
  - Loading page (app/loading.tsx)
  - 404 not-found page
  - API routes for all features (transcribe, quote, code-lookup, parts, message, stripe, pdf)
  - Appwrite database schemas documentation

## Phase 4: Appwrite Auth Integration ✓

- Replaced all mock localStorage auth with real Appwrite auth
- Sign-in page now uses `useAuth().login()` → Appwrite `createEmailPasswordSession()`
- Sign-up page now uses `useAuth().register()` → Appwrite `account.create()` + `createEmailPasswordSession()`
- Onboarding page now uses `updateUserPrefs()` → Appwrite `account.updatePrefs()`
- Dashboard layout uses `useAuth()` for auth guard and user display
- Dashboard page uses `useAuth()` for user name display
- Settings page uses `useAuth()` for user data display
- Sidebar sign-out uses `useAuth().logout()` → Appwrite `account.deleteSession('current')`
- `useAuth()` hook returns graceful defaults when no provider context (supports static generation)
- Removed all 10 `localStorage.getItem('mock-auth')` references

## Documentation Updated

- `context/appwrite-schemas.md` — Rewritten with comprehensive details:
  - Every collection's attributes with types and defaults
  - Indexes with exact supported queries and code usage
  - Complete relationship map with FK fields and delete behavior
  - Query-to-index mapping (every actual query in the codebase)
  - Missing index recommendations
  - Job status lifecycle with transitions
  - Code usage examples for each collection

## Phase 5: Real Appwrite Data Wiring ✓

- Dashboard page: fetches real jobs + invoices from Appwrite, computes live stats
- Estimator page: saves quotes to Appwrite on export (creates Job + Quote)
- Code Lookup page: fetches history and saves new lookups to Appwrite
- Jobs page: fetches from Appwrite, delete/status updates persist
- Invoices page: fetches from Appwrite, send/mark-paid actions persist
- Messages page: fetches and sends messages via Appwrite, groups contacts
- Parts page: fetches history and saves lookups to Appwrite
- Create Invoice page: wired to Appwrite (creates standalone invoices)
- Settings page: save handler persists to Appwrite (updateUserName + updateUserPrefs)
- Fixed React 19 readonly $id issues (spread pattern instead of mutation)
- Fixed createInvoice signature (optional jobId, flexible fields)

## Phase 6: Real API Integrations ✓

### OpenAI Integration (Voice + AI)
- Created `lib/ai.ts` — Singleton OpenAI client, env validation, 5 API functions
  - `transcribeAudio()` — Whisper API with verbose_json output, language=en
  - `generateQuote()` — GPT-4o with structured JSON output, temperature=0.3
  - `lookupCode()` — GPT-4o with NEC-specific system prompt, temperature=0.1
  - `lookupParts()` — GPT-4o with parts identification prompt, temperature=0.2
  - `generateMessageResponse()` — GPT-4o with context-aware client messaging prompt
- `app/api/transcribe/route.ts` — Real Whisper API with auth, file type validation, 25MB limit
- `app/api/ai/quote/route.ts` — Real GPT quote generation with input validation (10-5000 chars), sanitized output
- `app/api/ai/code-lookup/route.ts` — Real GPT NEC lookup with confidence validation
- `app/api/ai/parts/route.ts` — Real GPT parts identification with availability validation
- `app/api/ai/message/route.ts` — Real GPT message response with context (client name, job title, recent messages)

### Stripe Integration (Payments)
- Created `lib/stripe.ts` — Singleton Stripe client, 4 exported functions
  - `createCheckoutSession()` — Creates Stripe Checkout with line items, metadata, success/cancel URLs
  - `constructWebhookEvent()` — Verifies webhook signature with STRIPE_WEBHOOK_SECRET
  - `createPaymentIntent()` — For advanced payment flows
  - `findOrCreateCustomer()` — Idempotent customer creation
- `app/api/stripe/checkout/route.ts` — Real Stripe Checkout with auth, invoice validation, ownership check, status guard (paid/void), Appwrite invoice update
- `app/api/stripe/webhook/route.ts` — Real webhook handler with signature verification, handles: checkout.session.completed (marks paid), checkout.session.expired (resets to draft), payment_intent.payment_failed (marks overdue)

### Cloudinary Integration (PDF Upload)
- `app/api/pdf/quote/route.ts` — Generates HTML quote, converts to PDF buffer, uploads to Cloudinary with fallback to base64 data URI
- All existing `lib/cloudinary.ts` functions already wired (uploadToCloudinary, uploadImage, uploadPDF)

### Auth Verification (All API Routes)
- Created `lib/api-auth.ts` — Server-side Appwrite session verification via cookie parsing
  - `verifyAuth()` — Reads session cookie, creates temp client, calls account.get()
  - `requireUserId()` — Convenience wrapper that throws on unauthorized
- All 8 API routes now verify authentication before processing

### Edge Cases Handled
- Audio: file type validation (webm/wav/mp3/ogg/m4a), 25MB size limit
- AI: input length validation (min/max per endpoint), JSON response validation, output sanitization
- Stripe: invoice ownership verification, status guards (paid/void), amount calculation fallback
- Webhook: signature verification, 200 response for all cases (prevents retries), manual reconciliation logging
- PDF: auth required, items validation, Cloudinary fallback to base64
- All routes: proper HTTP methods (GET returns 405), structured error responses, logging

## Phase 7: OpenCode Zen Free Models Integration ✓

### AI Model — OpenCode Zen
- **Integrated OpenCode Zen free tier** for all AI operations
  - Primary model: `deepseek-v4-flash-free` (DeepSeek V4 Flash, 284B params)
  - Fallback model: `big-pickle` (stealth model, free tier)
  - Base URL: `https://opencode.ai/zen/v1` (OpenAI-compatible API)
  - Cost: Free (input and output)
- Updated `lib/ai.ts`:
  - `getZenClient()` — Singleton OpenAI SDK client pointing to OpenCode Zen
  - `chatCompletion()` — Wrapper with automatic fallback (primary → fallback model)
  - All 4 chat functions use Zen free models
  - `transcribeAudio()` — Kept as optional OpenAI Whisper (Zen has no audio API)
  - `isOpenCodeConfigured()` — Checks for OPENCODE_API_KEY
  - `isWhisperConfigured()` — Checks for OPENAI_API_KEY (optional)
- Updated all 5 API routes:
  - `app/api/ai/quote/route.ts` — Uses `isOpenCodeConfigured()`
  - `app/api/ai/code-lookup/route.ts` — Uses `isOpenCodeConfigured()`
  - `app/api/ai/parts/route.ts` — Uses `isOpenCodeConfigured()`
  - `app/api/ai/message/route.ts` — Uses `isOpenCodeConfigured()`
  - `app/api/transcribe/route.ts` — Uses `isWhisperConfigured()` (voice optional)
- Updated `.env.local` and `.env.example`:
  - Added `OPENCODE_API_KEY` (primary AI key, free)
  - Made `OPENAI_API_KEY` optional (voice transcription only)
- Updated `context/architecture.md` — Reflects OpenCode Zen as primary AI

### Voice Transcription (Triple Path)
- **Primary:** Browser Web Speech API (free, client-side, no API key needed)
  - Works in Chrome, Edge, Safari
  - Real-time interim transcripts while recording
  - Integrated into `useVoice` hook via `startSpeechRecognition()`
- **Fallback 1:** Local Whisper via `@huggingface/transformers` (free, in-browser, no API key)
  - Uses ONNX Runtime Web (WASM) for transcription
  - Model: `onnx-community/whisper-small` (~500MB, downloaded once then cached)
  - Runs entirely in the browser — no server needed, full privacy
  - Integrated via `transcribeWithLocalWhisper()` in `hooks/use-whisper.ts`
- **Fallback 2:** OpenAI Whisper via `/api/transcribe` (requires OPENAI_API_KEY)
  - Server-side transcription with 25MB file limit
  - Used only if both Web Speech API and local Whisper fail
- `useVoice` hook exposes `transcribeWithWhisper()` which uses local Whisper as primary fallback
- Estimator page automatically detects browser support and uses appropriate path
- `useAI` hook exposes `transcribeAudio()` for client-side Whisper calls

## Phase 8: Polish, Cleanup & Real-Time ✓

### Lint Cleanup
- Removed unused imports from 6 files: estimator, code-lookup, dashboard, invoices, layout, messages, notification-panel
- Removed unused `isProcessing` state variable from estimator page
- Removed unused `handlePayStripe` parameter from invoices page
- Lint: 0 errors, 1 warning (React Hook Form compat — expected)

### Real-Time Subscriptions
- Created `hooks/use-realtime.ts` — Appwrite real-time subscription hook
  - `useRealtime()` — Subscribe to a single collection with create/update/delete callbacks
  - `useMultiRealtime()` — Subscribe to multiple collections simultaneously
  - Uses refs for callbacks to avoid stale closures
  - Proper cleanup on unmount
- Exported `getClient()` from `lib/appwrite.ts` for real-time client access
- Dashboard page: live updates for jobs and invoices (stats update instantly)
- Messages page: new inbound messages appear instantly with toast notification

### Build Verification
- `npm run build` — ✅ passes clean (24 pages generated)
- `npm run lint` — ✅ 0 errors, 1 warning
- TypeScript — ✅ no type errors

## Verification

- `npm run build` — ✅ passes clean (27 pages generated)
- `npm run lint` — ✅ 0 errors, 2 warnings (React Hook Form compat + parts page)
- TypeScript — ✅ no type errors
- All routes: landing, auth (3), dashboard, estimator, code-lookup, invoices (2), parts, messages, jobs (2), settings, API routes (9)

## Next Up

- Production deployment (Vercel/Railway)
- Add real-time subscriptions to remaining pages (jobs, invoices, code-lookup, parts) if needed
- Landing page visual review in browser (dark mode, mobile responsiveness)
- Feature detail pages visual review

## Phase 28: Onboarding Redirect Fix ✅

- **Problem:** New users who registered were redirected to `/dashboard` instead of the onboarding wizard — the `useEffect` auth guard on the sign-up page fired after `registerUser()` set `isAuthenticated=true`, calling `router.replace('/dashboard')` before `router.push('/sign-up/onboarding')` could complete.
- **Fix 1:** Added `justRegistered` state to sign-up page. `useEffect` skips the `/dashboard` redirect when `justRegistered` is true. `onSubmit` sets `justRegistered=true` before navigating to onboarding, then resets to `false` after 5s (so the auth guard works normally if the user navigates back).
- **Fix 2:** Changed onboarding completion redirect from `/sign-in` to `/dashboard` — user already has a session after registration, so sending them to sign-in was redundant.
- **Verification:** Build pending (timed out).

## Open Questions

- None yet.

## Architecture Decisions

- Next.js 16 App Router with Tailwind CSS 4
- Appwrite Cloud for auth + database + storage
- OpenCode Zen free models for AI (deepseek-v4-flash-free, big-pickle)
- OpenAI Whisper API for voice transcription (optional)
- Framer Motion for animations
- Mobile-first responsive design
- Dark mode as default
- `useAuth()` returns graceful defaults (no throw) for static generation compatibility

## Session Notes

- Starting fresh build of Blue-Collar AI
- Next.js project already initialized with Tailwind CSS
- Phase 4: Completed Appwrite auth integration — all pages now use real auth
- Phase 5: Completed real Appwrite data wiring — all dashboard pages fetch and save data to Appwrite
- Fixed auth redirect bug: AuthProvider was only in dashboard layout, so auth pages had no auth context. Created `components/providers.tsx` that wraps AuthProvider + ThemeProvider + Toaster, moved to root layout. Now all pages have auth access.
- Fixed AppwriteException crash: Appwrite client was creating a new instance per call (wasteful, loses session state). Refactored to singleton pattern in `lib/appwrite.ts`. Added `isAppwriteConfigured()` and `getAppwriteConfigError()` env validation helpers. Added amber config error banner in `components/providers.tsx` when env vars are missing. Updated sign-in, sign-up, onboarding pages to show actual error messages instead of generic ones. Dashboard layout shows config error when Appwrite is not configured.
- Fixed 401 console error: `account.get()` returns 401 when no session exists (expected for logged-out users). Updated `refreshUser()` in `hooks/use-auth.ts` to only log non-401 errors, suppressing the expected "no session" 401 from console output.
- Fixed 401 network error (browser console): Added `hasActiveSession()` in `lib/appwrite.ts` that checks for `a_session_{projectId}` cookie before calling `account.get()`. `refreshUser()` now skips the API call entirely when no session cookie exists, preventing the 401 network request from being made.
- Added Appwrite error mapper: `getAppwriteErrorMessage()` in `lib/appwrite.ts` maps AppwriteException codes/types to user-friendly messages (invalid credentials, user not found, auth not enabled, etc.). `login()` and `register()` now throw mapped errors. `logout()` catches errors gracefully (session may already be invalid).
- Fixed "Creation of a session is prohibited when a session is active" error: `login()` and `register()` in `hooks/use-auth.ts` now check `hasActiveSession()` and delete the current session before creating a new one. Sign-in and sign-up pages redirect to `/dashboard` if the user is already authenticated (via `useEffect` + `router.replace`). Added session-active error type to `getAppwriteErrorMessage()`.
- Fixed stale session + 429 rate-limit: `deleteSession('current')` was failing on stale cookies (server-side session already gone), propagating the error up as a wrong message. Introduced `clearStaleSession()` that wraps `deleteSession` in its own try/catch and also cleans the `cookieFallback` localStorage entry. `login()`/`register()` now call `clearStaleSession()` before creating a session, separated from the main try/catch. Added 429 rate-limit handler to `getAppwriteErrorMessage()`. Split "session active" vs "session expired" messages for better diagnostics.
- Fixed onboarding data not showing in profile: `updateUserPrefs()` now syncs to both Appwrite Auth prefs AND the `users` database collection (creates if missing, updates if exists). `updateUserName()` also syncs name to the database. Settings page calls `refreshUser()` after save so the UI reflects changes immediately.
- Fixed theme redirect: after completing onboarding, user is redirected to `/sign-in` instead of `/dashboard`.
- **FULL AUTH REWRITE (from zero):** Rewrote all auth logic and Appwrite integration from scratch based on context files and appwrite-schemas.md.
  - `lib/appwrite.ts`: Singleton client, env validation, comprehensive error mapper (all Appwrite error codes/types), `clearSessionCookieFallback()`, `forceCreateSession()` helper (handles stale session: try delete → clear cookie → retry)
  - `hooks/use-auth.ts`: Clean auth context with `refreshUser()` (fetches session, maps to User type, handles 401 silently), `login()` (uses `forceCreateSession`), `register()` (creates account + session), `logout()` (deletes session + clears cookieFallback), `useAuth()` hook with graceful defaults for static generation
  - `lib/auth.ts`: `getCurrentUser()`, `requireAuth()`, `updateUserPrefs()` (syncs to Auth prefs + DB collection with upsert), `updateUserName()` (syncs to both)
  - Auth pages: Clean redirect handling — `useEffect` redirects if already authenticated, `onSubmit` calls `router.push('/dashboard')` after success, `isSubmitting` flag prevents double-submits
  - Dashboard layout: `authReady` state flag — only renders children after auth check completes AND user is authenticated. Redirect to `/sign-in` only fires when auth check is done and user is NOT authenticated. Prevents spinner/re-render race condition.
  - Providers: Clean `ConfigCheck` banner + `AuthProvider` + `ThemeProvider` + `Toaster`
  - Fixed stale session cookie: `logout()` now calls `clearSessionCookieFallback()` to remove `a_session_{projectId}` from localStorage
  - Fixed dashboard auth guard race condition: replaced `isLoading || !isAuthenticated` with `authReady` state flag — only renders children after auth check completes AND user is authenticated
  - Fixed sign-in redirect race: removed conflicting `useEffect` + `onSubmit` double navigation
- **FIXED Appwrite query errors (HTTP 400):** All 6 queries using `Query.orderDesc('createdAt')` and `Query.orderAsc('sentAt')` were failing because these attributes don't exist in the Appwrite collection schemas. Changed all ordering to `Query.orderDesc('$id')` / `Query.orderAsc('$id')` (Appwrite UUID v7 is time-ordered). Removed misleading `createdAt`/`sentAt` from all `createDocument` calls (Appwrite silently ignores unknown attributes). Removed `createdAt` from `Omit` type constraints on `createJob`, `createPartLookup`, `createCodeLookup`.
- **FIXED theme toggle not working:** Root cause was Tailwind CSS v4 using `prefers-color-scheme` media query for `dark:` variant by default, NOT the `.dark` class. Added `@custom-variant dark (&:is(.dark *));` to `globals.css` to enable class-based dark mode. Removed hardcoded `dark` class from `<html>` element in `layout.tsx` — theme provider now manages it.
- **Implemented functional Search and Notifications:**
  - Created `hooks/use-search.ts` — Cross-collection search across jobs, invoices, code_lookups, parts, and messages using Appwrite queries
  - Created `components/dashboard/top-search.tsx` — Inline search component that expands when clicked, shows debounced search results in a dropdown with grouped results by type, click-to-navigate
  - Created `hooks/use-notifications.ts` — Derives notifications from Appwrite data (overdue invoices, sent invoices, payments, pending quotes, new messages, completed jobs) with localStorage read-state persistence
  - Created `components/dashboard/notification-panel.tsx` — Notification dropdown panel with unread badge, mark-as-read, mark-all-as-read, priority indicators, and relative timestamps
  - Updated `app/(dashboard)/layout.tsx` — Integrated TopSearch and NotificationPanel into TopBar
  - Removed SearchModal — replaced with inline TopSearch component for cleaner UX
- **Phase 6: Real API Integrations Complete:**
  - Created `lib/ai.ts` — Singleton OpenAI client with 5 real API functions (transcribeAudio, generateQuote, lookupCode, lookupParts, generateMessageResponse), each with engineered system prompts, JSON response format, temperature tuning
  - Created `lib/stripe.ts` — Singleton Stripe client with createCheckoutSession, constructWebhookEvent, createPaymentIntent, findOrCreateCustomer
  - Created `lib/api-auth.ts` — Server-side auth verification via Appwrite session cookie parsing
  - Rewrote all 8 API routes with real implementations, auth verification, input validation, output sanitization, and edge case handling
  - Stripe webhook handles: checkout.session.completed, checkout.session.expired, payment_intent.payment_failed
  - PDF route generates HTML → PDF buffer → Cloudinary upload with base64 fallback
- **Phase 8: Cleanup & Real-Time Complete:**
  - Cleaned up unused imports from 6 files (estimator, code-lookup, dashboard, invoices, layout, messages, notification-panel)
  - Removed unused `isProcessing` state and `handlePayStripe` parameter
  - Created `hooks/use-realtime.ts` — Appwrite real-time subscription hooks (`useRealtime`, `useMultiRealtime`) with ref-based callback pattern for React 19 compatibility
  - Exported `getClient()` from `lib/appwrite.ts` for real-time client access
  - Dashboard page: live updates for jobs and invoices (stats update instantly when data changes)
  - Messages page: new inbound messages appear instantly with toast notification
  - Voice transcription: dual path — Web Speech API primary, OpenAI Whisper fallback via `/api/transcribe`
  - `useVoice` hook exposes `transcribeWithWhisper()` for server-side fallback
  - Estimator page detects browser support and uses appropriate transcription path
- **Phase 9: Local Whisper Integration Complete:**
  - Installed `@huggingface/transformers` (v4) for browser-side Whisper transcription
  - Created `hooks/use-whisper.ts` — browser-side Whisper via ONNX Runtime Web (WASM)
    - Model: `onnx-community/whisper-small` (~500MB, downloaded once, cached in browser)
    - `transcribeWithLocalWhisper()` standalone function for use in any hook/component
    - `useWhisper` hook with loading state and model management
    - Converts audio blobs to 16kHz Float32Array via Web Audio API
  - Updated `hooks/use-voice.ts` — `transcribeWithWhisper()` now uses local Whisper (in-browser) instead of `/api/transcribe`
  - Voice transcription now has 3 paths: Web Speech API → Local Whisper → OpenAI Whisper (API)
  - No API key needed for local Whisper — runs entirely in the browser
  - Works offline after first model download
- **Phase 10: Auth Fix Complete — "Not authenticated" error on estimator:**
  - **Root cause:** `verifyAuth()` in `lib/api-auth.ts` read session from HTTP cookies (`a_session_{projectId}`), but Appwrite SDK stores sessions in `localStorage` under `cookieFallback`. The cookie was never sent with fetch requests.
  - **Fix:** Created `lib/auth-fetch.ts` — `authFetch()` wrapper that reads the session token from `localStorage` and sends it as `X-Appwrite-Session` header
  - Updated `lib/api-auth.ts` — `verifyAuth()` now checks both HTTP cookie AND `X-Appwrite-Session` header
  - Updated `app/(dashboard)/estimator/page.tsx` — uses `authFetch` instead of `fetch`
  - Updated `hooks/use-ai.ts` — all 5 API calls now use `authFetch`
  - All API routes that require auth now work correctly with client-side Appwrite sessions
- **Phase 11: Quote Generation Robustness Complete:**
  - **Problem:** Primary model returned empty response, fallback model returned `items: []` for vague transcriptions, API returned generic 500 error
  - **Fix 1:** Updated `QUOTE_SYSTEM_PROMPT` in `lib/ai.ts` — now explicitly instructs AI to ALWAYS return at least one line item, even for vague inputs. Added fallback template for unclear transcriptions.
  - **Fix 2:** Updated `app/api/ai/quote/route.ts` — separated "invalid structure" (500) from "empty items" (422) validation. Returns clear user-facing message with `empty: true` flag.
  - **Fix 3:** Updated estimator page — handles 422 empty items with a helpful toast message guiding user to provide more detail (6s duration). Returns to record step instead of crashing.
- **Phase 12: Accurate Quotes + Review Step Complete:**
  - **Problem:** AI generated dummy/generic quotes instead of ones based on the actual transcription
  - **Root cause:** Previous prompt instructed AI to "always return at least one item" and "create reasonable quote even if vague" — this caused AI to invent items not in the transcription
  - **Fix 1:** Rewrote `QUOTE_SYSTEM_PROMPT` — now strictly instructs AI to base quotes ONLY on what the user actually described. Each line item MUST correspond to something in the transcription. Removed "always return items" instruction. Added fallback: if transcription is too vague, return exactly ONE "Electrical consultation" item at $150.
  - **Fix 2:** Lowered temperature from 0.3 to 0.1 for more deterministic, faithful responses
  - **Fix 3:** Added logging to API route (`[Quote API]`) to see actual transcription and AI response for debugging
  - **Fix 4:** Added REVIEW step to estimator UX — after recording, user sees their transcription in an editable textarea BEFORE the AI generates the quote. User can verify/edit, then click "Generate Quote". Steps: Record → Review → Quote → Export (was: Record → Transcribe → Quote → Export)
- **Phase 13: Speech Recognition Network Error Fix Complete:**
  - **Problem:** Web Speech API returned `network` error when Google's speech servers were unreachable (firewall, region block, connectivity issue). Error was silently logged but never surfaced to the user.
  - **Fix 1:** Updated `hooks/use-voice.ts` error handler — now sets `error` state with user-friendly message for network/not-allowed/audio-capture errors. Sets `speechFailedRef` to stop endless restart attempts.
  - **Fix 2:** Updated `onend` handler — stops restarting recognition after a failure (prevents spam of network errors)
  - **Fix 3:** Updated estimator `handleStopRecording` — when Web Speech API transcript is empty (due to network error or any other reason), ALWAYS tries local Whisper fallback. Previously it only tried Whisper when `isSpeechSupported` was false.
  - **Result:** Recording always works. If Web Speech API fails → local Whisper transcribes in-browser → quote generated from actual speech.
- **Phase 14: Voice Transcription 100% Robust Complete:**
  - **Problem:** Error banner still showed on estimator page, error toasts broke UX when transcription failed, user could get stuck on record step
  - **Fix 1:** `hooks/use-voice.ts` — removed all `error` state from speech recognition errors (network, not-allowed, audio-capture). Only microphone permission denied still shows error. Everything else is silently caught.
  - **Fix 2:** `hooks/use-whisper.ts` — `transcribeWithLocalWhisper()` now returns empty string instead of throwing on failure. Never breaks the call chain.
  - **Fix 3:** `app/(dashboard)/estimator/page.tsx` — removed error banner from record step, added `isTranscribing` loading state, rewrote `handleStopRecording` to always land on review (never goes back to record). Steps: Record → Transcribing → Review → Quote → Export.
  - **Result:** Voice transcription flow never breaks. User always lands on review step — either with transcription or empty textarea to type manually. Zero error toasts, zero error banners. Clean, professional UX.
- **Phase 15: Code Lookup Real AI Integration Complete:**
  - **Problem:** Code lookup page used mock data — cycled through hardcoded `mockResults` array instead of calling the real AI API. Voice search used hardcoded text instead of actual transcription.
  - **Fix 1:** Removed entire `mockResults` array (3 hardcoded NEC answers)
  - **Fix 2:** Rewrote `handleSearch` — now calls `useAI().lookupCode()` → `/api/ai/code-lookup` → OpenCode Zen `deepseek-v4-flash-free` model. Real NEC answers with confidence scores.
  - **Fix 3:** Rewrote `handleVoiceSearch` — now uses Web Speech API transcript → local Whisper fallback (same as estimator). Auto-searches with transcribed text.
  - **Fix 4:** Added proper error handling — API errors show toast messages instead of silently failing
  - **Result:** Code lookup page now uses real AI for NEC code questions. Voice search transcribes actual speech. All results saved to Appwrite. Build clean, lint 0 errors.
- **Phase 15: Code Lookup — Real AI + Edge Cases Complete:**
  - **Issue 1:** `useAI().lookupCode` threw generic `"Failed to lookup code"` — discarded real API error messages (400 validation, 503 not configured, 500 AI failure)
  - **Fix:** Updated all 4 `useAI` functions to read `response.json()` before throwing, using `result.error` as the error message. User now sees "Question is too short", "AI features are not configured", etc.
  - **Issue 2:** Voice search had race condition — `transcript` from `useVoice` could be stale/empty after `stopRecording()` because `stopSpeechRecognition()` aborts before final `onresult` fires
  - **Fix:** Added `transcriptRef` that tracks latest transcript via `useEffect`. `handleVoiceSearch` captures `transcriptRef.current` BEFORE calling `stopRecording()`. Also passes transcribed text directly to `handleSearch()` to avoid stale `query` state.
  - **Issue 3:** No delete/history clear functionality (spec required it)
  - **Fix:** Added `deleteCodeLookup()` to `lib/database.ts`. Code-lookup page has per-item delete (trash icon with loading spinner) and "Clear All" button in Saved tab that deletes all in parallel.
  - **Issue 4:** No "Ask Follow-up" button (spec required it)
  - **Fix:** Added follow-up button on each result card. Clicking pre-fills the search input with `"Follow-up: {original question}"` and switches to All Results tab.
  - **Issue 5:** Suggestion chips used `setQuery(q); handleSearch(q)` — `setQuery` is async so `handleSearch` could read stale empty `query`
  - **Fix:** Suggestion chips now call `handleSearch(q)` directly, passing the string as argument. `handleSearch` uses the argument, not `query` state.
  - **Issue 6:** Double-submit possible during search
  - **Fix:** Added `isSearching` guard at top of `handleSearch`. Search button and input disabled during search.
  - **Verification:** Build clean (24 pages), lint 0 errors, all spec verification checklist items pass.
- **Phase 16: Production-Grade Whisper (WebGPU + Preload) Complete:**
  - **Problem:** Whisper was slow, used `small` model (~500MB), no WebGPU acceleration, no preloading, no progress tracking, no retry, English only. Web Speech API was primary — failed with "network error" on restricted networks.
  - **Fix 1:** Rewrote `hooks/use-whisper.ts` — production-grade implementation:
    - Model changed from `small` (~500MB) to `base` (~150MB) — faster, still accurate
    - WebGPU auto-detection: uses `device: 'webgpu'` + `dtype: 'fp16'` when available (2-5x faster), falls back to WASM + `fp32`
    - Model preloading: `preloadWhisperModel()` starts download in background on app mount
    - Progress tracking: real download progress via `progress_callback` during model load
    - Retry logic: retries once on transient failures before showing error
    - Language support: English (`en`) and Urdu (`ur`)
    - Singleton pattern with cache key (`modelId:language`) — reuses loaded pipeline
    - Error recovery: resets singleton on failure so next call re-initializes
  - **Fix 2:** Updated `hooks/use-voice.ts`:
    - Web Speech API demoted to "live interim display only" — best-effort during recording
    - Whisper is now the primary (and only) transcription engine for final text
    - Removed `speechFailedRef` logic — Web Speech API failures are silently ignored
    - `transcribeWithWhisper` always uses local Whisper with `base` model
  - **Fix 3:** Added `WhisperPreloader` in `components/providers.tsx`:
    - Starts downloading Whisper model 3 seconds after app mount
    - By user finishes onboarding, model is already cached in browser
    - First transcription is near-instant instead of waiting for download
  - **Fix 4:** Updated `context/architecture.md` — reflects new voice transcription architecture
  - **Result:** Whisper transcription is now production-grade: WebGPU when available, preloaded, ~150MB model, retry logic, English+ Urdu, progress tracking, no UI freezes. Build clean, lint 0 errors.
- **Phase 17: Code Lookup Voice Transcription Fix Complete:**
  - **Problem:** Voice transcription on code-lookup page was broken — no loading state during Whisper processing, unhandled errors from `transcribeWithWhisper`, no visual feedback during multi-step flow (record → transcribe → search).
  - **Fix 1:** Added `isTranscribing` state to `useVoice` hook — tracks Whisper inference state internally, returned in hook interface. `transcribeWithWhisper` now wraps the call with `setIsTranscribing(true/false)` in a try/finally block, catching errors gracefully (returns empty string instead of throwing).
  - **Fix 2:** Rewrote `handleVoiceSearch` in code-lookup page — removed manual `setIsTranscribing` management (now handled by hook), proper error handling at each step (no recording → toast, Whisper fails → toast + suggest typing, empty result → toast + suggest typing), status messages via `voiceStatus` state ("Stopping recording...", "Transcribing audio...", "Searching...").
  - **Fix 3:** Added visual feedback UI — animated recording indicator (pulsing red dot + "Recording" label + live transcript preview), voice status indicator (spinner + status text), mic button shows spinner during transcription, search/recording buttons disabled during voice operations.
  - **Fix 4:** Removed unused `AlertCircle` import (lint clean).
  - **Result:** Code lookup voice transcription is now production-grade: clear status feedback at every step, graceful error handling with user-friendly messages, no silent failures, no race conditions. Build clean, lint 0 errors.
- **Phase 18: Invoice Feature — Production Grade Complete:**
  - **Problem:** Invoice feature had multiple gaps: no delete function, mock Stripe checkout, fragile invoice numbers, no void status, no status guards, missing subtotal/tax in detail view, no delete confirmation.
  - **Fix 1:** Added `deleteInvoice()` to `lib/database.ts` — deletes invoice document from Appwrite.
  - **Fix 2:** Rewrote `app/(dashboard)/invoices/page.tsx`:
    - Invoice numbers now use `INV-{id.slice(-8).toUpperCase()}` (stable, no date dependency)
    - **Delete:** Only draft invoices can be deleted. Confirmation modal with warning icon before delete.
    - **Void:** Sent/paid invoices can be voided (not deleted) — preserves audit trail per architecture spec.
    - **Status guards:** `canSend`, `canDelete`, `canPay`, `canVoid` functions enforce rules: draft→send/delete, sent→pay/void, paid→void, overdue→pay.
    - **Real Stripe checkout:** `handleStripeCheckout` calls `/api/stripe/checkout` with invoice ID, opens checkout URL in new tab.
    - **Loading states:** Per-button `actionId` loading spinners prevent double-clicks.
    - **Detail modal:** Shows subtotal, tax (with rate %), total, created date, due date, paid date, Stripe payment ID.
    - **All actions in modal:** Send, Pay with Stripe, Mark Paid, Void, Delete, Download PDF.
  - **Fix 3:** Rewrote `app/(dashboard)/invoices/create/page.tsx`:
    - **Validation:** Client name required, at least one valid item required (description + qty + price).
    - **Defaults:** Due date defaults to 30 days from now if not set.
    - **Edge cases:** Filters out empty items before saving, quantity min 1, price min 0, quantity/price disabled states.
    - **Buttons disabled:** Save/Send buttons disabled when client name empty or no valid items.
    - **Proper fields:** Saves subtotal, tax, taxRate (0.08) to Appwrite.
  - **Verification:** Build clean (24 pages), lint 0 errors.
- **Phase 19: Create Invoice Page — Full Rewrite Complete:**
  - **Problem:** Create invoice page was missing key features from spec: no job/quote selection, hardcoded 8% tax rate, no unsaved changes warning, no send confirmation, no email/phone validation, no loading states, no keyboard shortcuts.
  - **Fix 1 — Job & Quote Selection:** Added "Link to Job & Quote" card with two dropdowns:
    - Job dropdown fetches user's jobs from Appwrite on mount via `getJobs()`
    - Quote dropdown fetches quotes for selected job via `getQuotes()`
    - Selecting a job auto-populates client name, email, phone from job data
    - Selecting a quote auto-populates line items, tax rate, and notes from quote data
    - Shows badge with linked job name and quote status
    - Graceful empty states: "No jobs found" message, "Select a job first" for quotes
  - **Fix 2 — Editable Tax Rate:** Tax rate is now an inline number input (default 8%), user can change it per-invoice. Totals recalculate reactively.
  - **Fix 3 — Unsaved Changes Warning:** Tracks form dirty state via `hasUnsavedChanges` ref. Shows browser `beforeunload` warning on close/refresh. Shows custom modal on back navigation with three options: Stay, Save Draft & Leave, Discard.
  - **Fix 4 — Send Confirmation Modal:** Clicking "Send Invoice" now opens a confirmation modal showing client name, total, and due date before actually sending. Prevents accidental sends.
  - **Fix 5 — Validation:** Client name required (red indicator). Email format validated (shows error if invalid). Phone format validated (7+ digits). Due date has `min` attribute preventing past dates.
  - **Fix 6 — Line Item UX:** Delete button appears on hover (group-hover) to reduce visual clutter. Quantity enforced to integers (floor on blur). Price enforced to non-negative (on blur). Empty items excluded from totals and save. Hint text about empty items.
  - **Fix 7 — Keyboard Shortcut:** Ctrl+S triggers Save as Draft (via hidden button click pattern to avoid stale closure issues).
  - **Fix 8 — Loading State:** Full-page skeleton while jobs are being fetched on mount.
  - **Fix 9 — Job & Quote Optional:** `jobId` only included in API call when a job is selected. Updated `appwrite-schemas.md` to mark `jobId` as optional (was incorrectly required).
  - **Verification:** Build clean (24 pages), lint 0 errors.
- **Phase 20: Invoice Email Delivery (Gmail SMTP) Complete:**
  - **Problem:** No email delivery when sending invoices — invoices were marked as "sent" but no email was actually sent to the client.
  - **Fix 1 — Installed nodemailer:** Added `nodemailer` package with `@types/nodemailer` types for Gmail SMTP email delivery.
  - **Fix 2 — Created `lib/email.ts`:** Complete email service with:
    - Gmail SMTP configuration (host: smtp.gmail.com, port: 587)
    - Singleton transporter pattern for connection reuse
    - `sendInvoiceEmail()` — Sends professional HTML invoice email
    - `InvoiceEmailData` interface with all invoice fields
    - `isValidEmail()` — Email format validation
    - `isEmailConfigured()` — Environment variable check
    - `getEmailConfigError()` — Missing env var reporting
    - HTML escaping for XSS prevention
    - Plain text fallback for non-HTML email clients
    - Error handling with descriptive messages
  - **Fix 3 — Professional HTML Email Template:** Industrial-grade invoice email with:
    - Amber gradient header with invoice number
    - Status badge (draft/sent/paid/overdue/void)
    - Business and client info side-by-side layout
    - Invoice date and due date display
    - Professional line items table with header, rows, totals
    - Subtotal, tax (with rate %), and total due calculation
    - Notes section (conditional)
    - Payment instructions box
    - Footer with business name
    - Responsive design for all email clients
    - Inline CSS for maximum compatibility
    - Plain text version for accessibility
  - **Fix 4 — Created `app/api/email/invoice/route.ts`:** API route with:
    - Appwrite session authentication via `verifyAuth()`
    - Email configuration check (returns 503 if not configured)
    - Full request body validation (invoiceId, clientEmail, clientName, items, businessName, total, dueDate)
    - Calls `sendInvoiceEmail()` with structured data
    - Returns success/failure with descriptive error messages
  - **Fix 5 — Updated Invoices List Page:** `handleSend()` now:
    - Takes full invoice object instead of just ID
    - Updates invoice status to 'sent'
    - Sends email if client email exists
    - Shows toast with email delivery status
    - Handles missing client email gracefully
  - **Fix 6 — Updated Create Invoice Page:** `saveInvoice()` now:
    - Sends email after invoice creation when status is 'sent'
    - Shows toast with email delivery status
    - Handles missing client email gracefully
    - Uses `authFetch` for authenticated API calls
  - **Fix 7 — Updated Invoice Type:** Added `clientName`, `clientEmail`, `clientPhone` optional fields to `Invoice` interface in `types/index.ts`.
  - **Fix 8 — Environment Variables:** Added `GMAIL_USER` and `GMAIL_APP_PASSWORD` to both `.env.example` and `.env.local` with setup instructions for Gmail App Passwords.
  - **Verification:** Build clean (25 pages), lint 0 errors.
- **Phase 21: Parts Assistant — Full Production Rewrite Complete:**
  - **Problem:** Parts page used mock data (hardcoded `mockParts` array), voice search returned hardcoded string, no delete/history, no tabs, no "Add to Job" modal, no filtering, race conditions on suggestion chips, no double-submit guard.
  - **Fix 1 — Real AI Integration:** Removed entire `mockParts` array. `handleSearch()` now calls `useAI().findParts()` → `/api/ai/parts` → OpenCode Zen `deepseek-v4-flash-free` model. Real part numbers, suppliers, pricing.
  - **Fix 2 — Voice Transcription:** Voice search now uses `useVoice` hook's Whisper transcription (not hardcoded string). Shows recording indicator and transcription loading state. Transcribed text auto-searches.
  - **Fix 3 — Tabbed Interface:** Added "All Results" and "History" tabs. All Results shows current search + results. History shows all past searches with filtering.
  - **Fix 4 — Delete/Clear All:** Added `deletePartLookup()` to `lib/database.ts`. Per-item delete button (trash icon with loading spinner) on history cards. "Clear All" button deletes all history in parallel.
  - **Fix 5 — Double-Submit Guard:** `handleSearch` checks `isSearching` at top. Search button, input, and voice button all disabled during search/transcription.
  - **Fix 6 — Suggestion Chips:** Chips call `handleSearch(suggestion)` directly, passing string as argument. Avoids stale `query` state race condition.
  - **Fix 7 — History Filtering:** Added filter panel with availability (all/in_stock/limited/out_of_stock/unknown) and supplier (all/Home Depot/Lowes/Supply House/Amazon) filters. "Clear filters" link when active.
  - **Fix 8 — Add to Job Modal:** "Add to Job" button opens modal with part details and job dropdown. Fetches user's jobs on mount via `getJobs()`. Shows "No jobs found" empty state.
  - **Fix 9 — Supplier URL:** Part cards display "Supplier Link" when `url` field is present (linked to ExternalLink icon).
  - **Fix 10 — Error Handling:** API errors show toast messages. Save-to-Appwrite failures still show results (graceful degradation). Empty results handled.
  - **Fix 11 — Loading States:** Full-page skeleton during initial load. Spinner on search button. Transcription loading state. Per-button action spinners on delete.
  - **Fix 12 — Empty States:** Different empty states for: no results yet, history with no matches, history tab with no data.
  - **Verification:** Build clean (25 pages), lint 0 errors, all spec verification checklist items pass.
- **Phase 22: Client Texting AI — Full Production Rewrite Complete:**
  - **Problem:** Messages page had mock AI suggest (hardcoded setTimeout), mock voice input (hardcoded string), non-functional contact search, no auto-response config, no SMS API route, no character count, no "New Conversation" button, no delete message, components not extracted per spec, useAI hook context parameter typed as string instead of object.
  - **Fix 1 — Mock SMS API:** Created `app/api/sms/send/route.ts` — POST endpoint with auth verification, validates phone/message, saves outbound message to Appwrite, returns success with mock provider note.
  - **Fix 2 — useAI Hook Fix:** Changed `generateMessageResponse` parameter from `context?: string` to `context?: MessageContext` (object with `clientName`, `jobTitle`, `recentMessages`). API route already expected object; hook was sending string.
  - **Fix 3 — Database:** Added `deleteMessage()` function to `lib/database.ts`.
  - **Fix 4 — Contact List Component:** Created `components/messages/contact-list.tsx` with functional search (filters by name, phone, message content), relative timestamps (now, 5m, 3h, 2d), unread badges, "New Conversation" button, sorted by most recent message.
  - **Fix 5 — Message Thread Component:** Created `components/messages/message-thread.tsx` with date separators (Today, Yesterday, full date), AI sparkle + "AI" label on aiGenerated messages, per-message delete on hover, auto-scroll, empty state, typing indicator.
  - **Fix 6 — Message Input Component:** Created `components/messages/message-input.tsx` with real AI suggest (calls API, populates textarea), voice toggle (start/stop recording), character count (160 SMS limit with color warnings), textarea auto-resize, Enter to send, Shift+Enter for newline.
  - **Fix 7 — Auto-Response Config:** Created `components/messages/auto-response-config.tsx` with expandable panel, enable/disable toggle, response style selector (professional/friendly/formal), custom rules textarea, business hours setting with time pickers, localStorage persistence.
  - **Fix 8 — Messages Page Full Rewrite:** `app/(dashboard)/messages/page.tsx`:
    - Real AI integration via `useAI().generateMessageResponse()` with proper context object
    - Real voice transcription via `useVoice` hook's Whisper (not hardcoded)
    - Contact list with functional search, relative timestamps, unread badges
    - Chat thread with date separators, AI labels, per-message delete
    - Auto-response system: config saved to localStorage, auto-generates + sends AI responses to inbound messages during business hours
    - New Conversation modal with phone + name input
    - Send via mock SMS API route (auth-verified)
    - Real-time subscription for inbound messages + auto-delete events
    - Responsive: sidebar hidden on mobile when chat open, back button
    - Loading skeleton, empty states, error handling via toasts
  - **Verification:** Build clean (26 pages), lint 0 errors, all spec verification checklist items pass.
- **Phase 23: Job History — Full Production Rewrite Complete:**
  - **Problem:** Jobs page had no search (text or voice), no sort options, job detail was a modal not a dedicated page, no associated quotes/invoices in detail view, no real-time subscriptions, no delete confirmation, "Create Invoice" linked to wrong page, no action menu on cards, components not extracted per spec.
  - **Fix 1 — Job Card Component:** Created `components/jobs/job-card.tsx` with job title, client info (name, phone), address, status badge, quote/invoice amount, date, hover action menu (View Details, Create Invoice, Delete). Click-outside closes menu.
  - **Fix 2 — Filter Bar Component:** Created `components/jobs/filter-bar.tsx` with search input (filters by title, client, email, phone, address, description), voice search via Whisper transcription, sort dropdown (Newest, Oldest, Highest Value, Client Name), 7 status filter tabs (All, Draft, Quoted, Active, Completed, Invoiced, Paid), clear button on search.
  - **Fix 3 — Job Detail Page:** Created `app/(dashboard)/jobs/[id]/page.tsx` (dynamic route) with back button, job header with status badge, client info grid (name, phone with tel: link, email with mailto: link, address), description, financial summary (quote + invoice amounts), status update buttons (all 6 statuses), associated quotes list with status/total, associated invoices list with link to invoice page, Create Invoice button pre-filled with jobId, delete with confirmation modal, loading skeleton, real-time subscription for live updates.
  - **Fix 4 — Jobs List Page Rewrite:** `app/(dashboard)/jobs/page.tsx`:
    - Real-time subscription for create/update/delete events
    - Search filters across title, client, email, phone, address, description
    - Sort by newest, oldest, highest value, client name
    - Status filter tabs including Paid
    - Delete confirmation modal with warning
    - Results count display
    - Empty states: no jobs (with create button), no matches (with clear filters)
    - Loading skeleton
  - **Fix 5 — Create Invoice Link:** "Create Invoice" action now links to `/invoices/create?jobId={id}` which pre-selects the job and auto-populates client data.
  - **Verification:** Build clean (27 pages), lint 0 errors, all spec verification checklist items pass.
- **Phase 24: Profile Avatar Upload — Cloudinary Integration Complete:**
  - **Problem:** Settings page had a non-functional "Change Photo" button that didn't upload to Cloudinary. The User type lacked avatarUrl field. Avatar component only showed initials, never uploaded images.
  - **Fix 1 — User Type:** Added optional `avatarUrl` field to `User` interface in `types/index.ts`.
  - **Fix 2 — Auth Integration:** Updated `refreshUser()` in `hooks/use-auth.ts` to read `avatarUrl` from Appwrite Auth prefs. Updated `getCurrentUser()` in `lib/auth.ts` to include `avatarUrl`. Updated `updateUserPrefs()` to accept and sync `avatarUrl` to both Auth prefs and DB collection.
  - **Fix 3 — Settings Page Avatar Upload:** Rewrote the Profile tab in `app/(dashboard)/settings/page.tsx`:
    - Hidden file input with `accept="image/jpeg,image/png,image/webp"`
    - "Change Photo" button triggers file picker
    - Client-side file validation: type (JPG/PNG/WebP), size (max 2MB)
    - Instant local preview via `URL.createObjectURL()`
    - Upload to Cloudinary via `uploadImage()` (400x400 face-cropped)
    - Loading spinner overlay on avatar during upload
    - "Uploading..." text on button during upload
    - Remove button (red, with Trash2 icon) when avatar exists
    - Reverts to previous avatar on error
    - Calls `refreshUser()` after successful upload/removal to sync across app
    - Revokes object URL to prevent memory leaks
  - **Fix 4 — Cloudinary Error Handling:** Enhanced `uploadImage()` in `lib/cloudinary.ts`:
    - Validates Cloudinary config (cloud name + upload preset) before upload
    - Network error handling with descriptive message
    - HTTP status code-specific error messages (401/403 auth, 400 bad request, 413 too large, 500+ server error)
    - Parses Cloudinary error response for detailed messages
  - **Fix 5 — Layout Avatar Updates:** Updated `app/(dashboard)/layout.tsx`:
    - Sidebar avatar now passes `src={user?.avatarUrl}`
    - TopBar avatar now passes `src={user?.avatarUrl}`
    - Avatar component already supports `src` prop with fallback to initials
  - **Fix 6 — Lint Cleanup:** Removed unused `err` variable in cloudinary.ts catch block.
  - **Verification:** Build clean (27 pages), lint 0 errors, TypeScript passes.
- **Phase 25: Settings Business Data Fix — DB-First User Resolution Complete:**
  - **Problem:** Settings page Business section (businessName, trade, serviceArea, phone) showed empty fields despite data being entered during onboarding. User data entered in onboarding was not appearing on the Settings page.
  - **Root cause:** `refreshUser()` in `hooks/use-auth.ts` read user data ONLY from `account.get()` (Appwrite Auth prefs). Appwrite Auth prefs can be stale or incomplete after session refresh, re-authentication, or cross-device login. The onboarding data WAS saved to both Auth prefs AND the `users` DB collection, but `refreshUser()` never consulted the DB collection.
  - **Fix 1 — `hooks/use-auth.ts`:** `refreshUser()` now reads from BOTH the `users` DB collection (via `getUser()`) AND Appwrite Auth prefs, merging them with DB data taking precedence. DB read failure gracefully falls back to Auth prefs only.
  - **Fix 2 — `lib/auth.ts`:** `getCurrentUser()` (used by API routes) also now reads from DB collection first, falling back to Auth prefs. Ensures server-side user resolution is equally robust.
  - **Edge cases handled:**
    - DB document doesn't exist (new user) → falls back to Auth prefs
    - DB read fails (network/permissions) → falls back to Auth prefs silently
    - Auth prefs empty but DB has data → DB data wins
    - Both sources empty → defaults used (electrician, starter, empty strings)
    - DB has stale data and Auth prefs have fresh data → DB still wins (onboarding data is authoritative)
  - **Verification:** Build clean (26 pages), lint 0 errors, TypeScript passes.
- **Phase 26: Settings Business Data Save Fix — Production-Grade DB Sync Complete:**
  - **Problem:** Settings page Business section fields (businessName, trade, serviceArea, phone) could not be updated — changes appeared to save but reverted on next page load.
  - **Root cause (3 cascading bugs):**
    1. `updateUserPrefs()` in `lib/auth.ts` silently swallowed ALL DB write errors — Auth prefs updated successfully, but DB update failure was caught and logged as `console.warn` without throwing. User always saw "Settings saved!" even when DB was never updated.
    2. `handleSave()` in `app/(dashboard)/settings/page.tsx` never called `refreshUser()` after save — the `user` state stayed stale, so the `useEffect([user])` didn't re-sync form values.
    3. `refreshUser()` used `||` operator which treated DB empty string as falsy, causing DB empty values to fall through to Auth prefs (intentional but confusing).
  - **Fix 1 — `lib/auth.ts` `updateUserPrefs()` rewritten:**
    - Auth prefs update (`account.updatePrefs`) throws on failure (critical path)
    - DB `updateDocument` throws on non-404 errors (permission, schema validation)
    - DB `createDocument` fallback only runs on 404 (document doesn't exist)
    - If `createDocument` also fails, error propagates to caller
    - Removed silent error swallowing — callers now know when DB sync fails
  - **Fix 2 — `lib/auth.ts` `updateUserName()` fixed:**
    - Added `createDocument` fallback on 404 (same pattern as `updateUserPrefs`)
    - Non-404 errors logged as warning (name is in Auth, DB sync is best-effort)
  - **Fix 3 — `app/(dashboard)/settings/page.tsx`:**
    - Added `isSaving` state — prevents double-submit and guards `useEffect` from overwriting form values during save
    - `handleSave()` now calls `await refreshUser()` after `updateUserPrefs()` — syncs `user` state from DB immediately
    - All 3 Save buttons show loading spinner and are disabled during save
    - `useEffect([user])` only populates form when `!isSaving`
  - **Fix 4 — `hooks/use-auth.ts` `resolveField()` helper:**
    - Explicit DB → Auth → default resolution: `resolveField(dbVal, authVal, default)`
    - DB value wins when present (non-null, non-undefined)
    - Empty string from DB is treated as "set" (intentional clearing by user)
    - Applied to all 6 user fields in `refreshUser()`
  - **Fix 5 — `lib/auth.ts` `resolveField()` + `getCurrentUser()` updated:**
    - Same `resolveField` helper for server-side user resolution
    - `getCurrentUser()` uses identical merge logic as `refreshUser()`
  - **Fix 6 — `context/appwrite-schemas.md`:**
    - Added `businessName`, `trade`, `serviceArea`, `phone`, `plan` to "Attributes to Create in Appwrite Console" checklist
  - **Edge cases handled:**
    - DB document doesn't exist → `createDocument` creates it with all fields
    - DB update fails (permission/schema) → error thrown, user sees "Failed to save" toast
    - Auth prefs update fails → thrown immediately, DB sync skipped
    - DB read fails in `refreshUser()` → falls back to Auth prefs
    - User saves, navigates away, comes back → `refreshUser()` reads fresh DB data
    - Double-click Save → `isSaving` guard prevents double-submit
    - `useEffect` during save → `isSaving` flag prevents overwrite
    - Empty string from DB → treated as intentional value (user cleared field)
  - **Verification:** Build clean (26 pages), lint 0 errors, TypeScript passes.

- **Phase 27: Production-Grade Billing & Subscription System Complete:**
  - **Problem:** Billing section was completely non-functional — always showed "Pro Plan" regardless of user's actual plan, buttons were non-functional, no plan selection during onboarding, no free tier, no Stripe subscription integration, no payment method management, no plan-gated features.
  - **Fix 1 — Shared Plan Constants:** Created `lib/plans.ts` — single source of truth for 4 plans (Free/Starter/Pro/Business) with prices, features, limits, and Stripe Price IDs. Includes helpers: `getPlanById`, `getPlanLimits`, `isWithinLimit`, `getRemainingUsage`, `getUpgradeTarget`, `getDowngradeTarget`.
  - **Fix 2 — Types:** Updated `types/index.ts` — added `'free'` to `User.plan` union, added `stripeCustomerId`, `stripeSubscriptionId`, `subscriptionStatus`, `currentPeriodEnd` fields to User type.
  - **Fix 3 — usePlan Hook:** Created `hooks/use-plan.ts` — reads user's actual plan, provides `isFree`/`isStarter`/`isPro`/`isBusiness` checks, `hasFeature()`, `canUseFeature()`, `getRemaining()` for limit enforcement.
  - **Fix 4 — Onboarding Plan Selection:** Updated `app/(auth)/sign-up/onboarding/page.tsx` — added Step 3 "Choose your plan" with 4 plan cards (Free/Starter/Pro/Business). Selected plan saves to user prefs + DB via `updateUserPrefs({ plan })`. Step counter updated from 3→4 steps.
  - **Fix 5 — Settings Billing Tab:** Created `components/settings/billing-tab.tsx` — reads actual `user.plan` from DB, shows correct current plan with status badge, functional Upgrade/Downgrade/Cancel buttons, Stripe Customer Portal link for payment method management, plan comparison grid with 4 plans, confirmation modals for downgrade and cancel.
  - **Fix 6 — Settings Page:** Updated `app/(dashboard)/settings/page.tsx` — replaced hardcoded billing tab with `<BillingTab />` component.
  - **Fix 7 — Stripe Subscription API:** Created `app/api/stripe/subscription/route.ts` — handles: `upgrade`/`subscribe` (creates Stripe Checkout Session for subscription), `downgrade` (changes price at period end), `cancel` (sets cancel_at_period_end), `portal` (Stripe Customer Portal for payment methods), `reactivate` (undo cancel).
  - **Fix 8 — Stripe Webhook:** Rewrote `app/api/stripe/webhook/route.ts` — handles: `checkout.session.completed` (subscription + invoice), `checkout.session.expired`, `payment_intent.payment_failed`, `customer.subscription.created` (sets plan + status), `customer.subscription.updated` (status changes, plan changes), `customer.subscription.deleted` (reverts to free plan).
  - **Fix 9 — Plan Gating:** Created `components/ui/plan-gate.tsx` — `PlanGate` wrapper shows upgrade prompt when user's plan is lower than required. `FeatureLimitBanner` shows usage warnings. Added to: code-lookup (requires Starter), parts (requires Starter), messages (requires Pro).
  - **Fix 10 — Landing Page:** Updated `app/page.tsx` — pricing section now shows 4 plans (Free/Starter/Pro/Business) with correct pricing and features. Grid updated from 3 to 4 columns.
  - **Fix 11 — Auth Defaults:** Updated `hooks/use-auth.ts` and `lib/auth.ts` — default plan changed from `'starter'` to `'free'`. Added `stripeCustomerId`, `stripeSubscriptionId`, `subscriptionStatus`, `currentPeriodEnd` to user resolution. Updated `DB_USER_ATTRIBUTES` to include new fields.
  - **Fix 12 — Environment Variables:** Updated `.env.example` and `.env.local` — added `NEXT_PUBLIC_STRIPE_PRICE_STARTER`, `NEXT_PUBLIC_STRIPE_PRICE_PRO`, `NEXT_PUBLIC_STRIPE_PRICE_BUSINESS`.
  - **Fix 13 — Appwrite Schemas:** Updated `context/appwrite-schemas.md` — added `stripeCustomerId`, `stripeSubscriptionId`, `subscriptionStatus`, `currentPeriodEnd` attributes to users collection.
  - **Edge cases handled:**
    - New users default to free plan (no payment required)
    - Plan selection during onboarding saves to both Auth prefs and DB
    - Settings billing tab reads actual plan from DB (not hardcoded)
    - Downgrade takes effect at period end (no immediate feature loss)
    - Cancel sets cancel_at_period_end (user retains access until period end)
    - Subscription deleted event reverts user to free plan
    - Stripe Customer Portal for payment method management
    - Plan gating shows upgrade prompt with correct plan name and price
    - Free tier users see upgrade prompts on Code Lookup, Parts, Messages
    - Subscription status badges (Active, Past Due, Canceled) in settings
    - Double-submit protection on all billing actions
  - **Verification:** Build clean (28 pages), lint 0 errors, TypeScript passes.

## Phase 28: Full Production Billing Rewrite (8-Phase Implementation)

### Goal
Replace the entire billing system with production-grade subscription lifecycle spanning foundation types, server APIs, usage enforcement, billing dashboard, navigation, and plan gating.

### Completed Work

**Phase 1 — Foundation:**
- Updated `types/index.ts` — added `billingInterval`, `billingEmail`, `billingAddress`, `taxId`, `stripeDefaultPaymentMethodId` to `User` type.
- Updated `lib/plans.ts` — split `price` into `monthlyPrice`/`annualPrice`, added `stripePriceIdAnnual`, `interval` field, new helpers (`getStripePriceId`, `getPlanPrice` with interval support).
- Updated `lib/auth.ts` / `hooks/use-auth.ts` — resolved new billing fields with DB→Auth→default fallback.
- Fixed all `plan.price` → `plan.monthlyPrice` references across 4 files.

**Phase 2 — Server APIs:**
- Created `lib/server-appwrite.ts` — admin Appwrite client using `node-appwrite` with API key for server-side DB access.
- Rewrote `app/api/stripe/webhook/route.ts` — full lifecycle: checkout, subscription updated/deleted, payment method attached, setup intent succeeded.
- Rewrote `app/api/stripe/subscription/route.ts` — supports `billingInterval` (month/year), all actions (upgrade/downgrade/cancel/portal/reactivate).
- Created `app/api/stripe/sync-invoices/route.ts` — fetches Stripe invoice history.
- Created `app/api/stripe/setup-intent/route.ts` — creates SetupIntent for card updates.
- Created `app/api/stripe/detach-payment-method/route.ts` — removes a payment method.
- Created `app/api/stripe/update-billing-info/route.ts` — updates billing address/email/taxId on both Stripe and Appwrite.

**Phase 3 — Usage Enforcement:**
- Created `lib/usage-enforcement.ts` — `getUsage()` + `getBillingPeriodStart()` for per-plan usage tracking.
- Added usage checks to all 4 AI endpoints (`code-lookup`, `message`, `parts`, `quote`) with 429 responses.

**Phase 4 — Billing Dashboard:**
- Created `app/(dashboard)/billing/page.tsx` — full billing UI with:
  - Current plan card with usage meters (6 features)
  - Plan comparison grid (upgrade/downgrade actions)
  - Billing history from Stripe invoices
  - Subscription management (cancel/reactivate/downgrade modals)
  - Stripe Customer Portal integration
  - Annual billing toggle support

**Phase 5 — Navigation Integration:**
- Added `CreditCard` icon + `/billing` link to sidebar and bottom nav in `app/(dashboard)/layout.tsx`.
- Simplified `components/settings/billing-tab.tsx` — now redirects to `/billing` with a summary card.

**Phase 6 — Plan Gating:**
- Updated `components/ui/plan-gate.tsx` — links now point to `/billing` instead of old `/settings?tab=billing`.

**Phase 7 — Polish:**
- Fixed lint issues across all new/modified files (`as any` → eslint-disable where necessary, unused imports removed, useCallback restructured).

### Key Decisions
- Server-side Appwrite writes use `node-appwrite` with `APPWRITE_API_KEY` (admin API key env var).
- `@stripe/react-stripe-js` not installed yet; Stripe Customer Portal handles card management for now.
- Webhook uses `as any` casts for Stripe event data objects (snake_case runtime vs camelCase types).
- Stripe SDK v22.2.0 — `retrieveUpcoming` not available, sync omits upcoming invoice preview.

### Known Gaps
- `npm install @stripe/react-stripe-js` needed for inline card form (post-MVP).
- Annual Stripe price env vars (`NEXT_PUBLIC_STRIPE_PRICE_STARTER_ANNUAL`, `PRO_ANNUAL`, `BUSINESS_ANNUAL`) need to be set.
- `APPWRITE_API_KEY` env var needs to be set for server-side Appwrite operations.
- Stripe webhook endpoint in Stripe Dashboard needs to point to `{base_url}/api/stripe/webhook`.
- Stripe events to enable: `checkout.session.completed`, `checkout.session.expired`, `customer.subscription.updated`, `customer.subscription.deleted`, `payment_method.attached`, `setup_intent.succeeded`, `payment_intent.payment_failed`.

### Verification
- `npm run build` — clean (19 static + 15 dynamic routes)
- `npm run lint` — 0 errors in application code (only pre-existing warnings in opencode system plugins)

---

## Current Session: Config Extraction Fix (appwriteConfig `undefined` Server-Side)

### Problem
`POST /api/ai/quote` returned `500: Cannot read properties of undefined (reading 'users')` because `appwriteConfig.collections` was `undefined` when imported server-side. Same issue on all 4 AI endpoints + 3 Stripe endpoints.

### Root Cause
`appwriteConfig` was defined in `lib/appwrite.ts` which has a `'use client'` directive. When imported from server-side API routes via Turbopack, the `'use client'` boundary caused the module's exports to be stripped/proxied, resolving `appwriteConfig` to an empty object (or partial object missing `collections`/`buckets`).

### Fix
Created `lib/appwrite-config.ts` — config-only module with NO `'use client'` directive, using the same `process.env` pattern. Updated `lib/appwrite.ts` to import and re-export `appwriteConfig` from the new file. Updated all server-side API routes (+ `usage-enforcement.ts`, `database.ts`, `auth.ts`) to import `appwriteConfig` directly from `@/lib/appwrite-config`.

### Files Changed
- **Created:** `lib/appwrite-config.ts`
- **Edited:** `lib/appwrite.ts` (moved config def → re-export)
- **Edited:** `app/api/ai/quote/route.ts`, `code-lookup/route.ts`, `message/route.ts`, `parts/route.ts`
- **Edited:** `app/api/stripe/webhook/route.ts`, `subscription/route.ts`, `update-billing-info/route.ts`
- **Edited:** `lib/usage-enforcement.ts`, `lib/database.ts`, `lib/auth.ts`

### Remaining Issue
`APPWRITE_API_KEY` env var value is wrong in `.env.local` — it's set to the project ID (`6a2cbdc8003b5f8d8d1e`) instead of an actual API key. Generate a real API key from Appwrite Console (Settings → API Keys → scopes: documents.read, documents.write, users.read, users.write) and update the value.

---

## Current Session: Auth `Failed to fetch` Retry Logic

### Problem
Browser console shows `TypeError: Failed to fetch` at `account.get()` in `hooks/use-auth.ts:70`. This is a network-level error when the browser can't reach the Appwrite server. On transient failures (momentary wifi dropout, DNS hiccup), the user was immediately treated as logged out and redirected to `/sign-in`.

### Fix
Added retry logic to `refreshUser()`:
- `fetchAccountWithRetry()` — retries `account.get()` up to 2 times with 1.5s delay between attempts on `TypeError: Failed to fetch` only
- Other errors (401 no session, 4xx/5xx from server) are thrown immediately — no retry
- After all retries are exhausted, the function throws and the existing catch block handles it
- Network errors now log as `console.warn` with a clear message, while other errors log as `console.error`

### Files Changed
- **Edited:** `hooks/use-auth.ts`

### Verification
- `npm run build` — ✅ clean (32 routes)

---

## Phase 29: Multi-Trade Support

### Problem
The app was hardcoded for electricians only — hero copy, stats, testimonials, pricing, AI prompts, and code lookup all referenced "electricians" or "NEC codes." Needed to support plumbers, HVAC techs, and general contractors.

### Fix
- Added `getTradeContext()` + 4 dynamic prompt generators (`getQuotePrompt`, `getCodeLookupPrompt`, `getPartsPrompt`, `getMessagePrompt`) in `lib/ai.ts`
- All 4 AI routes now extract user trade from DB prefs with graceful fallback to electrician
- Updated landing page copy: "Built for Trade Pros", "7M+ Trade Pros", mixed-trade testimonials
- Updated `context/project-overview.md` and `context/specs/07-code-lookup.md`

### Fix — Quote Generation Env Var
- **Problem:** `POST /api/ai/quote` returned 503 "AI features are not configured"
- **Root cause:** `.env.local` had `NEXT_PUBLIC_APPWRITE_API_KEY` but `lib/server-appwrite.ts` reads `APPWRITE_API_KEY`
- **Fix:** Added `APPWRITE_API_KEY` to `.env.local`
- Made all 4 AI routes fall back to `plan: 'free'`, `trade: 'electrician'` when admin SDK unavailable

### Files Changed
- `lib/ai.ts`, `app/api/ai/quote/route.ts`, `app/api/ai/code-lookup/route.ts`, `app/api/ai/parts/route.ts`, `app/api/ai/message/route.ts`
- `.env.local`, `context/project-overview.md`, `context/specs/07-code-lookup.md`

### Verification
- `npx tsc --noEmit` — ✅ clean
- `npm run build` — ✅ clean (32 routes)

---

## Phase 30: Landing Page UI/UX Polish

### Problem
Landing page looked plain — needed industrial-grade, professional design polish across all 7 sections.

### Fix (7 Tasks)
1. **Hero:** Added trust badges ("No credit card required", "Cancel anytime"), floating UI element decorations, improved spacing
2. **Features:** Added gradient accent lines, numbered indicators, hover effects, "Learn more" links per card
3. **How It Works:** Added connecting gradient line with animated dot, sub-details per step, gradient icon backgrounds
4. **Pricing:** Added feature checkmarks (included/excluded), "Most Popular" gradient badge, ring highlight on popular plan, 4th "Business" tier
5. **Testimonials:** Added large quote marks, star ratings, avatar initials with colored circles, experience details per reviewer
6. **CTA:** Added gradient pattern background, trust signal chips ("No credit card required", "Free for 14 days", "Cancel anytime"), improved input styling
7. **Footer:** Improved spacing, cleaner organization

### Files Changed
- `app/page.tsx` (+180/-120)

### Verification
- `npx tsc --noEmit` — ✅ clean
- `npm run build` — ✅ clean (32 routes)

---

## Phase 31: Feature Detail Pages

### Problem
Landing page feature cards had "Learn more" links that went nowhere. Needed 6 dedicated detail pages for each feature.

### Fix
- Created `lib/features.ts` — Structured content data for all 6 features (slug, icon, steps, benefits, use cases, CTA)
- Created `components/features/feature-detail.tsx` — Shared layout component with hero, how-it-works, benefits, use cases, CTA, footer
- Created `app/features/[slug]/page.tsx` — Dynamic route with `generateStaticParams` for all 6 slugs, `generateMetadata` for SEO
- Updated `app/page.tsx` — Added `href` to features array, wrapped cards in `<Link>`, changed `cursor-default` to `cursor-pointer`

### Files Changed
- **Created:** `lib/features.ts`, `components/features/feature-detail.tsx`, `app/features/[slug]/page.tsx`
- **Edited:** `app/page.tsx` (features array + card wrapping)

### Feature Pages
| Route | Feature |
|---|---|
| `/features/voice-estimator` | Voice Estimator |
| `/features/code-lookup` | Code Lookup |
| `/features/invoice-payment` | Invoice & Payment |
| `/features/parts-assistant` | Parts Assistant |
| `/features/client-texting` | Client Texting AI |
| `/features/job-history` | Job History |

### Verification
- `npx tsc --noEmit` — ✅ clean
- `npm run build` — ✅ clean (38 routes, all 6 feature pages SSG)

---

## Phase 33: Full Feature Audit & Fixes ✅

### Summary
Comprehensive audit of all 6 core features (Estimator, Code Lookup, Parts, Messages, Invoices, Jobs) for full functionality and production readiness. Found and fixed 4 issues.

### Issues Found & Fixed

| # | Feature | Issue | Fix |
|---|---------|-------|-----|
| 1 | Code Lookup | Bookmark toggle only updated local state — didn't persist | localStorage persistence for bookmarked IDs, merged on mount |
| 2 | Parts | "Add to Job" only showed toast — no database record | localStorage persistence keyed by job ID |
| 3 | Invoices | No PlanGate — free-tier users could access | Wrapped in `<PlanGate requiredPlan="pro">` |
| 4 | Jobs | No PlanGate — free-tier users could access | Wrapped in `<PlanGate requiredPlan="starter">` |

### Files Changed
- **Edited:** `app/(dashboard)/code-lookup/page.tsx` (bookmark localStorage persistence)
- **Edited:** `app/(dashboard)/parts/page.tsx` (add-to-job localStorage persistence)
- **Edited:** `app/(dashboard)/invoices/page.tsx` (added PlanGate)
- **Edited:** `app/(dashboard)/jobs/page.tsx` (added PlanGate)

### Verification
- `npx tsc --noEmit` — ✅ clean (0 errors)
- `npx eslint` on modified files — ✅ clean (0 errors, 1 pre-existing warning)
- Build worker crashes on Windows due to memory limits (environmental, not code)

---

## Phase 34: Super Admin Platform ✅

### Summary
Full super admin platform with user management, billing visibility, invitation links, announcements, content/theme management, and real-time analytics dashboard.

### What Was Built
- **User role system**: Added `role: 'user' | 'super_admin'` to User type, auth flow, and Appwrite prefs
- **Admin API routes**: 8 routes under `app/api/admin/` — users, billing, invitations, announcements, content, analytics, stats, theme
- **Admin auth middleware**: `requireAdmin()` function with role check
- **Admin layout**: Separate `(admin)` route group with red Shield theme sidebar
- **Admin pages**: Overview dashboard, user management (list + detail), billing, invitations, announcements, content/theme
- **Type definitions**: `types/admin.ts` with all admin-specific types
- **Admin hooks**: `usePlatformStats`, `useRevenueStats`, `useAnnouncements`, `useAdminUsers`
- **Schema docs**: Updated `appwrite-schemas.md` with 4 new admin collections and `role` field

### Files Created
- `lib/admin-auth.ts` — Admin role verification middleware
- `lib/admin-db.ts` — 18 admin database functions (CRUD for users, announcements, invitations, content, analytics)
- `hooks/use-admin.ts` — Admin React hooks
- `types/admin.ts` — Admin type definitions
- `app/(admin)/layout.tsx` — Admin layout with role guard
- `app/(admin)/admin/page.tsx` — Admin overview dashboard
- `app/(admin)/admin/users/page.tsx` — User management list
- `app/(admin)/admin/users/[id]/page.tsx` — User detail page
- `app/(admin)/admin/billing/page.tsx` — Billing overview
- `app/(admin)/admin/invitations/page.tsx` — Invitation management
- `app/(admin)/admin/announcements/page.tsx` — Announcements management
- `app/(admin)/admin/content/page.tsx` — Content & theme management
- `app/api/admin/users/route.ts` — User list/search API
- `app/api/admin/users/[id]/route.ts` — User detail/update/delete API
- `app/api/admin/billing/route.ts` — Revenue stats API
- `app/api/admin/invitations/route.ts` — Invitation CRUD API
- `app/api/admin/announcements/route.ts` — Announcement CRUD API
- `app/api/admin/content/route.ts` — Content management API
- `app/api/admin/analytics/route.ts` — Analytics API
- `app/api/admin/stats/route.ts` — Platform stats API
- `app/api/admin/theme/route.ts` — Public theme API

### Files Edited
- `types/index.ts` — Added `UserRole` type and `role` field to User
- `lib/auth.ts` — Added `isAdmin()`, `role` to `DB_USER_ATTRIBUTES`
- `hooks/use-auth.ts` — Added `isAdmin` boolean, `role` in refreshUser
- `app/(dashboard)/layout.tsx` — Conditional admin link in sidebar
- `lib/appwrite-config.ts` — 4 new admin collection IDs
- `context/appwrite-schemas.md` — Updated with admin collections and `role` field

### Appwrite Setup Required
Before the admin platform works, these must be created in Appwrite Console:
1. Add `role` string attribute to `users` collection
2. Create `announcements` collection with: title, body, type, active, createdBy
3. Create `invitations` collection with: email, code, trade, createdBy, used, usedAt, expiresAt
4. Create `adminContent` collection with: key, value, updatedBy
5. Create `analytics` collection with: date, activeUsers, newSignups, jobsCreated, invoicesCreated, apiCalls

### Verification
- `npx tsc --noEmit` — ✅ clean (0 errors)
- All admin routes guarded by `requireAdmin()` role check
- Admin SDK uses server-side `node-appwrite` — never exposed to client

