# Plan: Multi-Trade Support (All Worker Types)

## Summary
Expand Blue-Collar AI from electrician-only to support all trade professionals (plumbers, HVAC technicians, general contractors, and more). This involves making AI prompts trade-aware, updating UI copy to be inclusive, adding trade-specific code references, and ensuring the entire app experience adapts to the selected trade.

## User Story
As a trade professional (plumber, HVAC tech, electrician, or general contractor),
I want the app to understand my specific trade and provide relevant codes, parts, and pricing,
So that I get accurate, professional results tailored to my work.

## Problem → Solution
**Current state**: App is hardcoded for electricians — AI prompts reference NEC codes, electrical parts, and electrical pricing. Landing page says "Built for Electricians" and testimonials are all electricians.

**Desired state**: App dynamically adapts to the user's selected trade — AI prompts use trade-specific codes (NEC, IPC, IMC), parts databases, and pricing. Landing page and UI copy are trade-agnostic or dynamically personalized.

## Metadata
- **Complexity**: XL
- **Source PRD**: N/A (standalone feature request)
- **PRD Phase**: N/A
- **Estimated Files**: 25-30 files

---

## UX Design

### Before
```
┌─────────────────────────────────────┐
│  Landing Page: "Built for           │
│  Electricians"                      │
│  Stats: "7M+ Electricians"          │
│  Testimonials: All electricians     │
│                                     │
│  Onboarding: Trade selection exists │
│  but AI always responds with        │
│  electrical content                 │
└─────────────────────────────────────┘
```

### After
```
┌─────────────────────────────────────┐
│  Landing Page: "Built for Trade     │
│  Professionals"                     │
│  Stats: "7M+ Trade Pros"            │
│  Testimonials: Mixed trades         │
│                                     │
│  Onboarding: Trade selection        │
│  AI adapts prompts based on trade:  │
│  - Electrician → NEC codes          │
│  - Plumber → IPC/UPC codes          │
│  - HVAC → IMC/UMC codes             │
│  - General → All applicable codes   │
└─────────────────────────────────────┘
```

### Interaction Changes
| Touchpoint | Before | After | Notes |
|---|---|---|---|
| Landing page hero | "Built for Electricians" badge | "Built for Trade Pros" badge | Dynamic or generic |
| Landing page stats | "7M+ Electricians" | "7M+ Trade Pros" | Update stat |
| Landing page testimonials | All electricians | Mixed trades | Add plumber, HVAC testimonials |
| Code Lookup | NEC-only prompts | Trade-specific codes | IPC, IMC, NEC based on user trade |
| Parts Assistant | Electrical parts only | Trade-specific parts | Plumbing, HVAC, electrical parts |
| Voice Estimator | Electrical pricing | Trade-specific pricing | Labor rates vary by trade |
| Client Messaging | Electrician context | Trade-aware context | "Plumbing business" vs "Electrical" |
| Pricing page | "solo electricians" | "solo trade pros" | Generic copy |
| CTA section | "500+ electricians" | "500+ trade pros" | Generic copy |

---

## Mandatory Reading

Files that MUST be read before implementing:

| Priority | File | Lines | Why |
|---|---|---|---|
| P0 (critical) | `lib/ai.ts` | 50-162 | AI prompt templates — all hardcoded for electrician |
| P0 (critical) | `types/index.ts` | 1-25 | User type already has trade field |
| P0 (critical) | `app/(auth)/sign-up/onboarding/page.tsx` | 19-24 | Trade selection already exists |
| P1 (important) | `app/page.tsx` | 145-148, 180-191, 471-490 | Landing page electrician-specific copy |
| P1 (important) | `context/project-overview.md` | 1-78 | Project definition — all electrician references |
| P2 (reference) | `context/specs/07-code-lookup.md` | 47-53 | Code lookup spec mentions NEC-focused prompt |
| P2 (reference) | `context/specs/06-voice-estimator.md` | 1-101 | Estimator spec |

---

## Patterns to Mirror

### NAMING_CONVENTION
```typescript
// SOURCE: types/index.ts:6
trade: 'electrician' | 'plumber' | 'hvac' | 'general';
```
Trade IDs are lowercase strings in a union type. New trades follow same pattern.

### AI_PROMPT_PATTERN
```typescript
// SOURCE: lib/ai.ts:50-84
const QUOTE_SYSTEM_PROMPT = `You are an expert electrician's assistant...`;
// Prompts are const strings with trade-specific context baked in.
// NEW: Make prompts dynamic by injecting trade context.
```

### API_AUTH_PATTERN
```typescript
// SOURCE: app/api/ai/code-lookup/route.ts:11-13
const { user, error } = await verifyAuth(request);
if (error || !user) return error!;
// Then fetch user doc to get trade:
const userDoc = await db.getDocument(...) as any;
const trade = (userDoc?.trade as string) || 'electrician';
```

### TRADE_SELECTION_PATTERN
```typescript
// SOURCE: app/(auth)/sign-up/onboarding/page.tsx:19-24
const trades = [
  { id: 'electrician', name: 'Electrician', icon: Zap, description: '...' },
  { id: 'plumber', name: 'Plumber', icon: Wrench, description: '...' },
  { id: 'hvac', name: 'HVAC', icon: Thermometer, description: '...' },
  { id: 'general', name: 'General Contractor', icon: HardHat, description: '...' },
] as const;
```

---

## Files to Change

| File | Action | Justification |
|---|---|---|
| `lib/ai.ts` | UPDATE | Make all 4 AI prompts trade-aware with dynamic system prompts |
| `app/page.tsx` | UPDATE | Update landing page copy to be trade-agnostic |
| `app/api/ai/code-lookup/route.ts` | UPDATE | Pass user trade to AI lookup function |
| `app/api/ai/quote/route.ts` | UPDATE | Pass user trade to AI quote function |
| `app/api/ai/parts/route.ts` | UPDATE | Pass user trade to AI parts function |
| `app/api/ai/message/route.ts` | UPDATE | Pass user trade to AI message function |
| `context/project-overview.md` | UPDATE | Update project description to include all trades |
| `context/specs/07-code-lookup.md` | UPDATE | Update spec to mention trade-specific codes |

## NOT Building

- New trade types beyond the existing 4 (electrician, plumber, HVAC, general) — use current set
- Trade-specific onboarding flows — existing trade selection is sufficient
- Separate databases per trade — single shared schema with trade field
- Trade-specific UI themes — same amber brand, dynamic copy only
- Real code database integration (NEC, IPC, IMC) — AI-powered lookup continues
- Trade-specific supplier APIs — AI-powered parts lookup continues

---

## Step-by-Step Tasks

### Task 1: Create Trade-Aware AI Prompt Generator
- **ACTION**: Add a function in `lib/ai.ts` that generates trade-specific system prompts
- **IMPLEMENT**: Create `getTradeContext(trade: string)` that returns trade-specific details:
  ```typescript
  function getTradeContext(trade: string) {
    const contexts = {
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
  ```
- **MIRROR**: Follow existing function patterns in `lib/ai.ts`
- **IMPORTS**: None needed (pure function)
- **GOTCHA**: Must handle unknown trade values gracefully — default to electrician for backward compatibility
- **VALIDATE**: Function returns correct context for each trade ID

### Task 2: Update QUOTE_SYSTEM_PROMPT to be Trade-Aware
- **ACTION**: Modify `generateQuote` function to accept trade parameter and use dynamic prompt
- **IMPLEMENT**: 
  - Add `trade: string` parameter to `generateQuote`
  - Replace hardcoded "electrician" references with `ctx.name` from trade context
  - Replace "electrical trade pricing" with trade-specific labor rates
  - Replace "Electrical consultation" fallback with trade-specific consultation
- **MIRROR**: Keep same JSON response format, just change content
- **IMPORTS**: None (already in ai.ts)
- **GOTCHA**: Fallback prompt also needs trade context — update `fallbackPrompt` parameter
- **VALIDATE**: Generate quote for plumber trade — should reference plumbing work, not electrical

### Task 3: Update CODE_LOOKUP_SYSTEM_PROMPT to be Trade-Aware
- **ACTION**: Modify `lookupCode` function to accept trade parameter and use trade-specific codes
- **IMPLEMENT**:
  - Add `trade: string` parameter to `lookupCode`
  - Replace NEC-only references with trade-appropriate code systems
  - Electrician → NEC, Plumber → IPC/UPC, HVAC → IMC, General → IBC
  - Update fallback prompt similarly
- **MIRROR**: Keep same JSON response format
- **IMPORTS**: None
- **GOTCHA**: General contractors may ask about multiple code systems — prompt should handle this
- **VALIDATE**: Lookup code for plumber — should reference IPC/UPC, not NEC

### Task 4: Update PARTS_SYSTEM_PROMPT to be Trade-Aware
- **ACTION**: Modify `lookupParts` function to accept trade parameter
- **IMPLEMENT**:
  - Add `trade: string` parameter to `lookupParts`
  - Replace "electrical components" with trade-specific parts list
  - Update pricing context to match trade
- **MIRROR**: Keep same JSON response format
- **IMPORTS**: None
- **GOTCHA**: General contractors may need parts from multiple trades
- **VALIDATE**: Lookup parts for HVAC — should reference HVAC components

### Task 5: Update MESSAGE_SYSTEM_PROMPT to be Trade-Aware
- **ACTION**: Modify `generateMessageResponse` function to accept trade parameter
- **IMPLEMENT**:
  - Add `trade: string` parameter to `generateMessageResponse`
  - Replace "electrician's business" with trade-specific business context
  - Update `Context about the electrician's business` section
- **MIRROR**: Keep same JSON response format
- **IMPORTS**: None
- **GOTCHA**: Message tone should remain professional regardless of trade
- **VALIDATE**: Generate message for plumber — context should say "plumbing business"

### Task 6: Update API Routes to Pass Trade to AI Functions
- **ACTION**: Update all 4 AI API routes to fetch user's trade and pass to AI functions
- **IMPLEMENT**:
  - In `app/api/ai/quote/route.ts`: Add `const trade = (userDoc?.trade as string) || 'electrician';` after fetching userDoc, pass to `generateQuote(transcription, trade)`
  - In `app/api/ai/code-lookup/route.ts`: Same pattern, pass to `lookupCode(question, trade)`
  - In `app/api/ai/parts/route.ts`: Same pattern, pass to `lookupParts(description, trade)`
  - In `app/api/ai/message/route.ts`: Same pattern, pass to `generateMessageResponse(message, context, trade)`
- **MIRROR**: Follow existing pattern of fetching userDoc in each route (lines 31-36 in code-lookup route)
- **IMPORTS**: None (trade is already in userDoc)
- **GOTCHA**: Ensure trade is fetched BEFORE calling AI function, not after
- **VALIDATE**: Each API route compiles and user trade is passed correctly

### Task 7: Update Landing Page Hero Section
- **ACTION**: Update `app/page.tsx` hero section to be trade-agnostic
- **IMPLEMENT**:
  - Line 145-148: Change "Built for Electricians" badge to "Built for Trade Pros"
  - Line 150-153: Update heading — keep "Your Trade. Your Voice. Automated." (already good)
  - Line 156-159: Update subtitle — "Stop losing 3 hours a day to paperwork" is already generic
  - Line 182-184: Update stat "7M+ Electricians" to "7M+ Trade Pros"
- **MIRROR**: Keep same Badge component pattern
- **IMPORTS**: None
- **GOTCHA**: Don't change the core value proposition — just make it inclusive
- **VALIDATE**: Landing page renders with updated copy

### Task 8: Update Landing Page Testimonials
- **ACTION**: Replace electrician-only testimonials with mixed-trade testimonials
- **IMPLEMENT**:
  - Update `testimonials` array (lines 471-490) to include:
    - 1 electrician testimonial (keep one existing)
    - 1 plumber testimonial
    - 1 HVAC technician testimonial
  - Update trade labels to match
- **MIRROR**: Keep same testimonial card structure
- **IMPORTS**: None
- **GOTCHA**: Testimonials should feel authentic — use realistic names and trade descriptions
- **VALIDATE**: Testimonials section shows 3 different trades

### Task 9: Update Landing Page Pricing Copy
- **ACTION**: Update pricing section copy to be trade-agnostic
- **IMPLEMENT**:
  - Line 356: Change "For solo electricians getting started" to "For solo trade pros getting started"
  - Line 370: Change "For growing electrical businesses" to "For growing trade businesses"
  - Line 390: Keep "For teams and contractors" (already generic)
- **MIRROR**: Keep same pricing card structure
- **IMPORTS**: None
- **GOTCHA**: Don't change pricing tiers — just copy
- **VALIDATE**: Pricing section shows updated descriptions

### Task 10: Update Landing Page CTA Section
- **ACTION**: Update CTA section copy
- **IMPLEMENT**:
  - Line 543: Change "Join 500+ electricians" to "Join 500+ trade professionals"
- **MIRROR**: Keep same CTA structure
- **IMPORTS**: None
- **GOTCHA**: Simple text change only
- **VALIDATE**: CTA section shows updated copy

### Task 11: Update Project Overview Documentation
- **ACTION**: Update `context/project-overview.md` to reflect multi-trade support
- **IMPLEMENT**:
  - Line 5: Change "designed exclusively for electricians" to "designed for trade professionals"
  - Update goals to be trade-agnostic
  - Update features to mention trade-specific codes (not just NEC)
- **MIRROR**: Follow existing documentation style
- **IMPORTS**: None
- **GOTCHA**: Keep the core value proposition intact
- **VALIDATE**: Documentation accurately reflects multi-trade support

### Task 12: Update Code Lookup Spec
- **ACTION**: Update `context/specs/07-code-lookup.md` to mention trade-specific codes
- **IMPLEMENT**:
  - Line 49: Change "NEC-focused prompt" to "trade-specific code prompt"
  - Line 52: Update to mention IPC, IMC in addition to NEC
- **MIRROR**: Follow existing spec style
- **IMPORTS**: None
- **GOTCHA**: Spec should document the dynamic behavior
- **VALIDATE**: Spec accurately describes trade-aware code lookup

---

## Testing Strategy

### Unit Tests

| Test | Input | Expected Output | Edge Case? |
|---|---|---|---|
| getTradeContext | 'electrician' | NEC context | No |
| getTradeContext | 'plumber' | IPC/UPC context | No |
| getTradeContext | 'hvac' | IMC context | No |
| getTradeContext | 'general' | IBC context | No |
| getTradeContext | 'unknown' | Default electrician context | Yes |
| generateQuote | transcription + 'plumber' | Plumbing quote items | Yes |
| lookupCode | question + 'hvac' | HVAC code reference | Yes |

### Edge Cases Checklist
- [ ] Unknown trade value defaults to electrician
- [ ] Empty trade string defaults to electrician
- [ ] User with no trade set defaults to electrician
- [ ] AI prompt handles all 4 trades without errors
- [ ] API routes handle missing trade field gracefully
- [ ] Landing page renders correctly on mobile and desktop
- [ ] All existing electrician functionality still works

---

## Validation Commands

### Static Analysis
```bash
npx tsc --noEmit
```
EXPECT: Zero type errors

### Lint
```bash
npm run lint
```
EXPECT: No lint errors

### Build
```bash
npm run build
```
EXPECT: Production build passes

### Manual Validation
- [ ] Sign up as electrician — AI responses reference NEC
- [ ] Sign up as plumber — AI responses reference IPC/UPC
- [ ] Sign up as HVAC tech — AI responses reference IMC
- [ ] Sign up as general contractor — AI responses reference IBC
- [ ] Landing page shows "Built for Trade Pros"
- [ ] Landing page testimonials show mixed trades
- [ ] Pricing page shows generic copy
- [ ] Voice estimator generates trade-appropriate quotes
- [ ] Code lookup returns trade-appropriate codes
- [ ] Parts assistant finds trade-appropriate parts
- [ ] Client messaging uses trade-appropriate context

---

## Acceptance Criteria
- [ ] All 4 AI prompts are trade-aware (quote, code, parts, message)
- [ ] API routes pass user trade to AI functions
- [ ] Landing page is trade-agnostic
- [ ] Testimonials represent multiple trades
- [ ] Pricing copy is trade-agnostic
- [ ] Existing electrician functionality is preserved
- [ ] No TypeScript errors
- [ ] No lint errors
- [ ] Build passes

## Completion Checklist
- [ ] Code follows existing patterns in lib/ai.ts
- [ ] Error handling matches codebase style
- [ ] All AI functions accept trade parameter
- [ ] API routes fetch and pass trade correctly
- [ ] Landing page copy updated
- [ ] Documentation updated
- [ ] No hardcoded "electrician" references in AI prompts
- [ ] No regressions for existing electrician users

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| AI prompts may not generate accurate trade-specific content | Medium | Medium | Test each trade thoroughly, refine prompts |
| Existing electrician users may see changes | Low | High | Default to electrician for unknown trades |
| General contractor prompts may be too broad | Medium | Low | Focus on IBC and general construction |

## Notes
- The User type already supports `trade: 'electrician' | 'plumber' | 'hvac' | 'general'` — no schema changes needed
- Onboarding already has trade selection — no UI changes needed there
- The primary work is in `lib/ai.ts` making prompts dynamic
- API routes already fetch user document — just need to extract trade field
- Landing page changes are copy-only, no structural changes
- Consider adding more trades in future (carpenter, painter, landscaper) — architecture supports it
