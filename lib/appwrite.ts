'use client';

import { Client, Account, Databases, Storage, Query, AppwriteException } from 'appwrite';

// ─── Config ──────────────────────────────────────────────

const ENDPOINT = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1';
const PROJECT_ID = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '';

export const appwriteConfig = {
  endpoint: ENDPOINT,
  projectId: PROJECT_ID,
  databaseId: process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || '',
  collections: {
    users: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_USERS || '',
    jobs: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_JOBS || '',
    quotes: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_QUOTES || '',
    invoices: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_INVOICES || '',
    parts: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_PARTS || '',
    codeLookups: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_CODE_LOOKUPS || '',
    messages: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_MESSAGES || '',
  },
  buckets: {
    documents: process.env.NEXT_PUBLIC_APPWRITE_BUCKET_DOCUMENTS || '',
    avatars: process.env.NEXT_PUBLIC_APPWRITE_BUCKET_AVATARS || '',
  },
};

// ─── Env Validation ──────────────────────────────────────

function getMissingEnvVars(): string[] {
  const missing: string[] = [];
  if (!PROJECT_ID) missing.push('NEXT_PUBLIC_APPWRITE_PROJECT_ID');
  if (!appwriteConfig.databaseId) missing.push('NEXT_PUBLIC_APPWRITE_DATABASE_ID');
  return missing;
}

export function isAppwriteConfigured(): boolean {
  return getMissingEnvVars().length === 0;
}

export function getAppwriteConfigError(): string | null {
  const missing = getMissingEnvVars();
  if (missing.length === 0) return null;
  return `Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env.local and fill in your Appwrite credentials.`;
}

// ─── Error Mapping ───────────────────────────────────────

export function getAppwriteErrorMessage(err: unknown): string {
  if (!(err instanceof AppwriteException)) {
    return err instanceof Error ? err.message : 'An unexpected error occurred';
  }

  const { code, type, message } = err;

  if (code === 429) return 'Too many requests. Please wait a moment and try again.';
  if (code === 0 || !code) return 'Cannot reach Appwrite server. Check your internet connection.';
  if (code >= 500) return 'Appwrite server error. Please try again later.';

  if (code === 401) {
    if (type === 'user_invalid_credentials') return 'Invalid email or password. Please try again.';
    if (type === 'general_unauthorized_scope') return 'Authentication method not enabled. Enable Email/Password in Appwrite Auth settings.';
    if (type === 'user_unauthorized') return 'Session expired. Please sign in again.';
    if (type === 'user_session_already_exists') return 'A session already exists. Please sign out first.';
    if (message?.includes('prohibited when a session is active')) return 'A session already exists. Please sign out first.';
    return 'Authentication failed. Please try again.';
  }

  if (code === 404 && type === 'user_not_found') return 'No account found with this email. Please sign up first.';
  if (code === 409 && type === 'user_already_exists') return 'An account with this email already exists. Please sign in instead.';
  if (code === 400 && type === 'user_password_mismatch') return 'Incorrect password. Please try again.';
  if (code === 400 && type === 'user_email_not_whitelisted') return 'This email is not allowed. Check your Appwrite Auth settings.';
  if (code === 400 && type === 'user_password_more_than_limited') return 'Too many failed attempts. Please wait and try again.';

  return message || `Error ${code}: Something went wrong`;
}

// ─── Singleton Client ────────────────────────────────────

let clientInstance: Client | null = null;
let accountInstance: Account | null = null;
let databasesInstance: Databases | null = null;
let storageInstance: Storage | null = null;

export function getClient(): Client {
  if (!clientInstance) {
    clientInstance = new Client();
    clientInstance.setEndpoint(ENDPOINT).setProject(PROJECT_ID);
  }
  return clientInstance;
}

export function getAppwriteAccount(): Account {
  if (!accountInstance) {
    accountInstance = new Account(getClient());
  }
  return accountInstance;
}

export function getAppwriteDatabases(): Databases {
  if (!databasesInstance) {
    databasesInstance = new Databases(getClient());
  }
  return databasesInstance;
}

export function getAppwriteStorage(): Storage {
  if (!storageInstance) {
    storageInstance = new Storage(getClient());
  }
  return storageInstance;
}

// ─── Session Helpers ─────────────────────────────────────

/**
 * Clear the Appwrite session cookie from localStorage cookieFallback.
 * This prevents the SDK from sending stale session cookies after logout
 * or when a session has been deleted server-side.
 */
export function clearSessionCookieFallback(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem('cookieFallback');
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    const key = `a_session_${PROJECT_ID}`;
    if (key in parsed) {
      delete parsed[key];
      window.localStorage.setItem('cookieFallback', JSON.stringify(parsed));
    }
  } catch {
    // Ignore parse errors — corrupt data is harmless
  }
}

/**
 * Force-create a session, handling the stale-session edge case.
 *
 * If `createEmailPasswordSession` throws `user_session_already_exists`,
 * this means a stale cookie exists from a previous session. We:
 *   1. Try to delete the server-side session (may fail — that's OK)
 *   2. Clear the localStorage cookieFallback
 *   3. Retry creating the session
 */
export async function forceCreateSession(email: string, password: string): Promise<void> {
  const account = getAppwriteAccount();
  try {
    await account.createEmailPasswordSession(email, password);
  } catch (err: unknown) {
    const code = (err as AppwriteException).code;
    const type = (err as AppwriteException).type;
    if (code === 401 && type === 'user_session_already_exists') {
      // Stale session — clean up and retry
      try { await account.deleteSession('current'); } catch { /* ignore */ }
      clearSessionCookieFallback();
      await account.createEmailPasswordSession(email, password);
    } else {
      throw err;
    }
  }
}

export { Query };
