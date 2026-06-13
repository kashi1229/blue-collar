# Progress Tracker

Update this file after every meaningful implementation change.

## Current Phase

- Phase 5: Real Appwrite Data Wiring Complete ✅

## Current Goal

- All 13 units implemented, Appwrite auth + data wired, build passes, lint clean

## Completed

- All 13 spec files created in context/specs/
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

## Verification

- `npm run build` — ✅ passes clean (24 pages generated)
- `npm run lint` — ✅ 0 errors, 23 warnings (unused imports + React Hook Form compat)
- TypeScript — ✅ no type errors
- All routes: landing, auth (3), dashboard, estimator, code-lookup, invoices (2), parts, messages, jobs, settings, API routes (8)

## Next Up

- Wire real OpenAI API calls (replace mock AI responses in API routes)
- Wire real Stripe integration (replace mock Stripe checkout)
- Wire Cloudinary file uploads (avatars, PDFs)

## Open Questions

- None yet.

## Architecture Decisions

- Next.js 16 App Router with Tailwind CSS 4
- Appwrite Cloud for auth + database + storage
- OpenAI API for voice transcription and AI features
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
- Fixed onboarding redirect: after completing onboarding, user is redirected to `/sign-in` instead of `/dashboard`.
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
