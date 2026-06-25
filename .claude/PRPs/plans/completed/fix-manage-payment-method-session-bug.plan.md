# Plan: Fix "Manage Payment Method" Session Expired Bug

## Summary
Clicking "Manage Payment Method" on the Settings > Billing page triggers a false "session expired" error, redirecting the user to sign-in. The root cause is that the server-side `verifyAuth` fails when the Appwrite session cookie is not present in the HTTP request, and the `authFetch` client-side fallback sends the token as a custom header (`X-Appwrite-Session`) which may not be received or processed correctly by the server. The fix involves ensuring the session token is reliably transmitted and validated.

## User Story
As a subscribed user,
I want to manage my payment method via the Stripe Customer Portal,
So that I can update cards, view invoices, and manage billing without re-authenticating.

## Problem → Solution
**Current state**: Clicking "Manage Payment Method" throws "Your session has expired. Please sign in again." and redirects to sign-in. After auto sign-in, the button still fails on the first attempt.

**Desired state**: Clicking "Manage Payment Method" opens the Stripe Customer Portal in a new tab without any auth errors.

## Metadata
- **Complexity**: Medium
- **Source PRD**: N/A
- **PRD Phase**: N/A (standalone bug fix)
- **Estimated Files**: 3-4 files

---

## UX Design

### Before
```
┌─────────────────────────────────────┐
│  Settings > Billing                 │
│  ┌─────────────────────────────┐    │
│  │ [Manage Payment Method]     │──┐ │
│  └─────────────────────────────┘  │ │
│                                   │ │
│  ┌─────────────────────────────┐  │ │
│  │ ⚠ Session expired popup    │◀─┘ │
│  │ Redirecting to /sign-in... │    │
│  └─────────────────────────────┘    │
│                                     │
│  /sign-in → auto sign-in → back to │
│  settings → click again → works     │
└─────────────────────────────────────┘
```

### After
```
┌─────────────────────────────────────┐
│  Settings > Billing                 │
│  ┌─────────────────────────────┐    │
│  │ [Manage Payment Method]     │──┐ │
│  └─────────────────────────────┘  │ │
│                                   │ │
│  ┌─────────────────────────────┐  │ │
│  │ Stripe Portal opens in new  │◀─┘ │
│  │ tab (no auth error)         │    │
│  └─────────────────────────────┘    │
└─────────────────────────────────────┘
```

### Interaction Changes
| Touchpoint | Before | After | Notes |
|---|---|---|---|
| Manage Payment Method button | Shows session expired error, redirects to sign-in | Opens Stripe Customer Portal directly | No change to button UI, only behavior |

---

## Mandatory Reading

Files that MUST be read before implementing:

| Priority | File | Lines | Why |
|---|---|---|---|
| P0 (critical) | `lib/api-auth.ts` | 1-82 | Server-side auth verification — where the 401 originates |
| P0 (critical) | `lib/auth-fetch.ts` | 1-72 | Client-side auth fetch — how session token is sent |
| P0 (critical) | `app/api/stripe/subscription/route.ts` | 18-77 | CSRF check and auth flow for portal action |
| P1 (important) | `components/settings/billing-tab.tsx` | 112-134 | Client-side portal handler |
| P1 (important) | `hooks/use-auth.ts` | 54-109 | How user session is managed client-side |
| P2 (reference) | `lib/appwrite.ts` | 1-165 | Appwrite client config and session helpers |

---

## Root Cause Analysis

The bug has **two contributing factors**:

### Factor 1: CSRF check is overly strict (HIGH confidence)
**File**: `app/api/stripe/subscription/route.ts:43-63`

The CSRF check rejects requests where `Origin` or `Referer` header exists but doesn't match `requestUrl.host`. In development environments (e.g., `localhost:3000`), the browser may send `Origin: http://localhost:3000` but `requestUrl.host` could be `localhost:3000` — these should match. However, if there's a proxy, load balancer, or the port differs, the check fails with 403.

But more critically: **when neither Origin nor Referer is sent** (common for same-origin fetch), the check is skipped entirely. The real issue is Factor 2.

### Factor 2: Session token not reaching the server (HIGH confidence)
**Files**: `lib/auth-fetch.ts:50-57`, `lib/api-auth.ts:25-44`

The flow:
1. `authFetch` reads token from `localStorage.cookieFallback` → sets `X-Appwrite-Session` header
2. Server `verifyAuth` reads from cookie first, then falls back to header
3. **If the Appwrite SDK session cookie is NOT in the HTTP request** (e.g., `httpOnly` cookie not sent, or cookie domain mismatch), AND the header is also missing or malformed → 401

The Appwrite Web SDK stores the session in `localStorage.cookieFallback` as a JSON object. The `authFetch` function extracts it and sends it as a header. But `verifyAuth` uses a regex to extract from the cookie header first. If the cookie IS present in the HTTP request (browser sends it automatically), the regex extracts it. If not, it falls back to the header.

**The likely failure**: The Appwrite session cookie is `httpOnly` and IS sent by the browser automatically. The regex `a_session_${projectId}=([^;]+)` extracts it. The session is then validated via `account.get()`. If `account.get()` throws (expired/invalid session), the catch block returns 401.

**Root cause**: The Appwrite session IS expired on the server side, but the client-side `localStorage.cookieFallback` still has the old token. The client thinks it's authenticated, but the server rejects it.

### Factor 3: No pre-flight session validation (MEDIUM confidence)
There's no mechanism to validate the session before making API calls. The `useAuth` hook fetches the session on mount, but if the session expires while the user is on the page, subsequent API calls will fail.

---

## Patterns to Mirror

### ERROR_HANDLING (client-side)
// SOURCE: `components/settings/billing-tab.tsx:127-133`
```typescript
} catch (error) {
  if (isSessionExpiredError(error)) {
    toast.error('Your session has expired. Please sign in again.');
    router.push('/sign-in');
    return true;
  }
  return false;
}
```

### ERROR_HANDLING (server-side)
// SOURCE: `lib/api-auth.ts:63-72`
```typescript
} catch (err) {
  console.error('[verifyAuth] account.get() failed:', err);
  return {
    user: null,
    error: NextResponse.json(
      { error: 'Invalid or expired session' },
      { status: 401 }
    ),
  };
}
```

### SESSION_TOKEN_EXTRACTION
// SOURCE: `lib/auth-fetch.ts:9-22`
```typescript
function getSessionToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('cookieFallback');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string>;
    const key = `a_session_${appwriteConfig.projectId}`;
    return parsed[key] || null;
  } catch {
    return null;
  }
}
```

### CSRF_CHECK
// SOURCE: `app/api/stripe/subscription/route.ts:43-63`
```typescript
const origin = request.headers.get('origin');
const referer = request.headers.get('referer');
const requestUrl = new URL(request.url);
if (origin || referer) {
  const source = origin || referer || '';
  try {
    const sourceHost = new URL(source).host;
    if (sourceHost !== requestUrl.host) {
      return NextResponse.json({ error: 'CSRF check failed' }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: 'CSRF check failed' }, { status: 403 });
  }
}
```

---

## Files to Change

| File | Action | Justification |
|---|---|---|
| `lib/api-auth.ts` | UPDATE | Add session refresh/retry logic when `account.get()` fails |
| `lib/auth-fetch.ts` | UPDATE | Add session validation before making API calls; handle 401 by refreshing session |
| `app/api/stripe/subscription/route.ts` | UPDATE | Relax CSRF check for same-origin requests; improve error messages |
| `components/settings/billing-tab.tsx` | UPDATE | Add pre-flight session check before portal action |

## NOT Building

- New authentication system or login flow
- Changes to Appwrite SDK configuration
- New middleware or API routes
- Changes to Stripe integration logic (only auth-related changes)

---

## Step-by-Step Tasks

### Task 1: Add session validation to `authFetch`
- **ACTION**: Update `lib/auth-fetch.ts` to validate the session before making API calls
- **IMPLEMENT**: 
  - Add a `validateSession()` function that calls `account.get()` via the Appwrite client
  - If validation fails, attempt to refresh the session token from `localStorage.cookieFallback`
  - If refresh fails, throw a descriptive error
- **MIRROR**: Follow the existing `getSessionToken()` pattern in `auth-fetch.ts:9-22`
- **IMPORTS**: `import { getAppwriteAccount, isAppwriteConfigured } from '@/lib/appwrite'`
- **GOTCHA**: `authFetch` is a `'use client'` module — can use Appwrite client SDK directly. `api-auth.ts` is server-side and uses a separate `Client` instance.
- **VALIDATE**: Call `authFetch('/api/stripe/subscription', ...)` with a valid session — should succeed. Call with an expired session — should throw a clear error, not silently fail.

### Task 2: Add session refresh on 401 in `authFetch`
- **ACTION**: When `authFetch` receives a 401 response, attempt to refresh the session before failing
- **IMPLEMENT**:
  - After receiving 401, try to re-read the session token from `localStorage.cookieFallback`
  - If a new token is found (different from the one used), retry the request once
  - If no new token or retry also fails, throw the session expired error
- **MIRROR**: Follow the existing 401 handling pattern in `auth-fetch.ts:64-69`
- **IMPORTS**: None additional
- **GOTCHA**: Must prevent infinite retry loops — only retry once
- **VALIDATE**: Simulate expired session (clear Appwrite session server-side), click "Manage Payment Method" — should either succeed with refreshed session or show clear error

### Task 3: Relax CSRF check for same-origin requests
- **ACTION**: Update CSRF validation in `app/api/stripe/subscription/route.ts` to be less strict
- **IMPLEMENT**:
  - Only apply CSRF check when `Origin` header is present (skip when absent)
  - When `Origin` is present, compare using `URL` constructor to normalize host+port
  - Log CSRF rejections for debugging but don't block development environments
- **MIRROR**: Follow the existing CSRF check pattern in `route.ts:43-63`
- **IMPORTS**: None additional
- **GOTCHA**: Don't remove CSRF protection entirely — only relax for same-origin. Cross-origin requests should still be blocked.
- **VALIDATE**: Click "Manage Payment Method" — should not get CSRF error in development

### Task 4: Add pre-flight session check to portal handler
- **ACTION**: Update `components/settings/billing-tab.tsx` to validate session before calling portal API
- **IMPLEMENT**:
  - Before calling `authFetch`, check if the session token exists using `hasActiveSession()`
  - If no session, show a clear error and redirect to sign-in without making the API call
  - This prevents the unnecessary API call and 401 response
- **MIRROR**: Follow the existing `handleAuthError` pattern in `billing-tab.tsx:31-39`
- **IMPORTS**: `import { hasActiveSession } from '@/lib/auth-fetch'`
- **GOTCHA**: `hasActiveSession()` only checks localStorage, not server-side validity. This is a fast pre-flight check, not a guarantee.
- **VALIDATE**: Clear localStorage session token, click "Manage Payment Method" — should redirect to sign-in immediately without API call

### Task 5: Improve error messages for portal failures
- **ACTION**: Make portal-specific error messages more descriptive
- **IMPLEMENT**:
  - When `stripeCustomerId` is missing, show "No payment method on file. Subscribe to a plan first." instead of generic error
  - When Stripe portal creation fails, show the actual Stripe error message
  - Log detailed errors server-side for debugging
- **MIRROR**: Follow the existing error message pattern in `route.ts:243-260`
- **IMPORTS**: None additional
- **GOTCHA**: Don't expose internal Stripe error details to the client — log them server-side only
- **VALIDATE**: Trigger each error path — messages should be user-friendly

---

## Testing Strategy

### Manual Validation Steps

1. **Happy path**: Sign in → Settings → Billing → Click "Manage Payment Method" → Stripe Portal opens
2. **Expired session**: Sign in → wait for session to expire (or manually expire via Appwrite console) → Click "Manage Payment Method" → should redirect to sign-in with clear message
3. **No session**: Clear localStorage → Click "Manage Payment Method" → should redirect to sign-in immediately
4. **No Stripe customer**: Sign in with free plan → Click "Manage Payment Method" → should show "Subscribe to a plan first" message
5. **After auto sign-in**: Sign in → expire session → click button → auto sign-in → click button again → should work

### Edge Cases Checklist
- [ ] Session expires mid-request (race condition)
- [ ] localStorage is cleared while on the page
- [ ] Multiple rapid clicks on the button
- [ ] Browser blocks third-party cookies (affects Appwrite session)
- [ ] Private/incognito mode (localStorage behavior differs)
- [ ] CSRF check with different port numbers (localhost:3000 vs localhost:3001)

---

## Validation Commands

### Static Analysis
```bash
npm run lint
```
EXPECT: Zero new errors (existing pre-existing warnings are OK)

### TypeScript Check
```bash
npx tsc --noEmit --pretty
```
EXPECT: Zero type errors

### Browser Validation
```bash
npm run dev
```
Then manually test the 5 scenarios above.

### Manual Validation
- [ ] "Manage Payment Method" opens Stripe Portal without auth error
- [ ] Expired session shows clear "session expired" message and redirects to sign-in
- [ ] After re-signing in, "Manage Payment Method" works on first click
- [ ] Free plan users see appropriate "subscribe first" message
- [ ] No console errors in browser DevTools

---

## Acceptance Criteria
- [ ] "Manage Payment Method" works reliably without false session expired errors
- [ ] Expired sessions are handled gracefully with clear user messaging
- [ ] Session refresh is attempted before failing
- [ ] CSRF check doesn't block valid same-origin requests
- [ ] All validation commands pass
- [ ] No regressions in other billing actions (upgrade, downgrade, cancel)

## Completion Checklist
- [ ] Code follows discovered patterns
- [ ] Error handling matches codebase style
- [ ] No hardcoded values
- [ ] Self-contained — no questions needed during implementation

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Appwrite session refresh doesn't work in all browsers | Low | High | Test in Chrome, Firefox, Safari |
| CSRF relaxation creates security vulnerability | Low | High | Only skip when Origin is absent; block cross-origin |
| Session validation adds latency to API calls | Medium | Low | Validation is fast (localStorage read); only on 401 retry |

## Notes
- The bug likely affects ALL `authFetch` calls, not just the portal action. The fix in Task 1-2 will benefit all authenticated API calls.
- The CSRF check (Task 3) was added in a previous session. It may be overly strict for development environments. Consider making it configurable via environment variable.
- The Appwrite SDK stores session tokens in `localStorage.cookieFallback` as JSON. The key format is `a_session_{projectId}`. This is specific to the Appwrite Web SDK v13+.
