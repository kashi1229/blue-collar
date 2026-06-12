# Build Plan — Blue-Collar AI

## Unit 01: Global Layout, Theme System, and UI Component Library
**Dependencies:** None
**What it builds:** Tailwind config with design tokens, globals.css theme, reusable UI primitives (Button, Card, Input, Badge, Modal, Avatar, Skeleton), layout shell with navbar and sidebar, responsive mobile nav.
**Spec:** `01-layout-theme-components.md`

## Unit 02: Appwrite + Cloudinary Backend Config
**Dependencies:** Unit 01
**What it builds:** Appwrite client config, auth helpers, Cloudinary upload utils, database helper functions, environment type definitions.
**Spec:** `02-backend-config.md`

## Unit 03: Landing / Marketing Page
**Dependencies:** Unit 01
**What it builds:** Hero section, feature grid, pricing section, testimonials, CTA footer, scroll animations with Framer Motion.
**Spec:** `03-landing-page.md`

## Unit 04: Authentication (Sign-In, Sign-Up, Onboarding)
**Dependencies:** Units 01, 02
**What it builds:** Sign-in page, sign-up page, onboarding flow (trade selection, business info), auth API routes, protected route middleware.
**Spec:** `04-authentication.md`

## Unit 05: Dashboard Layout with Sidebar Navigation
**Dependencies:** Units 01, 02, 04
**What it builds:** Sidebar nav (desktop), bottom nav (mobile), top bar with search/notifications/avatar, dashboard layout wrapper, redirect if unauthenticated.
**Spec:** `05-dashboard-layout.md`

## Unit 06: Voice Estimator Feature
**Dependencies:** Units 01, 02, 05
**What it builds:** Voice recording UI with waveform, audio level indicator, transcription pipeline, AI quote generation, line item editor, PDF preview/download, quote save to Appwrite.
**Spec:** `06-voice-estimator.md`

## Unit 07: Code Lookup Feature
**Dependencies:** Units 01, 02, 05
**What it builds:** Search input with voice toggle, AI code lookup API, result display with NEC reference, search history, bookmark/favorite lookups.
**Spec:** `07-code-lookup.md`

## Unit 08: Invoice & Payment Feature
**Dependencies:** Units 01, 02, 05, 06
**What it builds:** Invoice list view, create invoice from quote, invoice detail view, Stripe checkout integration, payment status tracking, invoice PDF generation.
**Spec:** `08-invoice-payment.md`

## Unit 09: Parts Assistant Feature
**Dependencies:** Units 01, 02, 05
**What it builds:** Parts search UI, AI parts identification, supplier availability display, parts history, save parts to job.
**Spec:** `09-parts-assistant.md`

## Unit 10: Client Texting AI Feature
**Dependencies:** Units 01, 02, 05
**What it builds:** Message thread view, AI auto-response generation, conversation history, auto-response configuration, mock SMS sending.
**Spec:** `10-client-messaging.md`

## Unit 11: Job History Log Feature
**Dependencies:** Units 01, 02, 05
**What it builds:** Job list with filters/search, job detail view, voice search for jobs, job status management, export job data.
**Spec:** `11-job-history.md`

## Unit 12: Settings & Profile Pages
**Dependencies:** Units 01, 02, 04
**What it builds:** Profile editing, business info, plan management, notification preferences, Cloudinary avatar upload, account deletion.
**Spec:** `12-settings-profile.md`

## Unit 13: Final Polish, Animations, and Verification
**Dependencies:** All previous units
**What it builds:** Scroll animations on all pages, page transitions, loading states, error boundaries, final responsive audit, accessibility check.
**Spec:** `13-final-polish.md`
