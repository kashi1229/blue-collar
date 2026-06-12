# Unit 12: Settings & Profile Pages

## Goal

Build settings and profile management — profile editing, business info, plan management, notification preferences, Cloudinary avatar upload, and account deletion.

## Design

- Settings page with tabbed navigation: Profile, Business, Billing, Notifications, Account
- Each tab is a form with save button
- Avatar upload with crop preview
- Plan comparison card
- Danger zone for account deletion

## Implementation

### Settings Page (`app/(dashboard)/settings/page.tsx`)
- Tabbed layout: Profile | Business | Billing | Notifications | Account
- Active tab highlighted with brand color

### Profile Tab (`components/settings/profile-tab.tsx`)
- Avatar upload (click to change, preview circle)
- Full name input
- Email display (read-only)
- Phone number input
- Save button
- Cloudinary upload on avatar change

### Business Tab (`components/settings/business-tab.tsx`)
- Business name input
- Trade selector dropdown
- Service area input
- Years of experience dropdown
- Business license number (optional)
- Save button

### Billing Tab (`components/settings/billing-tab.tsx`)
- Current plan display card (Starter/Pro/Business)
- Plan comparison table
- "Upgrade Plan" / "Downgrade" buttons
- Payment method display (Stripe)
- Invoice history (link to invoices page)
- "Cancel Subscription" button (with confirmation)

### Notifications Tab (`components/settings/notifications-tab.tsx`)
- Toggle: Email notifications
- Toggle: SMS notifications
- Toggle: Push notifications
- Toggle: Marketing emails
- Business hours setting
- Save button

### Account Tab (`components/settings/account-tab.tsx`)
- Change password section
- Two-factor authentication toggle
- Connected accounts (Google, etc.)
- Export data button
- Delete account button (with confirmation modal)
- Danger zone styling (red border)

### Avatar Upload Component (`components/settings/avatar-upload.tsx`)
-圆形 preview with current image or initials
- Click to open file picker
- Upload to Cloudinary
- Preview before save
- Loading spinner during upload

## Dependencies

- cloudinary (for upload utils)

## Verify When Done

- [ ] All tabs render correctly
- [ ] Profile form saves changes
- [ ] Avatar upload works via Cloudinary
- [ ] Business info saves
- [ ] Plan display shows correct current plan
- [ ] Notification toggles save
- [ ] Change password flow works
- [ ] Delete account shows confirmation
- [ ] Danger zone is visually distinct
- [ ] Responsive at mobile and desktop
- [ ] `npm run build` passes
