# Plan: Feature Detail Pages

## Summary
Build 6 feature detail pages for the landing page. When a user clicks a feature card's "Learn more" link, they navigate to a dedicated page (`/features/[slug]`) with rich content: hero, how-it-works steps, key benefits, use cases, and CTA. Each page follows the same layout template with feature-specific content.

## User Story
As a landing page visitor,
I want to click "Learn more" on a feature card and see a detailed page about that feature,
So that I can understand the full value before signing up.

## Problem → Solution
Currently the 6 feature cards on the landing page have "Learn more" links that go nowhere. → Each card links to a rich detail page under `/features/[slug]` with consistent layout and feature-specific content.

## Metadata
- **Complexity**: Medium
- **Source PRD**: N/A (free-form)
- **Estimated Files**: 9 (1 shared layout + 6 page files + 1 data file + landing page edit)

---

## UX Design

### Before
```
Landing page → Feature card → "Learn more" → (nothing happens)
```

### After
```
Landing page → Feature card → "Learn more" → /features/voice-estimator
                                                    ↓
                                            [Feature Hero]
                                            [How It Works - 3 steps]
                                            [Key Benefits - 3 cards]
                                            [Use Cases]
                                            [CTA - Start Free Trial]
                                            [Back to Features link]
```

### Interaction Changes
| Touchpoint | Before | After | Notes |
|---|---|---|---|
| Feature card "Learn more" | No link (`cursor-default`) | Links to `/features/[slug]` | Cards become clickable |
| Feature detail page | N/A | New page with back nav, rich content, CTA | Consistent across all 6 |

---

## Mandatory Reading

| Priority | File | Lines | Why |
|---|---|---|---|
| P0 | `app/page.tsx` | 222-311 | Features section — card structure, `features` array, current "Learn more" markup |
| P0 | `app/(dashboard)/jobs/[id]/page.tsx` | 1-50 | Existing detail page pattern — back button, Card layout, loading skeleton |
| P1 | `components/ui/card.tsx` | all | Card component API (variant, padding) |
| P1 | `components/ui/button.tsx` | all | Button component API (variant, size, isLoading) |
| P1 | `components/ui/badge.tsx` | all | Badge component API |
| P1 | `components/ui/scroll-animate.tsx` | all | ScrollAnimate component for entrance animations |
| P2 | `app/layout.tsx` | all | Root layout — these pages render outside dashboard layout |
| P2 | `app/globals.css` | 1-46 | Theme tokens (brand, neutral, success, etc.) |
| P2 | `lib/utils.ts` | all | cn() utility |

---

## Patterns to Mirror

### NAMING_CONVENTION
```tsx
// SOURCE: app/(dashboard)/jobs/[id]/page.tsx:23
export default function JobDetailPage() {
```
Each page uses `export default function FeatureNamePage()` — PascalCase, descriptive.

### DETAIL_PAGE_BACK_BUTTON
```tsx
// SOURCE: app/(dashboard)/jobs/[id]/page.tsx:128-134
<button
  onClick={() => router.push('/jobs')}
  className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors"
>
  <ArrowLeft className="h-4 w-4" />
  Back to Jobs
</button>
```

### CARD_WITH_ICON
```tsx
// SOURCE: app/page.tsx:287-289
<div className="h-12 w-12 rounded-xl bg-gradient-to-br from-brand-500/10 to-brand-500/5 flex items-center justify-center">
  <feature.icon className="h-6 w-6 text-brand-500" />
</div>
```

### SCROLL_ANIMATE_USAGE
```tsx
// SOURCE: app/page.tsx:265-277
<ScrollAnimate>
  <div className="text-center mb-16">
    <Badge className="mb-4">Features</Badge>
    <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">...</h2>
  </div>
</ScrollAnimate>
```

### LOADING_SKELETON
```tsx
// SOURCE: app/(dashboard)/jobs/[id]/page.tsx:113-121
<div className="space-y-6">
  <div className="h-8 w-32 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
  <div className="h-40 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
</div>
```

---

## Files to Change

| File | Action | Justification |
|---|---|---|
| `lib/features.ts` | CREATE | Feature content data (6 features with all text, steps, benefits) |
| `components/features/feature-detail.tsx` | CREATE | Shared layout component for all feature detail pages |
| `app/features/[slug]/page.tsx` | CREATE | Dynamic route page — loads feature data by slug |
| `app/page.tsx` | UPDATE | Add `href` to features array, wrap cards in `<Link>`, change `cursor-default` to `cursor-pointer` |

## NOT Building
- No new UI components (using existing Card, Button, Badge, ScrollAnimate)
- No API routes (purely static content pages)
- No auth required (public marketing pages)
- No CMS integration (hardcoded content in `lib/features.ts`)
- No image/media assets (icon-only design, matching existing pattern)

---

## Step-by-Step Tasks

### Task 1: Create Feature Content Data
- **ACTION**: Create `lib/features.ts` with structured data for all 6 features
- **IMPLEMENT**: Export a `features` array and a `getFeatureBySlug(slug: string)` helper. Each feature object contains:
  ```ts
  {
    slug: string;           // e.g. 'voice-estimator'
    icon: LucideIcon;       // from lucide-react
    number: string;         // '01'-'06'
    title: string;          // 'Voice Estimator'
    tagline: string;        // one-liner from landing page
    description: string;    // 2-3 sentence detailed description
    heroGradient: string;   // Tailwind gradient class for hero bg
    steps: Array<{
      number: string;
      title: string;
      description: string;
      icon: LucideIcon;
    }>;                     // 3 how-it-works steps per feature
    benefits: Array<{
      title: string;
      description: string;
      icon: LucideIcon;
    }>;                     // 3 key benefits
    useCases: string[];     // 3-4 real-world use case bullets
    ctaTitle: string;       // CTA heading
    ctaDescription: string; // CTA subtext
  }
  ```
- **MIRROR**: Follow `app/page.tsx:222-258` for feature titles/descriptions (reuse same copy)
- **IMPORTS**: `LucideIcon` from `lucide-react`
- **GOTCHA**: Use `lucide-react` icons that are already imported in `app/page.tsx` (Mic, Search, FileText, Package, MessageSquare, Clock, plus new ones for steps/benefits like CheckCircle2, ArrowRight, Zap, DollarSign, Shield, etc.)
- **VALIDATE**: `npx tsc --noEmit` passes

### Task 2: Create Shared Feature Detail Layout Component
- **ACTION**: Create `components/features/feature-detail.tsx`
- **IMPLEMENT**: A client component that takes a feature data object as props and renders the full page layout:
  - **Hero section**: Dark gradient background (matching landing hero pattern from `app/page.tsx:128-137`), large icon, title, tagline, description, "Start Free Trial" CTA button + "Back to Features" link
  - **How It Works section**: 3 numbered steps in a grid, each with icon in gradient circle, title, description. Matching `app/page.tsx:340-387` pattern (connecting line optional — keep it simple with just grid)
  - **Benefits section**: 3 cards in a grid, each with icon, title, description. Use Card component with hover effects
  - **Use Cases section**: Simple list with CheckCircle2 bullets
  - **CTA section**: Gradient background with "Ready to get started?" + sign-up button. Matching `app/page.tsx:616-667` pattern
- **MIRROR**: Use `ScrollAnimate` for each section entrance. Use `Badge` for section labels. Use `Button` for CTAs. Use `Card` for benefit cards. Dark hero bg matches `app/page.tsx:130-137`.
- **IMPORTS**: `Link` from `next/link`, `Button` from `@/components/ui/button`, `Card` from `@/components/ui/card`, `Badge` from `@/components/ui/badge`, `ScrollAnimate` from `@/components/ui/scroll-animate`, `ArrowLeft`, `ArrowRight`, `CheckCircle2` from `lucide-react`, `cn` from `@/lib/utils`
- **GOTCHA**: This is a `'use client'` component because it uses framer-motion via ScrollAnimate. No useState needed — purely presentational.
- **VALIDATE**: Component renders without errors, TypeScript clean

### Task 3: Create Dynamic Route Page
- **ACTION**: Create `app/features/[slug]/page.tsx`
- **IMPLEMENT**: 
  - `generateStaticParams()` returns all 6 slugs for static generation
  - `generateMetadata()` returns dynamic title/description per feature
  - Default export reads `params.slug`, calls `getFeatureBySlug()`, renders `<FeatureDetail feature={feature} />`
  - If slug not found, call `notFound()` from `next/navigation`
  - Wrap in minimal layout (no dashboard sidebar — just the root layout with navbar/footer would be ideal, but since the root layout has no navbar/footer and the landing page embeds them inline, render a simple standalone page with back-to-home link)
- **MIRROR**: Follow `app/(dashboard)/jobs/[id]/page.tsx` for params pattern. Follow `app/not-found.tsx` for not-found handling.
- **IMPORTS**: `notFound` from `next/navigation`, `Metadata` from `next`, `getFeatureBySlug` from `@/lib/features`, `FeatureDetail` from `@/components/features/feature-detail`
- **GOTCHA**: These pages are NOT inside `(dashboard)` group — they're public marketing pages. No auth guard, no sidebar. Just the root layout.
- **GOTCHA**: `generateStaticParams` must return `{ slug: string }[]` — static generation for all 6 pages
- **VALIDATE**: `npm run build` generates all 6 `/features/*` routes

### Task 4: Update Landing Page Feature Cards
- **ACTION**: Edit `app/page.tsx` — add `href` to features array, wrap cards in Link
- **IMPLEMENT**:
  1. Add `href` field to the `features` array (lines 222-258):
     - `'voice-estimator'`, `'code-lookup'`, `'invoice-payment'`, `'parts-assistant'`, `'client-texting'`, `'job-history'`
  2. In the Features component (lines 279-308), wrap each `<Card>` in a `<Link href={feature.href}>` 
  3. Change `cursor-default` to `cursor-pointer` on the Card (line 282)
  4. Make the entire card clickable (the "Learn more" link becomes redundant but keep it for visual consistency)
- **MIRROR**: Follow the existing Link patterns in `app/page.tsx:168-170` (hero CTA) and `app/page.tsx:514-522` (pricing CTA)
- **IMPORTS**: `Link` is already imported at line 4
- **GOTCHA**: Don't break the existing card layout — the Link should be a transparent wrapper, not add extra styling. Use `<Link>` wrapping the `<Card>` directly.
- **VALIDATE**: Landing page builds, cards are clickable, "Learn more" still visible

### Task 5: Validate All Pages
- **ACTION**: Run type check, lint, and build
- **IMPLEMENT**: Run all validation commands and fix any issues
- **VALIDATE**: 
  - `npx tsc --noEmit` — zero errors
  - `npm run build` — all 6 `/features/*` routes generated + landing page
  - Manual: click each feature card on landing page → navigates to correct detail page
  - Manual: back button returns to landing page
  - Manual: dark mode works on detail pages
  - Manual: mobile responsive

---

## Feature Content Specifications

### 1. Voice Estimator (`voice-estimator`)
- **Icon**: Mic
- **Tagline**: "Describe a job out loud. AI generates a professional quote with line items in seconds."
- **Steps**: Tap Mic → Speak Job → Review & Send Quote
- **Benefits**: Save 2-3 hours daily, Works in any trade, Professional quotes every time
- **Use Cases**: On-site quoting after inspection, Quick estimates for walk-throughs, After-hours quote generation

### 2. Code Lookup (`code-lookup`)
- **Icon**: Search
- **Tagline**: "Ask any building code question. Get instant NEC answers with section references."
- **Steps**: Ask Question → AI Searches Codes → Get Answer with References
- **Benefits**: Instant answers, NEC + IPC + IMC covered, Confidence scores
- **Use Cases**: On-site code verification, Inspector discussions, Permit applications

### 3. Invoice & Payment (`invoice-payment`)
- **Icon**: FileText
- **Tagline**: "Auto-generate invoices from completed jobs. Collect payments via Stripe."
- **Steps**: Select Job → Auto-Fill Invoice → Send & Get Paid
- **Benefits**: Automatic line items from quotes, Stripe checkout, Real-time tracking
- **Use Cases**: End-of-day invoicing, Partial progress billing, Recurring service invoices

### 4. Parts Assistant (`parts-assistant`)
- **Icon**: Package
- **Tagline**: "Describe what you need. AI finds exact part numbers and supplier availability."
- **Steps**: Describe Part → AI Finds Match → Add to Job
- **Benefits**: Exact part numbers, Supplier pricing, Availability check
- **Use Cases**: Emergency part lookup, Supplier comparison, Material list generation

### 5. Client Texting AI (`client-texting`)
- **Icon**: MessageSquare
- **Tagline**: "Auto-respond to client texts while you're on the job. Never miss a lead."
- **Steps**: Client Texts → AI Drafts Response → Review & Send
- **Benefits**: Always respond fast, Professional tone, Works while you work
- **Use Cases**: During job sites, After hours, Appointment confirmations

### 6. Job History (`job-history`)
- **Icon**: Clock
- **Tagline**: "Every job, every client, searchable by voice. Your entire business in one place."
- **Steps**: Jobs Auto-Log → Search Anytime → Full Business View
- **Benefits**: Automatic logging, Voice search, Client history
- **Use Cases**: Follow-up scheduling, Revenue tracking, Client callbacks

---

## Validation Commands

### Static Analysis
```bash
npx tsc --noEmit
```
EXPECT: Zero type errors

### Build
```bash
npm run build
```
EXPECT: All 6 `/features/*` routes generated, landing page builds clean

### Manual Validation
- [ ] Landing page: all 6 feature cards are clickable
- [ ] Each card navigates to correct `/features/[slug]` page
- [ ] Detail pages show hero, steps, benefits, use cases, CTA
- [ ] "Back to Features" scrolls to `#features` on landing page (or navigates to `/`)
- [ ] Dark mode renders correctly on all detail pages
- [ ] Mobile responsive on all detail pages
- [ ] "Start Free Trial" CTA links to `/sign-up`

---

## Acceptance Criteria
- [ ] All 6 feature detail pages created and accessible
- [ ] Shared layout component used by all pages (no duplicated layout code)
- [ ] Landing page feature cards link to detail pages
- [ ] All validation commands pass
- [ ] No type errors
- [ ] No lint errors
- [ ] Dark mode works
- [ ] Mobile responsive

## Completion Checklist
- [ ] Code follows discovered patterns (Card, Button, Badge, ScrollAnimate usage)
- [ ] Error handling matches codebase style (notFound for bad slugs)
- [ ] No hardcoded values (all content in `lib/features.ts`)
- [ ] No unnecessary scope additions
- [ ] Self-contained — no questions needed during implementation

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Feature content too generic | Medium | Low | Content spec above provides concrete copy per feature |
| Static generation fails | Low | High | `generateStaticParams` returns all 6 slugs — straightforward |
| Landing page card wrapping breaks layout | Low | Medium | Link wraps Card directly, no extra divs |

## Notes
- These are public marketing pages — no auth required, no dashboard layout
- Content is hardcoded in `lib/features.ts` (no CMS needed for 6 pages)
- All 6 pages share the same `FeatureDetail` component — only the data differs
- The `features` array in `lib/features.ts` mirrors the `features` array in `app/page.tsx` but with expanded content
