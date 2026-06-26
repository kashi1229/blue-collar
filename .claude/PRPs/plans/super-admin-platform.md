# Plan: Super Admin Platform Control

## Summary
Implement a full super admin system that gives one designated user complete control over the Blue-Collar AI platform — user management, billing oversight, content/theme customization, invitation links, real-time analytics, and announcements. This is an XL architectural change requiring new routes, new Appwrite collections, new API endpoints, and extensions to the existing auth and database layers.

## User Story
As a platform owner (super admin), I want full control over every aspect of Blue-Collar AI — users, billing, content, themes, invitations, and analytics — so that I can manage the platform, onboard beta users with free access, track revenue, and customize the experience without touching code.

## Problem → Solution
**Current state:** No admin role, no admin routes, no cross-user queries, no content management, no invitation system. All users are equal. Platform owner has no visibility into user activity, revenue, or traffic.

**Desired state:** One super admin user with a dedicated `/admin` dashboard controlling all platform aspects — users, billing, content, themes, invitations, announcements, and real-time analytics.

## Metadata
- **Complexity**: XL
- **Source PRD**: N/A (free-form feature request)
- **PRD Phase**: N/A (standalone)
- **Estimated Files**: 35-45 files (new + modified)

---

## UX Design

### Before
```
┌──────────────────────────────────────────────────┐
│  Sidebar: Dashboard | Estimator | Code | ...     │
│                                                  │
│  All users see identical interface.              │
│  No admin panel. No user management.             │
│  No content/theme customization.                 │
│  No invitation system.                           │
└──────────────────────────────────────────────────┘
```

### After
```
┌──────────────────────────────────────────────────┐
│  Sidebar: Dashboard | Estimator | Code | ...     │
│          ─────────────────────                   │
│          Admin (super admin only)                │
│            ├── Overview (real-time stats)        │
│            ├── Users (list, view, manage)        │
│            ├── Billing (revenue, plans, payout)  │
│            ├── Invitations (generate links)      │
│            ├── Announcements (create/manage)     │
│            └── Content (themes, copy, UI)        │
│                                                  │
│  Super admin sees admin nav + admin badge.       │
│  Regular users see nothing admin-related.        │
└──────────────────────────────────────────────────┘
```

### Interaction Changes
| Touchpoint | Before | After | Notes |
|---|---|---|---|
| Sidebar nav | Same for all users | Admin section visible only to super admin | Conditional rendering based on `user.role` |
| Sign-up | All users start on free plan | Invitation links can grant free access | Token-based, expires after use |
| Dashboard | Personal job/invoice stats | Admin gets platform-wide stats | Separate admin overview page |
| User profile | No role field | `role` field added (`user` or `super_admin`) | Stored in Appwrite `users` collection |
| Theme | Dark/light toggle only | Admin can customize colors globally | CSS custom properties from Appwrite |

---

## Mandatory Reading

Files that MUST be read before implementing:

| Priority | File | Lines | Why |
|---|---|---|---|
| P0 | `lib/auth.ts` | 1-211 | Auth flow, `getCurrentUser()`, `updateUserPrefs()` — must extend for role |
| P0 | `lib/server-appwrite.ts` | 1-40 | Admin SDK — `getAdminDatabases()`, `getAdminUsers()` for cross-user queries |
| P0 | `lib/plans.ts` | 1-238 | Plan definitions, limits, pricing — admin will modify these |
| P0 | `types/index.ts` | 1-170 | All type definitions — must add `role` to User, new types for admin |
| P0 | `app/(dashboard)/layout.tsx` | 1-281 | Dashboard layout — must extend for admin sidebar section |
| P1 | `lib/database.ts` | 1-351 | CRUD patterns — follow for new admin DB functions |
| P1 | `lib/api-auth.ts` | 1-82 | API auth — must add role check for admin endpoints |
| P1 | `hooks/use-auth.ts` | 1-236 | Client auth hook — must expose role |
| P1 | `lib/appwrite-config.ts` | 1-18 | Collection IDs — must add new collections |
| P1 | `app/api/stripe/subscription/route.ts` | all | Stripe integration pattern — follow for billing admin |
| P2 | `components/ui/card.tsx` | all | Card component — reuse for admin UI |
| P2 | `components/ui/modal.tsx` | all | Modal component — reuse for admin dialogs |
| P2 | `components/ui/badge.tsx` | all | Badge component — reuse for status badges |
| P2 | `hooks/use-realtime.ts` | 1-135 | Real-time pattern — use for live admin dashboard |
| P2 | `lib/usage-enforcement.ts` | 1-85 | Usage query pattern — extend for platform-wide stats |

## External Documentation

| Topic | Source | Key Takeaway |
|---|---|---|
| Appwrite Admin SDK | https://appwrite.io/docs/apis/advanced/platform/users | `users.list()`, `users.get()`, `users.update()` for cross-user management |
| Stripe Connect Payouts | https://stripe.com/docs/connect/payouts | Platform owner receives funds via Stripe automatic payouts |
| Appwrite Permission Model | https://appwrite.io/docs/permissions | `role:member`, `user:{id}` rules for admin access |
| Next.js Route Groups | https://nextjs.org/docs/app/building-your-application/routing/route-groups | `(admin)` group for isolated admin layout |

---

## Patterns to Mirror

### NAMING_CONVENTION
```typescript
// SOURCE: lib/database.ts:79-86
export async function createJob(data: Omit<Job, '$id'>) {
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.jobs,
    'unique()',
    data
  );
}
```

### API_ROUTE_PATTERN
```typescript
// SOURCE: app/api/ai/quote/route.ts:1-30
export async function POST(request: NextRequest) {
  try {
    const { user, error } = await verifyAuth(request);
    if (error || !user) return error!;
    // ... business logic ...
    return NextResponse.json({ data: result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '...';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

### ADMIN_SDK_QUERY
```typescript
// SOURCE: lib/server-appwrite.ts:15-25
import { Client, Databases, Users } from 'node-appwrite';
const client = new Client()
  .setEndpoint(appwriteConfig.endpoint)
  .setProject(appwriteConfig.projectId)
  .setKey(process.env.APPWRITE_API_KEY!);
export function getAdminDatabases() { return new Databases(client); }
export function getAdminUsers() { return new Users(client); }
```

### PLAN_CHECK_PATTERN
```typescript
// SOURCE: hooks/use-plan.ts:40-60
const isFree = planId === 'free';
const isStarter = planId === 'starter';
const isPro = planId === 'pro';
const isBusiness = planId === 'business';
```

### UI_COMPONENT_REUSE
```typescript
// SOURCE: app/(dashboard)/dashboard/page.tsx:90-130
<Card>
  <div className="flex items-center justify-between">
    <div>
      <p className="text-sm text-neutral-500">Total Jobs</p>
      <p className="text-2xl font-bold">{stats.totalJobs}</p>
    </div>
    <Briefcase className="h-8 w-8 text-brand-500" />
  </div>
</Card>
```

### REALTIME_HOOK
```typescript
// SOURCE: hooks/use-realtime.ts:20-50
useRealtime({
  collection: 'jobs',
  onCreate: (payload) => { /* handle */ },
  onUpdate: (payload) => { /* handle */ },
  onDelete: (payload) => { /* handle */ },
  enabled: !!user?.$id,
});
```

### AUTH_GUARD_PATTERN
```typescript
// SOURCE: app/(dashboard)/layout.tsx:241-248
if (!isAuthenticated && !isLoading) {
  redirect('/sign-in');
}
```

---

## Files to Change

### New Files (Create)

| File | Action | Justification |
|---|---|---|
| `app/(admin)/layout.tsx` | CREATE | Admin layout with sidebar, auth guard, role check |
| `app/(admin)/admin/page.tsx` | CREATE | Admin overview dashboard — real-time stats |
| `app/(admin)/admin/users/page.tsx` | CREATE | User management — list, search, filter |
| `app/(admin)/admin/users/[id]/page.tsx` | CREATE | User detail — view info, login history, devices |
| `app/(admin)/admin/billing/page.tsx` | CREATE | Billing management — revenue, plans, payout |
| `app/(admin)/admin/invitations/page.tsx` | CREATE | Invitation link generator |
| `app/(admin)/admin/announcements/page.tsx` | CREATE | Announcement creator/manager |
| `app/(admin)/admin/content/page.tsx` | CREATE | Content/theme/UI customization |
| `lib/admin-db.ts` | CREATE | Admin database functions — cross-user queries |
| `lib/admin-auth.ts` | CREATE | Admin auth helpers — role check, admin guard |
| `hooks/use-admin.ts` | CREATE | Admin React hook — stats, user list, etc. |
| `types/admin.ts` | CREATE | Admin-specific types |
| `app/api/admin/users/route.ts` | CREATE | API: list users, get user details |
| `app/api/admin/users/[id]/route.ts` | CREATE | API: get/update/ban user |
| `app/api/admin/billing/route.ts` | CREATE | API: revenue stats, plan changes |
| `app/api/admin/invitations/route.ts` | CREATE | API: generate/revoke invitation tokens |
| `app/api/admin/announcements/route.ts` | CREATE | CRUD for announcements |
| `app/api/admin/content/route.ts` | CREATE | API: get/update platform content/themes |
| `app/api/admin/analytics/route.ts` | CREATE | API: real-time traffic, user activity |
| `app/api/admin/stats/route.ts` | CREATE | API: platform-wide statistics |

### Modified Files

| File | Action | Justification |
|---|---|---|
| `types/index.ts` | UPDATE | Add `role` field to User, add AdminUser type |
| `lib/appwrite-config.ts` | UPDATE | Add new collection IDs (announcements, invitations, admin_content) |
| `lib/auth.ts` | UPDATE | Include `role` in getCurrentUser(), add `isAdmin()` helper |
| `hooks/use-auth.ts` | UPDATE | Expose `role` in auth context |
| `app/(dashboard)/layout.tsx` | UPDATE | Add admin nav section conditionally |
| `lib/database.ts` | UPDATE | Add cross-user query functions for admin |
| `context/appwrite-schemas.md` | UPDATE | Document new collections |

---

## NOT Building

- **No separate admin app** — admin lives inside the same Next.js app under `(admin)` route group
- **No team/role management UI** — only super_admin role, no multi-admin hierarchy
- **No real-time chat between admins** — not needed for v1
- **No audit log UI** — backend audit trail only, no admin-facing log viewer yet
- **No automated Stripe payouts via code** — admin uses Stripe Dashboard for actual bank transfers; we provide revenue visibility and plan management
- **No custom domain management** — out of scope
- **No A/B testing framework** — out of scope
- **No content versioning** — simple overwrite, no rollback

---

## Step-by-Step Tasks

### Task 1: Add `role` Field to User Type & Auth

- **ACTION**: Extend User type and auth flow to support super_admin role
- **IMPLEMENT**:
  - Add `role: 'user' | 'super_admin'` to User interface in `types/index.ts`
  - Update `getCurrentUser()` in `lib/auth.ts` to read `role` from DB document
  - Update `resolveField()` to include role with default `'user'`
  - Add `isAdmin(user: User | null): boolean` helper in `lib/auth.ts`
  - Update `hooks/use-auth.ts` to expose `isAdmin` boolean in context
  - Add `role` attribute to `users` collection in `context/appwrite-schemas.md`
- **MIRROR**: `types/index.ts:1-25` (User interface), `lib/auth.ts:23-70` (getCurrentUser)
- **IMPORTS**: `User` from `@/types`
- **GOTCHA**: `role` must be stored in BOTH Appwrite Auth prefs AND the DB collection (follow `updateUserPrefs()` pattern). Auth prefs are read client-side, DB is authoritative.
- **VALIDATE**: `npx tsc --noEmit` passes; `isAdmin()` returns true only for `role === 'super_admin'`

### Task 2: Create Admin Appwrite Collections

- **ACTION**: Define new collections for announcements, invitations, and content
- **IMPLEMENT**:
  - Add to `lib/appwrite-config.ts`:
    ```typescript
    collections: {
      // ... existing ...
      announcements: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ANNOUNCEMENTS || '',
      invitations: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_INVITATIONS || '',
      adminContent: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_ADMIN_CONTENT || '',
    }
    ```
  - Add env vars to `.env.example`
  - Document schemas in `context/appwrite-schemas.md`
- **MIRROR**: `lib/appwrite-config.ts:5-13` (collections config)
- **IMPORTS**: N/A
- **GOTCHA**: Collections must be created in Appwrite Console before the app will work. Document the required attributes clearly.
- **VALIDATE**: Config compiles, env vars documented

### Task 3: Admin Database Functions

- **ACTION**: Create cross-user database query functions using admin SDK
- **IMPLEMENT**: Create `lib/admin-db.ts` with:
  - `getAllUsers(page?: number, limit?: number)` — list all users using `getAdminDatabases().listDocuments()` WITHOUT userId filter
  - `getUserById(userId: string)` — get any user's full profile
  - `updateUserRole(userId: string, role: string)` — change user role
  - `getPlatformStats()` — aggregate counts: total users, users by plan, users by trade
  - `getRevenueStats()` — sum invoices by status, monthly revenue
  - `getRecentUsers(limit: number)` — newest users
  - `searchUsers(query: string)` — search by name/email
  - `createAnnouncement(data)` / `getAnnouncements()` / `deleteAnnouncement(id)`
  - `createInvitation(data)` / `getInvitations()` / `revokeInvitation(id)`
  - `getAdminContent()` / `updateAdminContent(data)`
- **MIRROR**: `lib/database.ts:79-122` (CRUD pattern), `lib/server-appwrite.ts:15-25` (admin SDK)
- **IMPORTS**: `getAdminDatabases` from `@/lib/server-appwrite`, `appwriteConfig` from `@/lib/appwrite-config`, `Query` from `appwrite`
- **GOTCHA**: Admin SDK uses `node-appwrite` (server-side), NOT the client `appwrite` package. These functions must ONLY be called from API routes, never from client components.
- **VALIDATE**: `npx tsc --noEmit` passes; functions have correct return types

### Task 4: Admin API Routes

- **ACTION**: Create protected API routes for all admin operations
- **IMPLEMENT**: Create API routes following existing pattern:
  - `app/api/admin/users/route.ts` — GET (list), with role check
  - `app/api/admin/users/[id]/route.ts` — GET (detail), PATCH (update role)
  - `app/api/admin/billing/route.ts` — GET (revenue stats)
  - `app/api/admin/invitations/route.ts` — POST (generate), GET (list), DELETE (revoke)
  - `app/api/admin/announcements/route.ts` — CRUD
  - `app/api/admin/content/route.ts` — GET/PUT
  - `app/api/admin/analytics/route.ts` — GET (traffic, real-time users)
  - `app/api/admin/stats/route.ts` — GET (platform stats)
- **MIRROR**: `app/api/ai/quote/route.ts:1-30` (API route pattern), `lib/api-auth.ts:1-82` (verifyAuth)
- **IMPORTS**: `verifyAuth` from `@/lib/api-auth`, `NextRequest`, `NextResponse` from `next/server`
- **GOTCHA**: Every admin route MUST check `user.role === 'super_admin'` after `verifyAuth()`. Return 403 if not admin. Never skip this check.
- **VALIDATE**: `npx tsc --noEmit` passes; each route returns proper error for non-admin users

### Task 5: Admin Auth Middleware

- **ACTION**: Create admin role check helper and protect admin routes
- **IMPLEMENT**:
  - Create `lib/admin-auth.ts` with:
    ```typescript
    export async function requireAdmin(request: NextRequest) {
      const { user, error } = await verifyAuth(request);
      if (error || !user) return { user: null, error };
      if (user.role !== 'super_admin') {
        return { user: null, error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
      }
      return { user, error: null };
    }
    ```
  - Use this in all admin API routes instead of `verifyAuth()`
- **MIRROR**: `lib/api-auth.ts:1-30` (verifyAuth pattern)
- **IMPORTS**: `verifyAuth` from `@/lib/api-auth`, `NextRequest`, `NextResponse`
- **GOTCHA**: This is a server-side only module. Never import from client components.
- **VALIDATE**: Non-admin users get 403 on all admin endpoints

### Task 6: Admin Layout & Sidebar

- **ACTION**: Create admin layout with role-guarded sidebar section
- **IMPLEMENT**:
  - Create `app/(admin)/layout.tsx`:
    - Reuse dashboard layout structure (sidebar + topbar + main)
    - Add admin-specific nav items: Overview, Users, Billing, Invitations, Announcements, Content
    - Auth guard: redirect to `/sign-in` if not authenticated, redirect to `/dashboard` if not admin
    - Show "Super Admin" badge in sidebar
  - Update `app/(dashboard)/layout.tsx`:
    - Add conditional admin link in sidebar (only visible when `user.role === 'super_admin'`)
    - Link to `/admin`
- **MIRROR**: `app/(dashboard)/layout.tsx:1-281` (layout structure), lines 23-32 (nav items)
- **IMPORTS**: `useAuth` from `@/hooks/use-auth`, `Link` from `next/link`, icons from `lucide-react`
- **GOTCHA**: Route group `(admin)` is separate from `(dashboard)`. They share no layout by default. Must duplicate the auth guard and base layout structure.
- **VALIDATE**: Admin users see admin nav; regular users see nothing admin-related; unauthenticated users redirect to sign-in

### Task 7: Admin Overview Dashboard

- **ACTION**: Create real-time admin overview with platform stats
- **IMPLEMENT**: Create `app/(admin)/admin/page.tsx`:
  - Stats cards: Total Users, Active Subscriptions, Monthly Revenue, Active Jobs (platform-wide)
  - Users by plan breakdown (free/starter/pro/business counts)
  - Users by trade breakdown
  - Recent signups (last 10)
  - Real-time active users count (using Appwrite realtime or polling)
  - Revenue chart (monthly, last 12 months)
- **MIRROR**: `app/(dashboard)/dashboard/page.tsx:1-246` (dashboard structure, stats cards)
- **IMPORTS**: `useAdmin` hook (to be created), `Card`, `Badge`, `ScrollAnimate` from components
- **GOTCHA**: Data must come from admin API routes, NOT from client-side DB queries (client SDK can't cross-user query). Use `authFetch()` to call `/api/admin/stats`.
- **VALIDATE**: Page loads with real stats; cards show correct numbers; real-time updates work

### Task 8: User Management Page

- **ACTION**: Create user list with search, filter, and detail view
- **IMPLEMENT**:
  - `app/(admin)/admin/users/page.tsx`:
    - Table/list of all users with: name, email, trade, plan, status, created date
    - Search by name/email
    - Filter by plan, trade, status
    - Sort by name, plan, created date
    - Click to view detail
  - `app/(admin)/admin/users/[id]/page.tsx`:
    - Full user profile: all fields
    - Login history (last logins, IP addresses, devices — from Appwrite sessions)
    - Current subscription status
    - Jobs/invoices/quotes count
    - Actions: change role, change plan, ban/unban
- **MIRROR**: `app/(dashboard)/jobs/page.tsx:1-150` (list with filter/sort), `app/(dashboard)/invoices/page.tsx:59-190` (detail modal)
- **IMPORTS**: `Card`, `Badge`, `Button`, `Modal`, `Input` from components
- **GOTCHA**: Appwrite Users API (`getAdminUsers().list()`) returns auth-level data (email, name, status). DB collection returns business data (trade, plan, etc.). Must merge both sources.
- **VALIDATE**: User list loads; search works; detail page shows complete info; role change works

### Task 9: Billing Management Page

- **ACTION**: Create billing overview with revenue tracking and plan management
- **IMPLEMENT**: Create `app/(admin)/admin/billing/page.tsx`:
  - Revenue overview: total revenue, monthly recurring, pending payouts
  - Revenue by plan (how much each plan generates)
  - List of all subscriptions with: user, plan, status, amount, period
  - Plan price management: edit monthly/annual prices for each plan
  - Note: Actual Stripe payouts happen in Stripe Dashboard; this page provides visibility
  - Export revenue data (CSV)
- **MIRROR**: `app/(dashboard)/billing/page.tsx:1-200` (billing UI patterns)
- **IMPORTS**: `Card`, `Badge`, `Button`, `Input` from components, `formatCurrency` from utils
- **GOTCHA**: Plan price changes in `lib/plans.ts` are CODE changes, not DB changes. For dynamic pricing, prices must be stored in Appwrite and loaded at runtime. This requires refactoring `lib/plans.ts` to read from DB instead of hardcoded constants.
- **VALIDATE**: Revenue numbers match Stripe; plan editing works; export generates valid CSV

### Task 10: Invitation Link System

- **ACTION**: Generate unique invitation links that grant free access
- **IMPLEMENT**:
  - `app/(admin)/admin/invitations/page.tsx`:
    - Generate new invitation link (creates token in Appwrite `invitations` collection)
    - List existing invitations: token, email (optional), status, created, used date
    - Revoke/delete invitation
    - Copy link to clipboard
  - `app/(auth)/sign-up/page.tsx` (modify):
    - Check URL for `?invite=TOKEN` parameter
    - If valid token found, auto-apply free plan with extended trial
    - Mark invitation as used after successful sign-up
  - `app/api/admin/invitations/route.ts`:
    - POST: generate token (crypto.randomUUID()), store in DB
    - GET: list all invitations
    - DELETE: revoke token
  - `app/api/auth/validate-invite/route.ts`:
    - POST: validate token, return invitation details
- **MIRROR**: `app/(auth)/sign-up/page.tsx:1-100` (sign-up flow), `lib/database.ts:270-293` (CRUD pattern)
- **IMPORTS**: `crypto` for token generation, `createInvitation`, `getInvitations` from admin DB
- **GOTCHA**: Invitation tokens must be single-use. After sign-up completes, mark as `used: true`. Check both `used` and `expired` status before granting access.
- **VALIDATE**: Generate link → open in incognito → sign up → account gets free plan → token marked used

### Task 11: Announcements System

- **ACTION**: Create/manage platform announcements visible to all users
- **IMPLEMENT**:
  - `app/(admin)/admin/announcements/page.tsx`:
    - Create announcement: title, body, type (info/warning/success), active toggle
    - List existing announcements with edit/delete
    - Preview how it looks
  - `components/announcement-banner.tsx`:
    - Display active announcement at top of dashboard
    - Dismissible (localStorage)
  - Modify `app/(dashboard)/layout.tsx`:
    - Add `<AnnouncementBanner />` below topbar
  - `app/api/admin/announcements/route.ts`:
    - CRUD operations
- **MIRROR**: `components/messages/auto-response-config.tsx:1-50` (config panel pattern)
- **IMPORTS**: `Card`, `Button`, `Badge`, `Modal`, `Input`, `Textarea` from components
- **GOTCHA**: Announcements must be public (readable by all authenticated users, not just admin). Use `role:member` permission on the announcements collection.
- **VALIDATE**: Create announcement → appears on all users' dashboards → dismiss → doesn't reappear

### Task 12: Content & Theme Management

- **ACTION**: Allow super admin to customize platform content, colors, and UX
- **IMPLEMENT**:
  - `app/(admin)/admin/content/page.tsx`:
    - Theme editor: pick primary color, accent color, dark/light defaults
    - Content editor: modify landing page copy, feature descriptions, pricing text
    - Preview changes in real-time
    - Save/publish changes
  - `lib/admin-content.ts`:
    - `getContent()` — fetch from Appwrite `adminContent` collection
    - `updateContent(data)` — save changes
    - Content structure: `{ theme: { primaryColor, accentColor, ... }, copy: { hero, features, ... } }`
  - Modify `components/theme-provider.tsx`:
    - Load custom colors from admin content on mount
    - Apply as CSS custom properties
  - Modify `app/page.tsx` (landing page):
    - Load content from admin settings instead of hardcoded text
- **MIRROR**: `components/theme-provider.tsx:1-30` (theme context), `lib/plans.ts:1-36` (config pattern)
- **IMPORTS**: `useTheme` from theme provider, `Card`, `Input`, `Button`, `Textarea` from components
- **GOTCHA**: Custom colors must work with both dark and light modes. Store separate color values for each mode. Validate contrast ratios.
- **VALIDATE**: Change primary color → all brand-500 elements update → landing page reflects new copy

### Task 13: Real-time Analytics

- **ACTION**: Track and display real-time user activity and traffic
- **IMPLEMENT**:
  - `app/api/admin/analytics/route.ts`:
    - Track page views (simple counter in Appwrite)
    - Track active sessions (Appwrite realtime presence or polling)
    - Return: active users now, total visits today, unique visitors, page views
  - `components/admin/realtime-stats.tsx`:
    - Live counter showing currently active users
    - Traffic graph (last 24h, last 7d)
  - Modify `app/(dashboard)/layout.tsx`:
    - Ping analytics endpoint on mount (fire-and-forget)
    - Track which page user is on
- **MIRROR**: `hooks/use-realtime.ts:20-50` (real-time subscription pattern)
- **IMPORTS**: `useRealtime` from hooks, `Card` from components
- **GOTCHA**: Appwrite doesn't have built-in analytics. Need to write a simple event log to an `analytics` collection and query it. Keep writes minimal to avoid performance impact.
- **VALIDATE**: Open app in 2 browsers → admin sees 2 active users → visit counts increment

### Task 14: Type Definitions & Admin Hook

- **ACTION**: Create admin-specific types and React hook
- **IMPLEMENT**:
  - `types/admin.ts`:
    ```typescript
    export interface PlatformStats {
      totalUsers: number;
      usersByPlan: Record<string, number>;
      usersByTrade: Record<string, number>;
      totalRevenue: number;
      monthlyRevenue: number;
      activeSubscriptions: number;
    }
    export interface Invitation {
      $id: string;
      token: string;
      email?: string;
      usedBy?: string;
      usedAt?: string;
      expiresAt?: string;
      createdAt: string;
      status: 'active' | 'used' | 'revoked' | 'expired';
    }
    export interface Announcement {
      $id: string;
      title: string;
      body: string;
      type: 'info' | 'warning' | 'success';
      active: boolean;
      createdBy: string;
      createdAt: string;
    }
    export interface AdminContent {
      $id: string;
      theme: { primaryColor: string; accentColor: string; ... };
      copy: { hero: string; features: string; ... };
      updatedAt: string;
    }
    ```
  - `hooks/use-admin.ts`:
    - `useAdmin()` hook providing: `stats`, `users`, `invitations`, `announcements`, `isLoading`
    - Fetches from admin API routes using `authFetch()`
    - Provides `refresh()` function
- **MIRROR**: `types/index.ts:1-170` (type definitions), `hooks/use-plan.ts:1-129` (hook pattern)
- **IMPORTS**: `authFetch` from `@/lib/auth-fetch`
- **GOTCHA**: Admin hook must check `user.role === 'super_admin'` before fetching. Return empty data for non-admin users.
- **VALIDATE**: Types compile; hook returns correct data shape

### Task 15: Schema Documentation & Progress Tracker

- **ACTION**: Document all new collections and update progress tracker
- **IMPLEMENT**:
  - Update `context/appwrite-schemas.md`:
    - Add `announcements` collection schema
    - Add `invitations` collection schema
    - Add `adminContent` collection schema
    - Add `analytics` collection schema
    - Update `users` collection with `role` attribute
    - Update relationships diagram
    - Update indexes
  - Update `context/progress-tracker.md` with Phase 34
- **MIRROR**: `context/appwrite-schemas.md` existing structure
- **IMPORTS**: N/A
- **GOTCHA**: Document EVERY attribute, index, and permission. Future developers must be able to set up the Appwrite console from this doc alone.
- **VALIDATE**: Schema doc is complete and accurate

---

## Testing Strategy

### Unit Tests
No test framework is configured. Manual verification only.

### Edge Cases Checklist
- [ ] Non-admin user accessing `/admin` routes → redirected to `/dashboard`
- [ ] Non-admin user calling admin API → 403 Forbidden
- [ ] Expired invitation token → rejected with clear error
- [ ] Already-used invitation token → rejected
- [ ] Revoking invitation after it was sent → link stops working
- [ ] Admin changing own role → prevented (can't demote self)
- [ ] User with active subscription → plan change prorates correctly
- [ ] Empty user list → shows empty state
- [ ] Search with no results → shows "no users found"
- [ ] Content update with invalid colors → validation error
- [ ] Announcement with empty body → rejected
- [ ] Real-time counter with 0 active users → shows "0"
- [ ] Concurrent admin edits → last write wins (acceptable for v1)

---

## Validation Commands

### Static Analysis
```bash
npx tsc --noEmit
```
EXPECT: Zero type errors

### Lint
```bash
npx eslint app/(admin)/ lib/admin-db.ts lib/admin-auth.ts hooks/use-admin.ts types/admin.ts --max-warnings=0
```
EXPECT: Zero errors

### Build
```bash
npm run build
```
EXPECT: All routes compile, no build errors

### Manual Validation
- [ ] Sign in as regular user → no admin nav visible
- [ ] Sign in as super admin → admin nav visible in sidebar
- [ ] Click admin link → admin overview loads with stats
- [ ] Navigate to Users → list loads with all users
- [ ] Click user → detail page shows full info
- [ ] Navigate to Billing → revenue stats load
- [ ] Generate invitation link → copy → open in incognito → sign up → gets free plan
- [ ] Create announcement → appears on all users' dashboards
- [ ] Change theme color → all brand elements update
- [ ] Open app in 2 browsers → admin sees active user count
- [ ] Sign in as non-admin → navigate to /admin via URL → redirected to /dashboard
- [ ] Call admin API as non-admin → 403 response

---

## Acceptance Criteria
- [ ] All 15 tasks completed
- [ ] `npx tsc --noEmit` passes with 0 errors
- [ ] `npm run build` passes
- [ ] Super admin can access all admin pages
- [ ] Non-admin users cannot access admin pages or API
- [ ] Invitation links work end-to-end
- [ ] Announcements display on user dashboards
- [ ] Content/theme changes reflect in real-time
- [ ] Real-time analytics show active users
- [ ] All new Appwrite collections documented in schema doc

## Completion Checklist
- [ ] Code follows existing patterns (API routes, DB functions, UI components)
- [ ] Error handling matches codebase style (try/catch, toast errors)
- [ ] All admin API routes check `role === 'super_admin'`
- [ ] No hardcoded admin credentials or bypasses
- [ ] Schema documentation complete
- [ ] Progress tracker updated
- [ ] No unnecessary scope additions
- [ ] Self-contained — no questions needed during implementation

## Risks
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Appwrite Users API rate limits on large user lists | Medium | Medium | Implement pagination, cache results |
| Dynamic pricing requires refactoring plans.ts | High | High | Phase it — first version uses env vars, DB pricing is v2 |
| Admin SDK permissions may block some queries | Low | High | Test each query in Appwrite Console first |
| Real-time presence may not scale to 1000+ users | Low | Medium | Use polling fallback, limit precision |
| Theme customization may break dark mode contrast | Medium | Medium | Validate colors meet WCAG AA contrast ratios |

## Notes
- **Phased approach recommended**: Tasks 1-6 (role + auth + layout) are foundational. Tasks 7-8 (overview + users) are highest value. Tasks 9-15 can be built incrementally.
- **Stripe payouts**: The actual bank transfer happens in Stripe Dashboard. This plan provides revenue visibility and plan management in the admin panel, not direct bank withdrawals. If direct payout capability is needed later, it requires Stripe Connect integration.
- **Single super admin**: Only one user should have `super_admin` role. The role is set manually in the Appwrite Console (update the user document's `role` field to `"super_admin"`). There's no UI to promote users — this is intentional for security.
- **Security**: Admin routes are protected at both the API level (role check) and UI level (layout guard). Never rely on UI-only protection.
