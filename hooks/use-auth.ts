'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  createElement,
} from 'react';
import {
  getAppwriteAccount,
  isAppwriteConfigured,
  getAppwriteConfigError,
  getAppwriteErrorMessage,
  clearSessionCookieFallback,
  forceCreateSession,
} from '@/lib/appwrite';
import { getUser as getUserFromDB } from '@/lib/database';
import type { User } from '@/types';

// ─── Types ───────────────────────────────────────────────

/**
 * Resolves a field value from DB (authoritative) → Auth prefs → default.
 * DB value wins when present (non-null, non-undefined). Empty string from DB
 * is treated as "set" (intentional clearing by user).
 */
function resolveField<T>(dbVal: T | undefined | null, authVal: T | undefined | null, defaultVal: T): T {
  if (dbVal !== undefined && dbVal !== null) return dbVal;
  if (authVal !== undefined && authVal !== null) return authVal;
  return defaultVal;
}

// ─── Types ───────────────────────────────────────────────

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

// ─── Context ─────────────────────────────────────────────

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Provider ────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ── refreshUser ──────────────────────────────────────
  // Fetches the current Appwrite session and maps it to our User type.
  // Called on mount and after login/register/logout.
  const refreshUser = useCallback(async () => {
    if (!isAppwriteConfigured()) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const account = getAppwriteAccount();
      const session = await account.get();
      const prefs = (session.prefs || {}) as Record<string, string>;

      // Read business data from DB collection (authoritative source)
      // This ensures data saved during onboarding always appears,
      // even if Auth prefs are stale or incomplete.
      let dbData: Partial<User> | null = null;
      try {
        dbData = await getUserFromDB(session.$id);
      } catch {
        // DB read failed — fall back to Auth prefs only
      }

      setUser({
        $id: session.$id,
        email: session.email,
        name: session.name,
        businessName: resolveField(dbData?.businessName, prefs.businessName, ''),
        trade: resolveField(dbData?.trade, prefs.trade, 'electrician') as User['trade'],
        serviceArea: resolveField(dbData?.serviceArea, prefs.serviceArea, ''),
        phone: resolveField(dbData?.phone, prefs.phone, ''),
        plan: resolveField(dbData?.plan, prefs.plan, 'free') as User['plan'],
        stripeCustomerId: resolveField(dbData?.stripeCustomerId, prefs.stripeCustomerId, ''),
        stripeSubscriptionId: resolveField(dbData?.stripeSubscriptionId, prefs.stripeSubscriptionId, ''),
        subscriptionStatus: resolveField(dbData?.subscriptionStatus, prefs.subscriptionStatus, '') as User['subscriptionStatus'],
        currentPeriodEnd: resolveField(dbData?.currentPeriodEnd, prefs.currentPeriodEnd, ''),
        billingInterval: resolveField(dbData?.billingInterval, prefs.billingInterval, 'month') as 'month' | 'year',
        billingEmail: resolveField(dbData?.billingEmail, prefs.billingEmail, ''),
        billingAddress: resolveField(dbData?.billingAddress, prefs.billingAddress, ''),
        taxId: resolveField(dbData?.taxId, prefs.taxId, ''),
        stripeDefaultPaymentMethodId: resolveField(dbData?.stripeDefaultPaymentMethodId, prefs.stripeDefaultPaymentMethodId, ''),
        avatarUrl: resolveField(dbData?.avatarUrl, prefs.avatarUrl, ''),
        createdAt: session.$createdAt,
      });
    } catch (err: unknown) {
      // 401 means no active session — expected for logged-out users, don't log
      const code = (err as { code?: number })?.code;
      if (code !== 401) {
        console.error('Auth session check failed:', err);
      }
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check session on mount
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // ── login ────────────────────────────────────────────
  const login = useCallback(async (email: string, password: string) => {
    if (!isAppwriteConfigured()) {
      throw new Error(getAppwriteConfigError() || 'Appwrite not configured');
    }
    try {
      await forceCreateSession(email, password);
      await refreshUser();
    } catch (err: unknown) {
      throw new Error(getAppwriteErrorMessage(err));
    }
  }, [refreshUser]);

  // ── register ─────────────────────────────────────────
  const register = useCallback(async (email: string, password: string, name: string) => {
    if (!isAppwriteConfigured()) {
      throw new Error(getAppwriteConfigError() || 'Appwrite not configured');
    }
    try {
      const account = getAppwriteAccount();
      await account.create('unique()', email, password, name);
      await forceCreateSession(email, password);
      await refreshUser();
    } catch (err: unknown) {
      throw new Error(getAppwriteErrorMessage(err));
    }
  }, [refreshUser]);

  // ── logout ───────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      const account = getAppwriteAccount();
      await account.deleteSession('current');
    } catch {
      // Session may already be invalid — proceed with cleanup regardless
    }
    clearSessionCookieFallback();
    setUser(null);
  }, []);

  // ── updateProfile (optimistic local update) ──────────
  const updateProfile = useCallback((data: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...data } : null);
  }, []);

  // ── Context value ────────────────────────────────────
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

// ─── Hook ────────────────────────────────────────────────

/**
 * Returns auth context. When called outside AuthProvider (e.g. during
 * static generation), returns safe defaults instead of throwing.
 */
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
