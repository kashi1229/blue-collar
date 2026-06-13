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
 * Authenticated fetch wrapper.
 * Automatically adds the Appwrite session token as a custom header.
 */
export async function authFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const sessionToken = getSessionToken();

  const headers = new Headers(options.headers);

  if (sessionToken) {
    headers.set('X-Appwrite-Session', sessionToken);
  }

  return fetch(url, {
    ...options,
    headers,
  });
}
