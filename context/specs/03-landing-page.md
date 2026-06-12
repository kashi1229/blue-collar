# Unit 03: Landing / Marketing Page

## Goal

Build a professional, conversion-optimized landing page with hero section, features grid, pricing table, testimonials, and CTA footer — all with scroll animations using Framer Motion.

## Design

- Hero: Large headline "Stop Chasing Paperwork. Start Chasing Opportunities." with gradient amber accent
- Full-width sections with alternating backgrounds (white/dark-900)
- Max-w-6xl centered content
- Scroll-triggered fade-in-up animations on all sections
- Mobile-first responsive design
- Sticky navbar with blur backdrop on scroll

## Implementation

### Navbar (`components/landing/navbar.tsx`)
- Fixed top, z-50
- Transparent initially, backdrop-blur-md on scroll
- Logo (left), nav links (center), CTA button (right)
- Mobile: hamburger menu with slide-in drawer
- Links: Features, Pricing, About, Sign In
- CTA: "Get Started Free" button

### Hero Section (`components/landing/hero.tsx`)
- Full viewport height (min-h-screen)
- Gradient background: dark-950 to dark-900 with subtle amber glow
- Headline: "Your Trade. Your Voice. Your Business — Automated."
- Subheadline explaining the 6 features in one sentence
- Two CTAs: "Start Free Trial" (primary), "Watch Demo" (secondary)
- Animated stats row: "2-3 hours saved daily", "7M+ electricians", "#1 voice-first tool"
- Decorative grid pattern overlay

### Features Section (`components/landing/features.tsx`)
- Section title: "Everything You Need. Nothing You Don't."
- 3-column grid (1 on mobile) of feature cards
- Each card: icon, title, 2-line description
- Features: Voice Estimator, Code Lookup, Invoice & Payment, Parts Assistant, Client Texting AI, Job History
- Cards have hover lift effect and brand-500 icon color

### How It Works Section (`components/landing/how-it-works.tsx`)
- 3-step process with connecting lines
- Step 1: "Speak Your Job" — mic icon
- Step 2: "AI Does the Work" — sparkle icon
- Step 3: "Get Paid Faster" — dollar icon
- Animated number badges (1, 2, 3)

### Pricing Section (`components/landing/pricing.tsx`)
- 3 pricing cards: Starter ($49), Pro ($99, highlighted), Business ($199)
- Feature checklist for each plan
- Pro card has "Most Popular" badge and brand-500 border
- CTA button per card
- Annual discount toggle

### Testimonials Section (`components/landing/testimonials.tsx`)
- 3 testimonial cards with avatar, name, trade, quote
- Star ratings
- "Trusted by 500+ electricians" headline

### CTA Footer Section (`components/landing/cta.tsx`)
- Full-width amber gradient background
- "Ready to Work Smarter?" headline
- Email input + "Get Early Access" button
- "No credit card required. Free for 14 days."

### Footer (`components/landing/footer.tsx`)
- 4-column layout: Product, Company, Resources, Legal
- Bottom bar with copyright and social links

### Landing Page (`app/page.tsx`)
- Compose all sections in order
- Wrap each in Motion.div with viewport-triggered animations
- staggerChildren: 0.1 for sequential reveals

## Dependencies

- framer-motion (installed)
- lucide-react (installed)

## Verify When Done

- [ ] All 7 sections render correctly
- [ ] Navbar becomes opaque on scroll
- [ ] Mobile hamburger menu works
- [ ] All scroll animations trigger on viewport entry
- [ ] Pricing cards display correct data
- [ ] Responsive at 375px, 768px, 1024px, 1440px
- [ ] No layout shifts or overflow issues
- [ ] Dark mode works throughout
- [ ] `npm run build` passes
