'use client';

import { Client, Account, Databases, Storage, Query } from 'appwrite';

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
