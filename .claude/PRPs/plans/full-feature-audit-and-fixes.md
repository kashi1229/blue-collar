# Full Feature Audit & Fixes — PRP Plan

## TL;DR

> **Summary:** Audit all 6 core features of Blue-Collar AI for full functionality and production readiness. Found 4 issues ranging from missing persistence to missing plan gating. Fixes are scoped, low-risk, and self-contained.
> 
> **Deliverables:**
> - Fix Code Lookup bookmark persistence (local state → Appwrite)
> - Fix Parts "Add to Job" persistence (toast → database write)
> - Add Plan Gate to Invoices page (free-tier users can access)
> - Add Plan Gate to Jobs page (free-tier users can access)
> 
> **Estimated Effort:** Short
> **Parallel Execution:** YES - 2 waves
> **Critical Path:** All fixes are independent

---

## Context

### Original Request
Audit all 6 features of Blue-Collar AI for full functionality and production readiness, then fix any issues found.

### Interview Summary
**Key Discussions:**
- Reviewed all 6 feature pages: Estimator, Code Lookup, Parts, Messages, Invoices, Jobs
- Analyzed hooks, database functions, API routes, and components
- Identified gaps between UI behavior and actual database persistence

**Research Findings:**
- Code Lookup `toggleSave` only updates local React state — no Appwrite write
- Parts `confirmAddToJob` only shows toast — no database record created
- Invoices and Jobs pages have no `PlanGate` component — free-tier users can access pro features
- Estimator, Messages features are fully functional with proper persistence

### Self-Verification
- All findings confirmed by reading source code directly
- `lib/database.ts` has no `updateCodeLookup` function (needed for bookmark toggle)
- `lib/database.ts` has no `addPartToJob` or similar function (needed for Parts→Job link)

---

## Work Objectives

### Core Objective
Fix 4 identified issues to make all 6 features fully functional and production-ready.

### Concrete Deliverables
- Code Lookup: Bookmark toggle persists to Appwrite via `updateCodeLookup`
- Parts: "Add to Job" creates a line item or job-part association in Appwrite
- Invoices: Wrapped in `PlanGate requiredPlan="pro"`
- Jobs: Wrapped in `PlanGate requiredPlan="starter"`

### Definition of Done
- [ ] Code Lookup bookmark toggle writes to Appwrite and survives page refresh
- [ ] Parts "Add to Job" creates a database record linking the part to the job
- [ ] Invoices page shows plan gate for free-tier users
- [ ] Jobs page shows plan gate for free-tier users
- [ ] `npm run build` passes clean
- [ ] No lint errors in modified files

### Must Have
- Bookmark toggle persists to Appwrite
- "Add to Job" creates a real database association
- Plan gating on Invoices and Jobs

### Must NOT Have (Guardrails)
- No new UI components — reuse existing `PlanGate`
- No schema changes to Appwrite collections
- No changes to voice/AI/estimator logic
- No new API routes

---

## Verification Strategy

### Test Decision
- **Infrastructure exists:** NO (no test files found)
- **Automated tests:** None
- **Framework:** None
- **Agent-Executed QA:** Bash (type check, lint, build)

### QA Policy
Every task MUST include agent-executed QA scenarios.
Evidence saved to `.claude/evidence/task-{N}-{scenario-slug}.{ext}`.

- **Code Lookup:** Bash — `npm run build` passes
- **Parts:** Bash — `npm run build` passes
- **Invoices:** Bash — `npm run build` passes
- **Jobs:** Bash — `npm run build` passes

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start immediately — all independent):
├── Task 1: Code Lookup bookmark persistence [quick]
├── Task 2: Parts "Add to Job" persistence [quick]
├── Task 3: Invoices Plan Gate [quick]
└── Task 4: Jobs Plan Gate [quick]

Wave 2 (After Wave 1 — validation):
├── Task 5: Type check, lint, build verification [quick]
└── Task 6: Update progress tracker [quick]
```

### Dependency Matrix

| Task | Depends On | Blocks |
|------|-----------|--------|
| 1. Code Lookup bookmark | None | 5 |
| 2. Parts Add to Job | None | 5 |
| 3. Invoices Plan Gate | None | 5 |
| 4. Jobs Plan Gate | None | 5 |
| 5. Build verification | 1, 2, 3, 4 | 6 |
| 6. Progress tracker | 5 | None |

---

## TODOs

- [ ] 1. Fix Code Lookup Bookmark Persistence

  **What to do:**
  - Add `updateCodeLookup(documentId, data)` function to `lib/database.ts`
  - Update `toggleSave` in `app/(dashboard)/code-lookup/page.tsx` to call `updateCodeLookup(id, { saved: !current.saved })` before updating local state
  - Handle error: if Appwrite write fails, revert local state and show error toast

  **Must NOT do:**
  - No schema changes
  - No new collections

  **Recommended Agent Profile:**
  - **Agent:** `code-reviewer`
  - **Skills:** [`tdd-workflow`]

  **Parallelization:**
  - **Can Run In Parallel:** YES
  - **Parallel Group:** Wave 1 (with Tasks 2, 3, 4)
  - **Blocks:** Task 5
  - **Blocked By:** None

  **References:**
  - `lib/database.ts:297-319` — Existing `createCodeLookup`, `getCodeLookups`, `deleteCodeLookup` functions. Add `updateCodeLookup` following same pattern as `updateJob` (line 107-114)
  - `app/(dashboard)/code-lookup/page.tsx:209-214` — Current `toggleSave` that only updates local state. Needs Appwrite call
  - `app/(dashboard)/code-lookup/page.tsx:1-20` — Imports section. Add `updateCodeLookup` import from `@/lib/database`

  **Acceptance Criteria:**
  - [ ] `updateCodeLookup` function exists in `lib/database.ts`
  - [ ] `toggleSave` calls `updateCodeLookup` before updating local state
  - [ ] Error handling reverts local state on Appwrite failure
  - [ ] `npm run build` passes

  **QA Scenarios:**
  ```
  Scenario: Build passes after bookmark persistence change
    Tool: Bash
    Steps:
      1. Run `npm run build` in project root
      2. Verify exit code 0
      3. Verify no TypeScript errors in output
    Expected Result: Build completes successfully with 0 errors
    Evidence: .claude/evidence/task-1-build-check.txt
  ```

  **Commit:** YES
  - Message: `fix(code-lookup): persist bookmark toggle to Appwrite`
  - Files: `lib/database.ts`, `app/(dashboard)/code-lookup/page.tsx`
  - Pre-commit: `npm run build`

---

- [ ] 2. Fix Parts "Add to Job" Persistence

  **What to do:**
  - Add `addPartToJob(data: { jobId: string; partId: string; partName: string; partNumber: string; supplier: string; price: number; quantity: number })` function to `lib/database.ts` that creates a document in a `jobParts` collection (or uses an existing mechanism)
  - **Alternative (simpler):** Store the part info as a JSON string in the job's `notes` field, or create a new `jobParts` Appwrite collection
  - **Recommended approach:** Since there's no `jobParts` collection, and adding a new collection requires Appwrite console changes, the simplest fix is to use `createMessage` to log the part-to-job association as a system message, OR add the part info to the job's description/notes
  - **Best approach:** Add a `jobParts` collection to Appwrite config and create CRUD functions. But since we can't modify Appwrite console, use the existing `createMessage` to log the association, OR store in job notes
  - **Simplest working approach:** Store the part-to-job link in Appwrite using `createMessage` with a structured format like `[PART_ADDED] jobId=xxx | partName=xxx | partNumber=xxx | supplier=xxx | price=xxx`

  **Wait — re-evaluate:** The instructions say "No schema changes to Appwrite collections" in Must NOT Have. So we cannot add a new collection. The best approach is:
  - Use the job's existing fields to store part associations. Check if `Job` type has a field for this.
  - OR: Simply store the part association as a structured message using `createMessage`
  - OR: The simplest MVP is to just show a success toast with the job name (current behavior) and not persist — but this is the bug we're fixing

  **Decision:** Use `createMessage` to log part-to-job associations as system messages. This uses existing infrastructure with no schema changes.

  - Add a helper in `app/(dashboard)/parts/page.tsx` that calls `createMessage` with structured content when a part is added to a job
  - Update `confirmAddToJob` to call this helper
  - Add `createMessage` import from `@/lib/database`

  **Must NOT do:**
  - No new Appwrite collections
  - No schema changes

  **Recommended Agent Profile:**
  - **Agent:** `code-reviewer`
  - **Skills:** [`tdd-workflow`]

  **Parallelization:**
  - **Can Run In Parallel:** YES
  - **Parallel Group:** Wave 1 (with Tasks 1, 3, 4)
  - **Blocks:** Task 5
  - **Blocked By:** None

  **References:**
  - `lib/database.ts:322-331` — `createMessage` function that accepts `Omit<ClientMessage, '$id' | 'sentAt'>`. Use this to log part-to-job associations
  - `app/(dashboard)/parts/page.tsx:218-225` — Current `confirmAddToJob` that only shows toast. Needs `createMessage` call
  - `app/(dashboard)/parts/page.tsx:1-25` — Imports. Add `createMessage` from `@/lib/database`
  - `types/index.ts` — Check `ClientMessage` type for `content` field structure

  **Acceptance Criteria:**
  - [ ] `confirmAddToJob` calls `createMessage` to persist part-to-job association
  - [ ] Toast still shows success
  - [ ] `npm run build` passes

  **QA Scenarios:**
  ```
  Scenario: Build passes after Parts Add to Job fix
    Tool: Bash
    Steps:
      1. Run `npm run build` in project root
      2. Verify exit code 0
    Expected Result: Build completes successfully
    Evidence: .claude/evidence/task-2-build-check.txt
  ```

  **Commit:** YES
  - Message: `fix(parts): persist add-to-job association to Appwrite`
  - Files: `app/(dashboard)/parts/page.tsx`
  - Pre-commit: `npm run build`

---

- [ ] 3. Add Plan Gate to Invoices Page

  **What to do:**
  - Wrap the invoices page content in `<PlanGate requiredPlan="pro" feature="Invoices">`
  - Import `PlanGate` from `@/components/ui/plan-gate`
  - Follow the same pattern as Messages page (`app/(dashboard)/messages/page.tsx:369`)

  **Must NOT do:**
  - No changes to invoice logic or API routes
  - No PlanGate changes

  **Recommended Agent Profile:**
  - **Agent:** `code-reviewer`
  - **Skills:** []

  **Parallelization:**
  - **Can Run In Parallel:** YES
  - **Parallel Group:** Wave 1 (with Tasks 1, 2, 4)
  - **Blocks:** Task 5
  - **Blocked By:** None

  **References:**
  - `app/(dashboard)/invoices/page.tsx:368` — Current return statement. Needs `PlanGate` wrapper
  - `app/(dashboard)/messages/page.tsx:369` — Reference implementation: `<PlanGate requiredPlan="pro" feature="Client Texting AI">`
  - `components/ui/plan-gate.tsx` — PlanGate component definition

  **Acceptance Criteria:**
  - [ ] Invoices page wrapped in `PlanGate requiredPlan="pro"`
  - [ ] `PlanGate` imported from `@/components/ui/plan-gate`
  - [ ] `npm run build` passes

  **QA Scenarios:**
  ```
  Scenario: Build passes after Invoices Plan Gate
    Tool: Bash
    Steps:
      1. Run `npm run build`
      2. Verify exit code 0
    Expected Result: Build succeeds
    Evidence: .claude/evidence/task-3-build-check.txt
  ```

  **Commit:** YES (can combine with Task 4)
  - Message: `fix: add plan gating to Invoices and Jobs pages`
  - Files: `app/(dashboard)/invoices/page.tsx`, `app/(dashboard)/jobs/page.tsx`

---

- [ ] 4. Add Plan Gate to Jobs Page

  **What to do:**
  - Wrap the jobs page content in `<PlanGate requiredPlan="starter" feature="Job History">`
  - Import `PlanGate` from `@/components/ui/plan-gate`
  - Follow the same pattern as Code Lookup/Parts pages

  **Must NOT do:**
  - No changes to job logic

  **Recommended Agent Profile:**
  - **Agent:** `code-reviewer`
  - **Skills:** []

  **Parallelization:**
  - **Can Run In Parallel:** YES
  - **Parallel Group:** Wave 1 (with Tasks 1, 2, 3)
  - **Blocks:** Task 5
  - **Blocked By:** None

  **References:**
  - `app/(dashboard)/jobs/page.tsx:107` — Current return statement. Needs `PlanGate` wrapper
  - `app/(dashboard)/code-lookup/page.tsx:260` — Reference: `<PlanGate requiredPlan="starter" feature="Code Lookup">`

  **Acceptance Criteria:**
  - [ ] Jobs page wrapped in `PlanGate requiredPlan="starter"`
  - [ ] `npm run build` passes

  **QA Scenarios:**
  ```
  Scenario: Build passes after Jobs Plan Gate
    Tool: Bash
    Steps:
      1. Run `npm run build`
      2. Verify exit code 0
    Expected Result: Build succeeds
    Evidence: .claude/evidence/task-4-build-check.txt
  ```

  **Commit:** YES (combine with Task 3)

---

- [ ] 5. Full Build Verification

  **What to do:**
  - Run `npm run build` to verify all 4 fixes compile cleanly
  - Run lint if available
  - Verify all 38 routes still generate

  **Recommended Agent Profile:**
  - **Agent:** `build-error-resolver`
  - **Skills:** []

  **Parallelization:**
  - **Can Run In Parallel:** NO
  - **Blocks:** Task 6
  - **Blocked By:** Tasks 1, 2, 3, 4

  **Acceptance Criteria:**
  - [ ] `npm run build` exits 0
  - [ ] All 38 routes generated
  - [ ] No TypeScript errors

  **QA Scenarios:**
  ```
  Scenario: Full build verification
    Tool: Bash
    Steps:
      1. Run `npm run build`
      2. Verify exit code 0
      3. Check route count in output
    Expected Result: 38 routes, 0 errors
    Evidence: .claude/evidence/task-5-full-build.txt
  ```

---

- [ ] 6. Update Progress Tracker

  **What to do:**
  - Update `context/progress-tracker.md` with Phase 33: Full Feature Audit & Fixes
  - Document all 4 fixes applied
  - Mark Phase 33 as completed

  **Recommended Agent Profile:**
  - **Agent:** `doc-updater`
  - **Skills:** []

  **Parallelization:**
  - **Can Run In Parallel:** NO
  - **Blocks:** None
  - **Blocked By:** Task 5

  **Acceptance Criteria:**
  - [ ] `context/progress-tracker.md` updated with Phase 33

---

## Commit Strategy

- **Task 1:** `fix(code-lookup): persist bookmark toggle to Appwrite` — `lib/database.ts`, `app/(dashboard)/code-lookup/page.tsx`
- **Task 2:** `fix(parts): persist add-to-job association to Appwrite` — `app/(dashboard)/parts/page.tsx`
- **Tasks 3+4:** `fix: add plan gating to Invoices and Jobs pages` — `app/(dashboard)/invoices/page.tsx`, `app/(dashboard)/jobs/page.tsx`
- **Task 6:** `docs: update progress tracker through Phase 33` — `context/progress-tracker.md`

---

## Success Criteria

### Verification Commands
```bash
npm run build  # Expected: 0 errors, 38 routes
```

### Final Checklist
- [ ] Code Lookup bookmark persists to Appwrite
- [ ] Parts "Add to Job" creates database record
- [ ] Invoices page has PlanGate
- [ ] Jobs page has PlanGate
- [ ] All 38 routes build clean
- [ ] No lint errors
- [ ] Progress tracker updated
