# UI Context — Blue-Collar AI

## Design Language

Industrial-grade, minimal, professional. Built for electricians in the field — high contrast, large touch targets, clear hierarchy. Dark mode is the default (field workers prefer dark interfaces).

## Color Tokens

### Brand Colors
| Token | Value | Usage |
|---|---|---|
| --brand-500 | #F59E0B (Amber) | Primary actions, CTAs, accent |
| --brand-600 | #D97706 | Hover state for primary |
| --brand-700 | #B45309 | Active/pressed state |
| --brand-400 | #FBBF24 | Light accent, highlights |

### Neutral Palette
| Token | Value | Usage |
|---|---|---|
| --neutral-50 | #FAFAFA | Light mode background |
| --neutral-100 | #F5F5F5 | Light mode cards |
| --neutral-200 | #E5E5E5 | Borders, dividers |
| --neutral-300 | #D4D4D4 | Disabled elements |
| --neutral-400 | #A3A3A3 | Placeholder text |
| --neutral-500 | #737373 | Secondary text |
| --neutral-600 | #525252 | Muted text |
| --neutral-700 | #404040 | Dark mode text |
| --neutral-800 | #262626 | Dark mode cards |
| --neutral-900 | #171717 | Dark mode background |
| --neutral-950 | #0A0A0A | Deepest background |

### Semantic Colors
| Token | Value | Usage |
|---|---|---|
| --success-500 | #22C55E | Success states, completed |
| --error-500 | #EF4444 | Errors, destructive actions |
| --warning-500 | #F59E0B | Warnings, pending states |
| --info-500 | #3B82F6 | Informational, links |

## Typography

### Font Stack
- **Headings**: Geist Sans (already in project via next/font)
- **Body**: Geist Sans
- **Mono**: Geist Mono (code, technical data)

### Type Scale
| Name | Size | Weight | Line Height | Usage |
|---|---|---|---|---|
| display | 3rem (48px) | 700 | 1.1 | Hero headlines |
| h1 | 2.25rem (36px) | 700 | 1.2 | Page titles |
| h2 | 1.875rem (30px) | 600 | 1.3 | Section headings |
| h3 | 1.5rem (24px) | 600 | 1.4 | Card titles |
| h4 | 1.25rem (20px) | 600 | 1.5 | Subheadings |
| body-lg | 1.125rem (18px) | 400 | 1.6 | Large body text |
| body | 1rem (16px) | 400 | 1.5 | Default body text |
| body-sm | 0.875rem (14px) | 400 | 1.5 | Small body, labels |
| caption | 0.75rem (12px) | 400 | 1.4 | Captions, timestamps |

## Spacing Scale

Follow Tailwind's default spacing: 0, 1 (4px), 2 (8px), 3 (12px), 4 (16px), 5 (20px), 6 (24px), 8 (32px), 10 (40px), 12 (48px), 16 (64px), 20 (80px), 24 (96px)

## Border Radius

| Token | Value | Usage |
|---|---|---|
| --radius-sm | 6px | Small elements (badges, chips) |
| --radius-md | 10px | Cards, inputs |
| --radius-lg | 14px | Modals, large cards |
| --radius-xl | 20px | Hero sections |
| --radius-full | 9999px | Buttons, avatars |

## Component Conventions

### Buttons
- Primary: brand-500 bg, white text, hover brand-600
- Secondary: transparent bg, brand-500 text, brand-500 border
- Ghost: transparent, neutral-600 text, neutral-100 hover bg
- Sizes: sm (h-8, px-3), md (h-10, px-4), lg (h-12, px-6)
- All buttons have transition-colors, focus-visible ring

### Cards
- White bg (light) / neutral-900 bg (dark)
- border border-neutral-200 (light) / border-neutral-800 (dark)
- rounded-xl p-6
- Subtle shadow: shadow-sm

### Inputs
- h-10 px-4 rounded-lg
- border border-neutral-300 (light) / border-neutral-700 (dark)
- focus: ring-2 ring-brand-500/20 border-brand-500
- placeholder: text-neutral-400

### Sidebar Navigation
- Fixed left sidebar on desktop (w-64)
- Bottom navigation on mobile
- Active item: brand-500 bg/10, brand-500 text, brand-500 left border
- Inactive: neutral-600 text, transparent hover bg

## Layout Patterns

### Landing Page
- Full-width hero with gradient background
- Centered content, max-w-6xl
- Feature grid: 3 columns desktop, 1 column mobile
- Sticky navbar with blur backdrop

### Dashboard
- Sidebar (desktop) / bottom nav (mobile)
- Main content area with max-w-7xl
- Top bar with search, notifications bell, user avatar
- Content padding: p-6 desktop, p-4 mobile

### Mobile-First
- All layouts start at 375px width
- Touch targets minimum 44x44px
- Bottom navigation for primary nav on mobile
- Swipe gestures where appropriate

## Animation Tokens

- **Transition duration**: 150ms (fast), 200ms (normal), 300ms (slow)
- **Easing**: ease-in-out for most, ease-out for entrances
- **Scroll animations**: fade-in-up with 20ms stagger between elements
- **Micro-interactions**: scale(0.98) on press, scale(1.02) on hover for cards
- **Page transitions**: fade-in with slight upward slide

## Icons

- Library: Lucide React
- Default size: 20x20 (w-5 h-5)
- Small: 16x16 (w-4 h-4)
- Large: 24x24 (w-6 h-6)
- Color: inherit from parent text color
