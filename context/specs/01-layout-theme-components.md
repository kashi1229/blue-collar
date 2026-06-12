# Unit 01: Global Layout, Theme System, and UI Component Library

## Goal

Create the complete design system foundation — Tailwind theme with all color tokens, typography scale, reusable UI components (Button, Card, Input, Badge, Modal, Avatar, Skeleton), the root layout with Geist fonts, globals.css with dark mode support, and responsive layout shell.

## Design

- Dark mode is default, light mode via class toggle
- Brand color: Amber (#F59E0B) — high contrast for field use
- Neutrals: Zinc-based scale for cards, borders, backgrounds
- Typography: Geist Sans (headings + body), Geist Mono (code/technical)
- Touch targets: minimum 44x44px for mobile field use
- Border radius: sm(6px), md(10px), lg(14px), xl(20px), full(9999px)

## Implementation

### Tailwind Configuration (`tailwind.config.ts`)
- Extend colors with brand, neutral, success, error, warning, info tokens
- Add typography scale as font size utilities
- Add custom border radius scale
- Add custom animation keyframes (fadeIn, slideUp, pulse)

### Globals CSS (`app/globals.css`)
- CSS custom properties for all color tokens (light + dark)
- Base body styles with font-family, background, color
- Scrollbar styling for dark mode
- Selection color styling
- Focus-visible ring styles

### UI Components (`components/ui/`)

#### Button
- Variants: primary (brand), secondary (outline), ghost, destructive (red), success (green)
- Sizes: sm (h-8 px-3 text-sm), md (h-10 px-4), lg (h-12 px-6 text-lg)
- States: hover, active (scale-98), disabled (opacity-50), loading (spinner)
- All have transition-colors, focus-visible:ring-2

#### Card
- Props: variant (default, elevated, outlined), padding (sm, md, lg)
- White bg light, neutral-900 bg dark
- border border-neutral-200 dark:border-neutral-800
- rounded-xl, shadow-sm

#### Input
- Props: label, error, icon (left), suffix (right)
- h-10 px-4 rounded-lg border
- focus: ring-2 ring-brand-500/20 border-brand-500
- Error state: border-red-500, error message below

#### Textarea
- Same styling as Input but multi-line
- Resizable, min-h-[120px]

#### Badge
- Variants: default, success, warning, error, info
- Rounded-full, px-2.5 py-0.5 text-xs font-medium

#### Modal
- Overlay with backdrop-blur-sm
- Centered content card with close button
- Escape key and overlay click to close
- Framer Motion enter/exit animations

#### Avatar
-圆形 with fallback to initials
- Sizes: sm (32px), md (40px), lg (56px)
- Cloudinary image URL support

#### Skeleton
- Animated pulse loading placeholder
- Variants: text, circle, rectangle

### Root Layout (`app/layout.tsx`)
- Import Geist fonts with CSS variable injection
- Set html class with font variables + dark class
- Metadata: title "Blue-Collar AI", description
- Body with min-h-screen, bg-background, text-foreground

### Theme Provider
- React context for light/dark mode
- localStorage persistence
- Toggle function exposed via context
- Apply `dark` class to html element

## Dependencies

- framer-motion (already installed)
- lucide-react (already installed)
- clsx, tailwind-merge (already installed)

## Verify When Done

- [ ] All UI components render correctly in both light and dark mode
- [ ] Button variants and sizes all work
- [ ] Input with label, error, icon states
- [ ] Modal opens/closes with animation
- [ ] Avatar displays image or fallback initials
- [ ] Theme toggle switches between light and dark
- [ ] Responsive: components work at 375px and 1440px
- [ ] No TypeScript errors
- [ ] `npm run build` passes
- [ ] `npm run lint` passes
