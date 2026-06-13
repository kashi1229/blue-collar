'use client';

import { createContext, useContext, useState, useEffect, useCallback, createElement } from 'react';
import { getAppwriteAccount, isAppwriteConfigured, getAppwriteConfigError, hasActiveSession, getAppwriteErrorMessage } from '@/lib/appwrite';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!isAppwriteConfigured()) {
      console.error(getAppwriteConfigError());
      setUser(null);
      setIsLoading(false);
      return;
    }
    if (!hasActiveSession()) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const account = getAppwriteAccount();
      const session = await account.get();
      setUser({
        $id: session.$id,
        email: session.email,
        name: session.name,
        businessName: (session.prefs as Record<string, string>)?.businessName || '',
        trade: ((session.prefs as Record<string, string>)?.trade as User['trade']) || 'electrician',
        serviceArea: (session.prefs as Record<string, string>)?.serviceArea || '',
        phone: (session.prefs as Record<string, string>)?.phone || '',
        plan: ((session.prefs as Record<string, string>)?.plan as User['plan']) || 'starter',
        createdAt: session.$createdAt,
      });
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code && code !== 401) {
        console.error('Auth session check failed:', err);
      }
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const clearStaleSession = useCallback(async () => {
    try {
      const account = getAppwriteAccount();
      await account.deleteSession('current');
    } catch {
      // Stale or missing server-side session — safe to ignore.
      // The cookie-based check found a cookie the server doesn't recognize.
    }
    // Always clear the local cookie fallback so the next call isn't blocked
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('cookieFallback');
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, string>;
          const key = `a_session_${process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID}`;
          if (key in parsed) {
            delete parsed[key];
            window.localStorage.setItem('cookieFallback', JSON.stringify(parsed));
          }
        }
      } catch {
        // Ignore parse errors
      }
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    if (!isAppwriteConfigured()) {
      throw new Error(getAppwriteConfigError() || 'Appwrite not configured');
    }
    if (hasActiveSession()) {
      await clearStaleSession();
    }
    try {
      const account = getAppwriteAccount();
      await account.createEmailPasswordSession(email, password);
      await refreshUser();
    } catch (err: unknown) {
      throw new Error(getAppwriteErrorMessage(err));
    }
  }, [refreshUser, clearStaleSession]);

  const register = useCallback(async (email: string, password: string, name: string) => {
    if (!isAppwriteConfigured()) {
      throw new Error(getAppwriteConfigError() || 'Appwrite not configured');
    }
    if (hasActiveSession()) {
      await clearStaleSession();
    }
    try {
      const account = getAppwriteAccount();
      await account.create('unique()', email, password, name);
      await account.createEmailPasswordSession(email, password);
      await refreshUser();
    } catch (err: unknown) {
      throw new Error(getAppwriteErrorMessage(err));
    }
  }, [refreshUser, clearStaleSession]);

  const logout = useCallback(async () => {
    try {
      const account = getAppwriteAccount();
      await account.deleteSession('current');
    } catch {
      // Session may already be invalid — clear local state regardless
    }
    setUser(null);
  }, []);

  const updateProfile = useCallback((data: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...data } : null);
  }, []);

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    updateProfile,
    refreshUser,
  };

  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    return {
      user: null,
      isLoading: false,
      isAuthenticated: false,
      login: async () => {},
      register: async () => {},
      logout: async () => {},
      updateProfile: () => {},
      refreshUser: async () => {},
    };
  }
  return context;
}
