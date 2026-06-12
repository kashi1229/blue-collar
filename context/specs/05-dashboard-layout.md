# Unit 05: Dashboard Layout with Sidebar Navigation

## Goal

Build the dashboard layout shell — sidebar navigation (desktop), bottom navigation (mobile), top bar with search/notifications/avatar, main content area, and redirect logic for unauthenticated users.

## Design

- Sidebar: fixed left, w-64, dark-950 bg, full height
- Bottom nav: fixed bottom on mobile, 5 icon tabs
- Top bar: h-16, sticky top, blur backdrop
- Main content: ml-64 on desktop, mb-16 on mobile
- Active nav item: brand-500 bg/10, brand-500 text, brand-500 left border
- Inactive: neutral-500 text, hover neutral-800 bg

## Implementation

### Dashboard Layout (`app/(dashboard)/layout.tsx`)
- Wraps all dashboard pages
- Uses ProtectedRoute wrapper
- Renders Sidebar + TopBar + main content area
- Responsive: sidebar hidden on mobile, bottom nav shown

### Sidebar (`components/layout/sidebar.tsx`)
- Fixed left, w-64, h-screen, bg-neutral-950
- Top: Logo + app name
- Navigation items with icons:
  - Dashboard (LayoutDashboard)
  - Voice Estimator (Mic)
  - Code Lookup (Search)
  - Invoices (FileText)
  - Parts (Package)
  - Messages (MessageSquare)
  - Job History (Clock)
  - Settings (Settings)
- Each item: icon + label, active state with brand accent
- Bottom: user avatar + name + plan badge, logout button
- Collapsible on tablet (icon-only mode)

### Bottom Nav (`components/layout/bottom-nav.tsx`)
- Fixed bottom, h-16, shown only on mobile
- 5 primary tabs: Dashboard, Estimator, Invoices, Messages, More
- Active: brand-500 text, inactive: neutral-500
- Badge indicators for unread items

### Top Bar (`components/layout/top-bar.tsx`)
- Sticky top, h-16, bg-white/80 dark:bg-neutral-950/80 backdrop-blur-md
- Left: page title (dynamic based on route)
- Center: search input (cmd+k style)
- Right: notification bell with badge, user avatar dropdown
- Avatar dropdown: Profile, Settings, Logout

### Dashboard Home (`app/(dashboard)/dashboard/page.tsx`)
- Welcome message with user name
- Stats cards row: Total Jobs, Revenue This Month, Pending Invoices, Active Quotes
- Recent activity feed (last 5 items)
- Quick action buttons: New Estimate, New Invoice, Search Codes
- Earnings chart placeholder (simple bar)

### Redirect Component (`components/layout/auth-guard.tsx`)
- Client component that checks auth
- Shows loading spinner during check
- Redirects to /sign-in if not authenticated
- Renders children if authenticated

## Dependencies

- lucide-react (installed)
- framer-motion (installed)

## Verify When Done

- [ ] Sidebar renders with all navigation items
- [ ] Active route highlights correctly
- [ ] Bottom nav shows on mobile, hidden on desktop
- [ ] Top bar shows page title and user info
- [ ] Search input renders (non-functional for now)
- [ ] User avatar dropdown works
- [ ] Logout clears session and redirects
- [ ] Dashboard home shows stats cards
- [ ] Redirect to /sign-in when unauthenticated
- [ ] Responsive at 375px, 768px, 1024px, 1440px
- [ ] `npm run build` passes
