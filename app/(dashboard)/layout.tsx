'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';

import {
  LayoutDashboard, Mic, Search, FileText, Package,
  MessageSquare, Clock, Settings, LogOut, Menu, X,
  Bell, Sun, Moon,
} from 'lucide-react';

import { Avatar } from '@/components/ui/avatar';
import { useTheme } from '@/components/theme-provider';
import { useAuth } from '@/hooks/use-auth';
import { isAppwriteConfigured, getAppwriteConfigError } from '@/lib/appwrite';
import { cn } from '@/lib/utils';
import { SearchModal } from '@/components/dashboard/search-modal';
import { NotificationPanel, NotificationBell } from '@/components/dashboard/notification-panel';

// ─── Nav Config ──────────────────────────────────────────

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/estimator', label: 'Voice Estimator', icon: Mic },
  { href: '/code-lookup', label: 'Code Lookup', icon: Search },
  { href: '/invoices', label: 'Invoices', icon: FileText },
  { href: '/parts', label: 'Parts', icon: Package },
  { href: '/messages', label: 'Messages', icon: MessageSquare },
  { href: '/jobs', label: 'Job History', icon: Clock },
];

const bottomNavItems = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/estimator', label: 'Estimator', icon: Mic },
  { href: '/invoices', label: 'Invoices', icon: FileText },
  { href: '/messages', label: 'Messages', icon: MessageSquare },
  { href: '/jobs', label: 'Jobs', icon: Clock },
];

// ─── Sidebar ─────────────────────────────────────────────

function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    window.location.href = '/';
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />
      )}

      <aside className={cn(
        'fixed top-0 left-0 h-screen w-64 bg-neutral-950 border-r border-neutral-800 z-50 flex flex-col transition-transform duration-200',
        'lg:translate-x-0',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex items-center justify-between px-5 h-16 border-b border-neutral-800">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-brand-500 flex items-center justify-center">
              <Mic className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-white text-sm">
              Blue-Collar<span className="text-brand-400">AI</span>
            </span>
          </Link>
          <button onClick={onClose} className="lg:hidden p-1 rounded text-neutral-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-500/10 text-brand-400 border-l-2 border-brand-500 -ml-[2px]'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800/50'
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-neutral-800 space-y-2">
          <Link
            href="/settings"
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
              pathname === '/settings'
                ? 'bg-brand-500/10 text-brand-400'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800/50'
            )}
          >
            <Settings className="h-5 w-5" />
            Settings
          </Link>

          <button
            onClick={toggleTheme}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-400 hover:text-white hover:bg-neutral-800/50 w-full transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>

          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar name={user?.name || 'User'} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white truncate">{user?.name || 'User'}</div>
              <div className="text-xs text-neutral-500 truncate">{user?.email || ''}</div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-neutral-400 hover:text-red-400 hover:bg-neutral-800/50 w-full transition-colors"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

// ─── TopBar ──────────────────────────────────────────────

function TopBar({
  onMenuClick,
  onSearchOpen,
  onNotificationToggle,
  isNotificationOpen,
}: {
  onMenuClick: () => void;
  onSearchOpen: () => void;
  onNotificationToggle: () => void;
  isNotificationOpen: boolean;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  const pageTitle = navItems.find(item =>
    pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
  )?.label || 'Dashboard';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800">
      <div className="flex items-center justify-between h-full px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">{pageTitle}</h1>
        </div>

        <div className="flex items-center gap-2 relative">
          <button
            onClick={onSearchOpen}
            className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-500 text-sm hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
          >
            <Search className="h-4 w-4" />
            <span>Search...</span>
            <kbd className="ml-2 text-xs bg-neutral-200 dark:bg-neutral-700 px-1.5 py-0.5 rounded">⌘K</kbd>
          </button>

          <div className="relative">
            <NotificationBell onClick={onNotificationToggle} />
            <NotificationPanel isOpen={isNotificationOpen} onClose={onNotificationToggle} />
          </div>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors hidden sm:flex"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <Avatar name={user?.name || 'User'} size="sm" className="hidden sm:flex" />
        </div>
      </div>
    </header>
  );
}

// ─── BottomNav ───────────────────────────────────────────

function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white dark:bg-neutral-950 border-t border-neutral-200 dark:border-neutral-800 z-40 lg:hidden">
      <div className="flex items-center justify-around h-full">
        {bottomNavItems.map(item => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-[64px]',
                isActive ? 'text-brand-500' : 'text-neutral-400'
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

// ─── Auth Guard + Layout ─────────────────────────────────

export default function DashboardLayout({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) {
      setAuthReady(true);
    } else {
      router.replace('/sign-in');
    }
  }, [isAuthenticated, isLoading, router]);

  // Keyboard shortcut for search (Cmd+K / Ctrl+K)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Show loading spinner while auth is resolving
  if (!authReady) {
    const configError = isAppwriteConfigured() ? null : getAppwriteConfigError();
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-neutral-950 gap-4">
        {configError && (
          <div className="max-w-md text-center p-6 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <p className="text-sm text-amber-600 dark:text-amber-400 font-medium">{configError}</p>
          </div>
        )}
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-brand-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:ml-64">
        <TopBar
          onMenuClick={() => setSidebarOpen(true)}
          onSearchOpen={() => setSearchOpen(true)}
          onNotificationToggle={() => setNotificationOpen(prev => !prev)}
          isNotificationOpen={notificationOpen}
        />
        <main className="p-4 lg:p-6 pb-20 lg:pb-6">
          {children}
        </main>
      </div>
      <BottomNav />
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
