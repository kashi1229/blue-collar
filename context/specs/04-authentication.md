# Unit 04: Authentication (Sign-In, Sign-Up, Onboarding)

## Goal

Build complete authentication flow — sign-in page, sign-up page, multi-step onboarding (trade selection, business info), auth API routes, and protected route middleware that redirects unauthenticated users.

## Design

- Two-panel layout on desktop: left panel with branding/illustration, right panel with form
- Form-only on mobile (full width)
- Clean, minimal forms with large touch targets
- Error states inline below each field
- Loading spinner on submit button
- Amber brand accent on form focus states

## Implementation

### Auth Layout (`app/(auth)/layout.tsx`)
- Two-panel split on desktop (50/50)
- Left panel: dark bg with logo, tagline, decorative elements
- Right panel: centered form on white/dark bg
- Mobile: single column, form only with back-to-home link

### Sign-In Page (`app/(auth)/sign-in/page.tsx`)
- Email input (with mail icon)
- Password input (with lock icon, show/hide toggle)
- "Remember me" checkbox
- "Sign In" primary button
- "Forgot password?" link
- "Don't have an account? Sign up" link
- Form validation with Zod + react-hook-form
- Calls Appwrite createEmailPasswordSession
- On success: redirect to /dashboard
- Error handling: "Invalid email or password" toast

### Sign-Up Page (`app/(auth)/sign-up/page.tsx`)
- Full name input
- Email input
- Password input (with strength indicator)
- Confirm password input
- "I agree to Terms of Service" checkbox
- "Create Account" primary button
- "Already have an account? Sign in" link
- Form validation with Zod
- Calls Appwrite create() then createEmailPasswordSession
- On success: redirect to /onboarding
- Password requirements shown: 8+ chars, 1 uppercase, 1 number

### Onboarding Flow (`app/(auth)/onboarding/page.tsx`)
- Multi-step form (3 steps with progress indicator)
- Step 1: Trade Selection
  - Grid of trade cards: Electrician, Plumber, HVAC, General Contractor
  - Each card: icon, name, description
  - Select one to continue
- Step 2: Business Info
  - Business name input
  - Phone number input
  - Service area (city/state) input
  - Years of experience dropdown
- Step 3: Confirmation
  - Summary of selections
  - "Complete Setup" button
  - "Skip for now" link
- Saves to Appwrite user preferences
- On completion: redirect to /dashboard

### Auth API Routes (`app/api/auth/`)
- POST /api/auth/session — Create session (login)
- POST /api/auth/register — Create account
- DELETE /api/auth/session — Destroy session (logout)
- GET /api/auth/me — Get current user

### Protected Route Component (`components/layout/protected-route.tsx`)
- Wraps dashboard routes
- Checks auth state via useAuth hook
- Shows loading skeleton while checking
- Redirects to /sign-in if not authenticated

## Dependencies

- react-hook-form + @hookform/resolvers + zod (installed)
- appwrite (installed)
- lucide-react (installed)

## Verify When Done

- [ ] Sign-in form validates all fields
- [ ] Sign-up creates account and logs in
- [ ] Password strength indicator works
- [ ] Onboarding saves user preferences
- [ ] Progress indicator shows correct step
- [ ] Trade selection cards are visually distinct
- [ ] Redirect to /dashboard after successful auth
- [ ] Redirect to /sign-in when accessing protected routes
- [ ] Error messages display for invalid credentials
- [ ] Loading states show during form submission
- [ ] Responsive at mobile and desktop
- [ ] `npm run build` passes
