'use client';

import { Client, Account, Databases, Storage, Query, AppwriteException } from 'appwrite';

const APPWRITE_ENDPOINT = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '';

export const appwriteConfig = {
  endpoint: APPWRITE_ENDPOINT,
  projectId: APPWRITE_PROJECT_ID,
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

function getEnvErrors(): string[] {
  const missing: string[] = [];
  if (!APPWRITE_PROJECT_ID) missing.push('NEXT_PUBLIC_APPWRITE_PROJECT_ID');
  if (!appwriteConfig.databaseId) missing.push('NEXT_PUBLIC_APPWRITE_DATABASE_ID');
  return missing;
}

export function isAppwriteConfigured(): boolean {
  return getEnvErrors().length === 0;
}

export function getAppwriteConfigError(): string | null {
  const missing = getEnvErrors();
  if (missing.length === 0) return null;
  return `Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env.local and fill in your Appwrite credentials.`;
}

export function getAppwriteErrorMessage(err: unknown): string {
  if (!(err instanceof AppwriteException)) {
    return err instanceof Error ? err.message : 'An unexpected error occurred';
  }
  const code = err.code;
  const type = err.type;
  const message = err.message;

  if (code === 429) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  if (code === 401 && type === 'user_invalid_credentials') {
    return 'Invalid email or password. Please try again.';
  }
  if (code === 401 && type === 'general_unauthorized_scope') {
    return 'Authentication method not enabled. Please enable Email/Password sign-in in your Appwrite project under Auth > Providers.';
  }
  if (code === 401 && type === 'user_unauthorized') {
    return 'Session expired. Please sign in again.';
  }
  if (code === 401 && message?.includes('prohibited when a session is active')) {
    return 'A session already exists. Please sign out first, then try again.';
  }
  if (code === 404 && type === 'user_not_found') {
    return 'No account found with this email. Please sign up first.';
  }
  if (code === 409 && type === 'user_already_exists') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 400 && type === 'user_password_mismatch') {
    return 'Incorrect password. Please try again.';
  }
  if (code === 400 && type === 'user_email_not_whitelisted') {
    return 'This email address is not allowed. Check your Appwrite Auth > Settings for email restrictions.';
  }
  if (code === 400 && type === 'user_password_more_than_limited') {
    return 'Too many failed attempts. Please wait a moment and try again.';
  }
  if (code === 0 || !code) {
    return 'Cannot reach Appwrite server. Check your internet connection and endpoint URL.';
  }
  if (code >= 500) {
    return 'Appwrite server error. Please try again later.';
  }
  return message || `Error ${code}: Something went wrong`;
}

let clientInstance: Client | null = null;
let accountInstance: Account | null = null;
let databasesInstance: Databases | null = null;
let storageInstance: Storage | null = null;

function getClient(): Client {
  if (!clientInstance) {
    clientInstance = new Client();
    clientInstance.setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID);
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

export function hasActiveSession(): boolean {
  if (typeof document === 'undefined') return false;
  const cookies = document.cookie.split(';');
  return cookies.some(c => c.trim().startsWith(`a_session_${APPWRITE_PROJECT_ID}=`));
}

export { Query };
