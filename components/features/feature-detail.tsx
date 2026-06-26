'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { getFeatureBySlug } from '@/lib/features';

interface FeatureDetailProps {
  slug: string;
}

function FeatureDetail({ slug }: FeatureDetailProps) {
  const feature = getFeatureBySlug(slug);

  if (!feature) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-neutral-500">Feature not found.</p>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950">
      {/* ─── Navbar ─────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/#features" className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Back to Features
            </Link>
            <Link href="/sign-up">
              <Button size="sm">
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ─── Hero ───────────────────────────────────────── */}
      <section className="relative py-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-950" />
        <div className="absolute inset-0 opacity-30" style={{
          backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(245, 158, 11, 0.15) 0%, transparent 50%)',
        }} />
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: '64px 64px',
        }} />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <ScrollAnimate>
            <Badge className="mb-6 bg-brand-500/10 text-brand-400 border-brand-500/20">
              <feature.icon className="h-3 w-3 mr-1" />
              Feature {feature.number}
            </Badge>

            <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-brand-500/20 to-brand-500/5 flex items-center justify-center mx-auto mb-8">
              <feature.icon className="h-10 w-10 text-brand-400" />
            </div>

            <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">
              {feature.title}
            </h1>

            <p className="text-lg sm:text-xl text-neutral-400 max-w-2xl mx-auto leading-relaxed mb-8">
              {feature.description}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/sign-up">
                <Button size="lg" className="text-base px-8 shadow-lg shadow-brand-500/20">
                  Start Free Trial
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/#features">
                <Button variant="secondary" size="lg" className="text-base px-8 border-neutral-700 text-neutral-300 hover:bg-neutral-800">
                  <ArrowLeft className="h-4 w-4" />
                  All Features
                </Button>
              </Link>
            </div>
          </ScrollAnimate>
        </div>
      </section>

      {/* ─── How It Works ───────────────────────────────── */}
      <section className="py-24 bg-neutral-50 dark:bg-neutral-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollAnimate>
            <div className="text-center mb-16">
              <Badge className="mb-4">How It Works</Badge>
              <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">
                Three Simple Steps
              </h2>
            </div>
          </ScrollAnimate>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {feature.steps.map((step, i) => (
              <ScrollAnimate key={i} delay={i * 0.15}>
                <div className="text-center">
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
                </div>
              </ScrollAnimate>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Key Benefits ───────────────────────────────── */}
      <section className="py-24 bg-white dark:bg-neutral-950">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollAnimate>
            <div className="text-center mb-16">
              <Badge className="mb-4">Benefits</Badge>
              <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">
                Why Trade Pros Love It
              </h2>
            </div>
          </ScrollAnimate>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {feature.benefits.map((benefit, i) => (
              <ScrollAnimate key={i} delay={i * 0.1}>
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-brand-500/10 to-brand-500/5 flex items-center justify-center mb-4">
                    <benefit.icon className="h-6 w-6 text-brand-500" />
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-neutral-500 dark:text-neutral-400 text-sm leading-relaxed">
                    {benefit.description}
                  </p>
                </Card>
              </ScrollAnimate>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Use Cases ──────────────────────────────────── */}
      <section className="py-24 bg-neutral-50 dark:bg-neutral-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollAnimate>
            <div className="text-center mb-12">
              <Badge className="mb-4">Use Cases</Badge>
              <h2 className="text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white">
                Real-World Scenarios
              </h2>
            </div>
          </ScrollAnimate>

          <ScrollAnimate delay={0.1}>
            <Card>
              <ul className="space-y-4">
                {feature.useCases.map((useCase, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-success-500 mt-0.5 shrink-0" />
                    <span className="text-neutral-700 dark:text-neutral-300 text-sm leading-relaxed">
                      {useCase}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </ScrollAnimate>
        </div>
      </section>

      {/* ─── CTA ────────────────────────────────────────── */}
      <section className="py-24 bg-gradient-to-br from-brand-600 via-brand-500 to-brand-600 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: '32px 32px',
        }} />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <ScrollAnimate>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              {feature.ctaTitle}
            </h2>
            <p className="text-lg text-brand-100 mb-8 max-w-xl mx-auto">
              {feature.ctaDescription}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/sign-up">
                <Button size="lg" className="bg-white text-brand-600 hover:bg-brand-50 shadow-lg text-base px-8">
                  Start Free Trial
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/#features">
                <Button variant="secondary" size="lg" className="border-white/20 text-white hover:bg-white/10 text-base px-8">
                  <ArrowLeft className="h-4 w-4" />
                  All Features
                </Button>
              </Link>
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

      {/* ─── Footer ─────────────────────────────────────── */}
      <footer className="py-8 bg-neutral-950 border-t border-neutral-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs text-neutral-500">
            &copy; 2026 Blue-Collar AI. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export { FeatureDetail };
