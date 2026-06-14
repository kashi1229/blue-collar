'use client';

import { useEffect } from 'react';
import { AuthProvider } from '@/hooks/use-auth';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from 'react-hot-toast';
import { getAppwriteConfigError } from '@/lib/appwrite';
import { preloadWhisperModel } from '@/hooks/use-whisper';

// ─── Config Error Banner ─────────────────────────────────

function ConfigCheck({ children }: { children: React.ReactNode }) {
  const error = getAppwriteConfigError();
  if (!error) return <>{children}</>;

  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-amber-500 text-white px-4 py-3 text-sm font-medium text-center">
        {error}
      </div>
      <div className="flex-1 opacity-50 pointer-events-none">
        {children}
      </div>
    </div>
  );
}

// ─── Whisper Model Preloader ─────────────────────────────
// Starts downloading the Whisper model in the background on app mount.
// By the user finishes onboarding and reaches the estimator/code-lookup,
// the model is already cached in the browser.

function WhisperPreloader() {
  useEffect(() => {
    // Preload after a short delay so it doesn't compete with initial page load
    const timer = setTimeout(() => {
      preloadWhisperModel('base', 'en');
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  return null;
}

// ─── Root Providers ──────────────────────────────────────

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ConfigCheck>
        <AuthProvider>
          <WhisperPreloader />
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'var(--background)',
                color: 'var(--foreground)',
                border: '1px solid var(--foreground, #262626)',
              },
            }}
          />
        </AuthProvider>
      </ConfigCheck>
    </ThemeProvider>
  );
}
