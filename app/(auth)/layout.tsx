'use client';

import Link from 'next/link';
import { Zap } from 'lucide-react';

export default function AuthLayout({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-neutral-950 relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 opacity-30" style={{
          backgroundImage: 'radial-gradient(circle at 30% 50%, rgba(245, 158, 11, 0.2) 0%, transparent 50%)',
        }} />
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: '48px 48px',
        }} />
        <div className="relative z-10 text-center px-12">
          <div className="h-16 w-16 rounded-2xl bg-brand-500 flex items-center justify-center mx-auto mb-8">
            <Zap className="h-9 w-9 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">
            Blue-Collar<span className="text-brand-400">AI</span>
          </h1>
          <p className="text-lg text-neutral-400 max-w-sm mx-auto">
            The voice-first tool that lets electricians focus on what they do best.
          </p>
          <div className="mt-12 grid grid-cols-3 gap-6 text-center">
            {[
              { value: '2-3 hrs', label: 'Saved Daily' },
              { value: '7M+', label: 'Electricians' },
              { value: '4.9★', label: 'User Rating' },
            ].map((stat, i) => (
              <div key={i}>
                <div className="text-xl font-bold text-brand-400">{stat.value}</div>
                <div className="text-xs text-neutral-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-white dark:bg-neutral-950">
        <div className="w-full max-w-md">
          <Link href="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="h-8 w-8 rounded-lg bg-brand-500 flex items-center justify-center">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-lg text-neutral-900 dark:text-white">
              Blue-Collar<span className="text-brand-500">AI</span>
            </span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
