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

export function createAppwriteClient() {
  const client = new Client();
  client.setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT_ID);
  return client;
}

export function getAppwriteAccount() {
  const client = createAppwriteClient();
  return new Account(client);
}

export function getAppwriteDatabases() {
  const client = createAppwriteClient();
  return new Databases(client);
}

export function getAppwriteStorage() {
  const client = createAppwriteClient();
  return new Storage(client);
}

export { Query };
