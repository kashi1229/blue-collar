'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Mic, Search, FileText, Package, MessageSquare, Clock,
  Zap, Star, ArrowRight, CheckCircle2,
  Menu, X, ChevronRight, Play, TrendingUp, Users, DollarSign,
  Sun, Moon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useTheme } from '@/components/theme-provider';
import { cn } from '@/lib/utils';

// ─── Navbar ──────────────────────────────────────────────

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Pricing', href: '#pricing' },
  ];

  return (
    <nav
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled
          ? 'bg-white/80 dark:bg-neutral-950/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 shadow-sm'
          : 'bg-transparent'
      )}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-brand-500 flex items-center justify-center">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-lg text-neutral-900 dark:text-white">
              Blue-Collar<span className="text-brand-500">AI</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            {navLinks.map(link => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <Link href="/sign-in">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm">Get Started Free</Button>
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden bg-white dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 px-4 py-4 space-y-3"
        >
          {navLinks.map(link => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-medium text-neutral-600 dark:text-neutral-400 py-2"
            >
              {link.label}
            </a>
          ))}
          <div className="flex gap-2 pt-2">
            <Link href="/sign-in" className="flex-1">
              <Button variant="secondary" size="sm" className="w-full">Sign In</Button>
            </Link>
            <Link href="/sign-up" className="flex-1">
              <Button size="sm" className="w-full">Get Started</Button>
            </Link>
          </div>
        </motion.div>
      )}
    </nav>
  );
}

// ─── Hero ────────────────────────────────────────────────

function Hero() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background layers */}
      <div className="absolute inset-0 bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950" />
      <div className="absolute inset-0 opacity-30" style={{
        backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.15) 0%, transparent 50%)',
      }} />
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
        backgroundSize: '64px 64px',
      }} />

      {/* Floating decorative elements */}
      <div className="absolute top-1/4 left-10 w-2 h-2 bg-brand-400/20 rounded-full animate-pulse" />
      <div className="absolute top-1/3 right-20 w-3 h-3 bg-brand-400/10 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
      <div className="absolute bottom-1/4 left-1/4 w-1.5 h-1.5 bg-brand-400/15 rounded-full animate-pulse" style={{ animationDelay: '2s' }} />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="text-center"
        >
          <Badge className="mb-6 bg-brand-500/10 text-brand-400 border-brand-500/20">
            <Zap className="h-3 w-3 mr-1" />
            Built for Trade Pros
          </Badge>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-tight tracking-tight">
            Your Trade. Your Voice.
            <br />
            <span className="text-brand-400">Automated.</span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed">
            Stop losing 3 hours a day to paperwork. Describe a job out loud, and AI generates
            professional quotes, looks up codes, and gets you paid faster.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/sign-up">
              <Button size="lg" className="text-base px-8 shadow-lg shadow-brand-500/20">
                Start Free Trial
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button variant="secondary" size="lg" className="text-base px-8 border-neutral-700 text-neutral-300 hover:bg-neutral-800">
              <Play className="h-4 w-4" />
              Watch Demo
            </Button>
          </div>

          {/* Trust badges */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-neutral-500">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-success-500" />
              No credit card required
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-success-500" />
              Cancel anytime
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-success-500" />
              14-day free trial
            </span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto"
          >
            {[
              { icon: Clock, value: '2-3 hrs', label: 'Saved Daily' },
              { icon: Users, value: '7M+', label: 'Trade Pros' },
              { icon: TrendingUp, value: '#1', label: 'Voice-First Tool' },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <stat.icon className="h-5 w-5 text-brand-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">{stat.value}</div>
                <div className="text-xs text-neutral-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── Features ────────────────────────────────────────────

const features = [
  {
    icon: Mic,
    number: '01',
    title: 'Voice Estimator',
    description: 'Describe a job out loud. AI generates a professional quote with line items in seconds.',
    href: '/features/voice-estimator',
  },
  {
    icon: Search,
    number: '02',
    title: 'Code Lookup',
    description: 'Ask any building code question. Get instant NEC answers with section references.',
    href: '/features/code-lookup',
  },
  {
    icon: FileText,
    number: '03',
    title: 'Invoice & Payment',
    description: 'Auto-generate invoices from completed jobs. Collect payments via Stripe.',
    href: '/features/invoice-payment',
  },
  {
    icon: Package,
    number: '04',
    title: 'Parts Assistant',
    description: 'Describe what you need. AI finds exact part numbers and supplier availability.',
    href: '/features/parts-assistant',
  },
  {
    icon: MessageSquare,
    number: '05',
    title: 'Client Texting AI',
    description: 'Auto-respond to client texts while you\'re on the job. Never miss a lead.',
    href: '/features/client-texting',
  },
  {
    icon: Clock,
    number: '06',
    title: 'Job History',
    description: 'Every job, every client, searchable by voice. Your entire business in one place.',
    href: '/features/job-history',
  },
];

function Features() {
  return (
    <section id="features" className="py-24 bg-white dark:bg-neutral-950">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollAnimate>
          <div className="text-center mb-16">
            <Badge className="mb-4">Features</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">
              Everything You Need.
              <br />
              Nothing You Don&apos;t.
            </h2>
            <p className="mt-4 text-lg text-neutral-500 max-w-xl mx-auto">
              Six powerful tools built specifically for trade professionals.
            </p>
          </div>
        </ScrollAnimate>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <ScrollAnimate key={i} delay={i * 0.1}>
              <Link href={feature.href} className="block">
                <Card className="h-full hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group cursor-pointer relative overflow-hidden">
                  {/* Gradient accent line */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-400 to-brand-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                  <div className="flex items-start justify-between mb-4">
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-brand-500/10 to-brand-500/5 flex items-center justify-center group-hover:from-brand-500/20 group-hover:to-brand-500/10 transition-all">
                      <feature.icon className="h-6 w-6 text-brand-500" />
                    </div>
                    <span className="text-xs font-mono text-neutral-300 dark:text-neutral-700">{feature.number}</span>
                  </div>
                  
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-neutral-500 dark:text-neutral-400 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                  
                  <div className="mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                    <span className="text-xs font-medium text-brand-500 group-hover:text-brand-600 transition-colors flex items-center gap-1">
                      Learn more <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </Card>
              </Link>
            </ScrollAnimate>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── How It Works ────────────────────────────────────────

const steps = [
  {
    number: '01',
    title: 'Speak Your Job',
    description: 'Tap the mic and describe the job in plain English. No typing needed.',
    icon: Mic,
    details: 'Voice-to-text powered by AI',
  },
  {
    number: '02',
    title: 'AI Does the Work',
    description: 'AI generates quotes, looks up codes, finds parts, and drafts messages.',
    icon: Zap,
    details: 'Instant, accurate results',
  },
  {
    number: '03',
    title: 'Get Paid Faster',
    description: 'Send professional invoices. Collect payments instantly via Stripe.',
    icon: DollarSign,
    details: 'Secure, fast payments',
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 bg-neutral-50 dark:bg-neutral-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollAnimate>
          <div className="text-center mb-16">
            <Badge className="mb-4">How It Works</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">
              Three Steps to Smarter Business
            </h2>
          </div>
        </ScrollAnimate>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {/* Connecting line */}
          <div className="hidden md:block absolute top-20 left-[20%] right-[20%] h-0.5">
            <div className="h-full bg-gradient-to-r from-brand-200 via-brand-400 to-brand-200 dark:from-brand-800 dark:via-brand-500 dark:to-brand-800" />
            {/* Animated dot */}
            <div className="absolute top-1/2 left-0 w-2 h-2 bg-brand-500 rounded-full -translate-y-1/2 animate-pulse" />
          </div>

          {steps.map((step, i) => (
            <ScrollAnimate key={i} delay={i * 0.15}>
              <div className="relative text-center">
                <div className="relative z-10 mx-auto mb-6">
                  <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center mx-auto shadow-lg shadow-brand-500/20">
                    <step.icon className="h-8 w-8 text-white" />
                  </div>
                  <div className="absolute -top-2 -right-2 h-7 w-7 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-bold flex items-center justify-center">
                    {step.number}
                  </div>
                </div>
                <h3 className="text-xl font-semibold text-neutral-900 dark:text-white mb-2">
                  {step.title}
                </h3>
                <p className="text-neutral-500 dark:text-neutral-400 text-sm leading-relaxed max-w-xs mx-auto">
                  {step.description}
                </p>
                <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-2">
                  {step.details}
                </p>
              </div>
            </ScrollAnimate>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Pricing ─────────────────────────────────────────────

const plans = [
  {
    name: 'Free',
    monthlyPrice: 0,
    description: 'Try Blue-Collar AI with limited features',
    features: [
      { text: 'Voice Estimator (5 jobs/mo)', included: true },
      { text: 'Invoice & Payments (3/mo)', included: true },
      { text: 'Job History (5 jobs/mo)', included: true },
      { text: 'Code Lookup', included: false },
      { text: 'Parts Assistant', included: false },
      { text: 'Client Texting AI', included: false },
    ],
    cta: 'Get Started Free',
    highlighted: false,
  },
  {
    name: 'Starter',
    monthlyPrice: 49,
    description: 'For solo trade pros getting started',
    features: [
      { text: 'Everything in Free', included: true },
      { text: '50 jobs, 50 quotes, 30 invoices/mo', included: true },
      { text: 'Code Lookup (10/mo)', included: true },
      { text: 'Parts Assistant (10/mo)', included: true },
      { text: 'Email support', included: true },
      { text: 'Client Texting AI', included: false },
    ],
    cta: 'Start Free Trial',
    highlighted: false,
  },
  {
    name: 'Pro',
    monthlyPrice: 99,
    description: 'For growing trade businesses',
    features: [
      { text: 'Everything in Starter', included: true },
      { text: 'Unlimited jobs, quotes, invoices', included: true },
      { text: 'Unlimited Code Lookup & Parts', included: true },
      { text: 'Client Texting AI (50/mo)', included: true },
      { text: 'Priority support', included: true },
      { text: 'Custom branding', included: true },
    ],
    cta: 'Start Free Trial',
    highlighted: true,
  },
  {
    name: 'Business',
    monthlyPrice: 199,
    description: 'For teams and contractors',
    features: [
      { text: 'Everything in Pro', included: true },
      { text: 'Unlimited Client Texting AI', included: true },
      { text: 'Team accounts (5 users)', included: true },
      { text: 'Advanced analytics', included: true },
      { text: 'API access', included: true },
      { text: 'Dedicated support', included: true },
    ],
    cta: 'Contact Sales',
    highlighted: false,
  },
];

function Pricing() {
  return (
    <section id="pricing" className="py-24 bg-white dark:bg-neutral-950">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollAnimate>
          <div className="text-center mb-16">
            <Badge className="mb-4">Pricing</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">
              Simple, Transparent Pricing
            </h2>
            <p className="mt-4 text-lg text-neutral-500 max-w-xl mx-auto">
              Start free. Upgrade when you&apos;re ready. No hidden fees.
            </p>
          </div>
        </ScrollAnimate>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {plans.map((plan, i) => (
            <ScrollAnimate key={i} delay={i * 0.1}>
              <Card
                className={cn(
                  'h-full flex flex-col relative',
                  plan.highlighted && 'border-brand-500 shadow-lg shadow-brand-500/10 ring-1 ring-brand-500'
                )}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-sm">
                      Most Popular
                    </Badge>
                  </div>
                )}
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-neutral-900 dark:text-white">
                    {plan.name}
                  </h3>
                  <p className="text-sm text-neutral-500 mt-1">{plan.description}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-neutral-900 dark:text-white">
                      {plan.monthlyPrice === 0 ? 'Free' : `$${plan.monthlyPrice}`}
                    </span>
                    {plan.monthlyPrice > 0 && <span className="text-neutral-500">/mo</span>}
                  </div>
                </div>

                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((feature, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className={cn(
                        "h-4 w-4 mt-0.5 shrink-0",
                        feature.included ? "text-success-500" : "text-neutral-300 dark:text-neutral-600"
                      )} />
                      <span className={feature.included ? "text-neutral-600 dark:text-neutral-400" : "text-neutral-400 dark:text-neutral-500"}>
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link href="/sign-up">
                  <Button
                    variant={plan.highlighted ? 'primary' : 'secondary'}
                    className="w-full"
                  >
                    {plan.cta}
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </Link>
              </Card>
            </ScrollAnimate>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Testimonials ────────────────────────────────────────

const testimonials = [
  {
    name: 'Mike Rodriguez',
    trade: 'Master Electrician',
    experience: '15 years',
    initials: 'MR',
    color: 'bg-brand-500',
    quote: 'I used to spend 2 hours every night writing quotes. Now I do it in 30 seconds between jobs. This app paid for itself on day one.',
    rating: 5,
  },
  {
    name: 'Sarah Chen',
    trade: 'Licensed Plumber',
    experience: '8 years',
    initials: 'SC',
    color: 'bg-info-500',
    quote: 'The code lookup feature is a game-changer. I can look up IPC references on the spot instead of calling the inspector. Saves me hours every week.',
    rating: 5,
  },
  {
    name: 'James Walker',
    trade: 'HVAC Technician',
    experience: '12 years',
    initials: 'JW',
    color: 'bg-success-500',
    quote: 'My clients love getting professional quotes instantly. I\'ve closed 40% more jobs since I started using Blue-Collar AI.',
    rating: 5,
  },
];

function Testimonials() {
  return (
    <section className="py-24 bg-neutral-50 dark:bg-neutral-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollAnimate>
          <div className="text-center mb-16">
            <Badge className="mb-4">Testimonials</Badge>
            <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">
              Trusted by Trade Pros
            </h2>
          </div>
        </ScrollAnimate>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <ScrollAnimate key={i} delay={i * 0.1}>
              <Card className="h-full flex flex-col hover:shadow-md transition-shadow">
                {/* Quote mark */}
                <div className="text-4xl text-brand-500/20 font-serif leading-none mb-2">&ldquo;</div>
                
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="h-4 w-4 fill-brand-400 text-brand-400" />
                  ))}
                </div>
                
                <p className="text-neutral-600 dark:text-neutral-400 text-sm leading-relaxed flex-1">
                  {t.quote}
                </p>
                
                <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center gap-3">
                  <div className={cn("h-10 w-10 rounded-full flex items-center justify-center text-white text-sm font-medium", t.color)}>
                    {t.initials}
                  </div>
                  <div>
                    <div className="font-medium text-neutral-900 dark:text-white text-sm">
                      {t.name}
                    </div>
                    <div className="text-xs text-neutral-500">{t.trade}, {t.experience}</div>
                  </div>
                </div>
              </Card>
            </ScrollAnimate>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── CTA ─────────────────────────────────────────────────

function CTA() {
  return (
    <section className="py-24 bg-gradient-to-br from-brand-600 via-brand-500 to-brand-600 relative overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10" style={{
        backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
        backgroundSize: '32px 32px',
      }} />
      
      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <ScrollAnimate>
          <Badge className="mb-6 bg-white/10 text-white border-white/20">
            Limited Time Offer
          </Badge>
          
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Ready to Work Smarter?
          </h2>
          <p className="text-lg text-brand-100 mb-8 max-w-xl mx-auto">
            Join 500+ trade professionals who are saving hours every week. Start your free trial today.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
            <input
              type="email"
              placeholder="Enter your email"
              className="w-full sm:flex-1 h-12 px-4 rounded-lg bg-white/10 border border-white/20 text-white placeholder:text-brand-200 focus:outline-none focus:ring-2 focus:ring-white/30 focus:bg-white/15 transition-all"
            />
            <Button size="lg" className="w-full sm:w-auto bg-white text-brand-600 hover:bg-brand-50 shadow-lg">
              Get Early Access
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm text-brand-100">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              No credit card required
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              Free for 14 days
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              Cancel anytime
            </span>
          </div>
        </ScrollAnimate>
      </div>
    </section>
  );
}

// ─── Footer ──────────────────────────────────────────────

function Footer() {
  return (
    <footer className="py-12 bg-neutral-950 border-t border-neutral-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          <div>
            <h4 className="font-semibold text-white text-sm mb-4">Product</h4>
            <ul className="space-y-2">
              {['Features', 'Pricing', 'Integrations', 'API'].map(item => (
                <li key={item}>
                  <a href="#" className="text-sm text-neutral-400 hover:text-white transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white text-sm mb-4">Company</h4>
            <ul className="space-y-2">
              {['About', 'Blog', 'Careers', 'Contact'].map(item => (
                <li key={item}>
                  <a href="#" className="text-sm text-neutral-400 hover:text-white transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white text-sm mb-4">Resources</h4>
            <ul className="space-y-2">
              {['Documentation', 'Help Center', 'Community', 'Status'].map(item => (
                <li key={item}>
                  <a href="#" className="text-sm text-neutral-400 hover:text-white transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white text-sm mb-4">Legal</h4>
            <ul className="space-y-2">
              {['Privacy', 'Terms', 'Security', 'Cookies'].map(item => (
                <li key={item}>
                  <a href="#" className="text-sm text-neutral-400 hover:text-white transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-brand-500 flex items-center justify-center">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-semibold text-white">
              Blue-Collar<span className="text-brand-400">AI</span>
            </span>
          </div>
          
          <p className="text-xs text-neutral-500">
            &copy; 2026 Blue-Collar AI. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

// ─── Main Landing Page ───────────────────────────────────

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <Hero />
      <Features />
      <HowItWorks />
      <Pricing />
      <Testimonials />
      <CTA />
      <Footer />
    </div>
  );
}
