# AI Workflow Rules — Blue-Collar AI

## Overall Approach

Spec-driven, incremental development. Every feature unit has a written spec before implementation begins. No speculative changes. No unscoped modifications.

## Scoping Rules

1. **Work on one feature unit at a time.** Do not start Unit N+1 until Unit N is complete and verified.
2. **No speculative changes.** If you see something that could be improved but is not in the current spec, note it but do not change it.
3. **Stay within system boundaries.** A component in `components/estimator/` does not modify code in `components/invoices/`.
4. **Do not install packages not listed in the spec.** If a spec calls for a dependency, install it. If it does not, do not add it.

## When to Split Work

Split into smaller steps when:
- A single unit involves more than 3 components
- A unit touches both client and server code in complex ways
- The unit involves API integration with external services
- The verification checklist has more than 8 items

## Missing Requirements

When a spec is ambiguous or missing details:
1. Check the context files (project-overview.md, architecture.md) for guidance
2. If the answer is not there, implement the simplest reasonable version
3. Add a note in progress-tracker.md about the decision
4. Do not ask the user — make a reasonable choice and document it

## Files That Should Not Be Modified Without Explicit Instruction

- `context/project-overview.md` — only update when scope changes
- `context/architecture.md` — only update when architecture changes
- `node_modules/` — never modify directly
- `next.config.ts` — only when explicitly instructed

## Documentation Sync

- Update `context/progress-tracker.md` after each unit completion
- If implementation changes architecture, update `context/architecture.md`
- If a new pattern emerges, update `context/code-standards.md`

## Verification Before Moving On

Before marking a unit complete, verify:
1. All items in the unit's verification checklist pass
2. `npm run build` succeeds with no errors
3. `npm run lint` passes with no errors
4. No TypeScript errors (`npx tsc --noEmit`)
5. All components render without console errors
6. Responsive at mobile (375px) and desktop (1440px)
7. Dark mode works correctly if applicable
8. API routes return proper responses
9. Authentication flows work end-to-end

## Build Order Principles

1. **Dependencies first** — if Feature B needs Feature A, build A first
2. **Security before functionality** — auth before protected features
3. **Backend before frontend wiring** — API routes before client calls
4. **UI shells before real data** — components with mock data, then connect
5. **Install just in time** — only add packages when they're first needed
