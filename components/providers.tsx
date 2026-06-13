'use client';

import { AuthProvider } from '@/hooks/use-auth';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from 'react-hot-toast';
import { getAppwriteConfigError } from '@/lib/appwrite';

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

// ─── Root Providers ──────────────────────────────────────

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <ConfigCheck>
        <AuthProvider>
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
