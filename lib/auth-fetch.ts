'use client';

import { appwriteConfig } from '@/lib/appwrite';

/**
 * Get the Appwrite session token from localStorage cookieFallback.
 * The Appwrite SDK stores it as: { "a_session_projectId": "sessionId" }
 */
function getSessionToken(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem('cookieFallback');
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Record<string, string>;
    const key = `a_session_${appwriteConfig.projectId}`;
    return parsed[key] || null;
  } catch {
    return null;
  }
}

/**
 * Check if there's an active session in localStorage.
 */
export function hasActiveSession(): boolean {
  return getSessionToken() !== null;
}

/**
 * Check if an error indicates an expired or invalid session.
 * Use this instead of fragile string matching on error messages.
 */
export function isSessionExpiredError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return msg.includes('sign in again') || msg.includes('session expired') || msg.includes('no active session');
}

/**
 * Authenticated fetch wrapper.
 * Automatically adds the Appwrite session token as a custom header.
 * Throws a descriptive error if no session is found.
 */
export async function authFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const sessionToken = getSessionToken();

  if (!sessionToken) {
    throw new Error('No active session. Please sign in again.');
  }

  const headers = new Headers(options.headers);
  headers.set('X-Appwrite-Session', sessionToken);

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // If we get a 401, the session is likely expired
  if (response.status === 401) {
    const body = await response.clone().json().catch(() => ({}));
    const errorMsg = (body as Record<string, string>).error || 'Session expired';
    throw new Error(`${errorMsg}. Please sign in again.`);
  }

  return response;
}
