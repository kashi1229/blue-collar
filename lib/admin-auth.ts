import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { Client, Account } from 'appwrite';
import type { User } from '@/types';

export interface AdminAuthResult {
  user: User;
  error: null;
}

export interface AdminAuthError {
  user: null;
  error: NextResponse;
}

export type AdminAuthResponse = AdminAuthResult | AdminAuthError;

/**
 * Verify request is authenticated AND user has super_admin role.
 * Returns { user, error } tuple — check error before using user.
 *
 * Reads the session from cookie/header, fetches account prefs to check role.
 */
export async function requireAdmin(request: NextRequest): Promise<AdminAuthResponse> {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;

  if (!endpoint || !projectId) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Appwrite is not configured' }, { status: 500 }),
    };
  }

  const cookieHeader = request.headers.get('cookie') || '';
  const sessionMatch = cookieHeader.match(
    new RegExp(`a_session_${projectId}=([^;]+)`)
  );
  const headerSession = request.headers.get('x-appwrite-session');
  const sessionSecret = sessionMatch?.[1] || headerSession;

  if (!sessionSecret) {
    return {
      user: null,
      error: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }),
    };
  }

  try {
    const client = new Client()
      .setEndpoint(endpoint)
      .setProject(projectId)
      .setSession(sessionSecret);

    const account = new Account(client);
    const acct = await account.get();
    const prefs = (acct.prefs || {}) as Record<string, unknown>;

    const user: User = {
      $id: acct.$id,
      email: acct.email,
      name: acct.name,
      businessName: (prefs.businessName as string) || '',
      trade: (prefs.trade as User['trade']) || 'electrician',
      serviceArea: (prefs.serviceArea as string) || '',
      phone: (prefs.phone as string) || '',
      plan: (prefs.plan as User['plan']) || 'free',
      stripeCustomerId: (prefs.stripeCustomerId as string) || '',
      stripeSubscriptionId: (prefs.stripeSubscriptionId as string) || '',
      subscriptionStatus: (prefs.subscriptionStatus as User['subscriptionStatus']) || undefined,
      currentPeriodEnd: (prefs.currentPeriodEnd as string) || '',
      billingInterval: (prefs.billingInterval as 'month' | 'year') || 'month',
      billingEmail: (prefs.billingEmail as string) || '',
      billingAddress: (prefs.billingAddress as string) || '',
      taxId: (prefs.taxId as string) || '',
      stripeDefaultPaymentMethodId: (prefs.stripeDefaultPaymentMethodId as string) || '',
      avatarUrl: (prefs.avatarUrl as string) || '',
      notifyEmail: (prefs.notifyEmail as string) || 'true',
      notifySms: (prefs.notifySms as string) || 'true',
      notifyPush: (prefs.notifyPush as string) || 'false',
      notifyMarketing: (prefs.notifyMarketing as string) || 'false',
      role: (prefs.role as User['role']) || 'user',
      createdAt: acct.$createdAt,
    };

    if (user.role !== 'super_admin') {
      return {
        user: null,
        error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
      };
    }

    return { user, error: null };
  } catch (err) {
    console.error('[requireAdmin] auth check failed:', err);
    return {
      user: null,
      error: NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 }),
    };
  }
}
