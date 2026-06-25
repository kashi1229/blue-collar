import { Client, Databases, Users } from 'node-appwrite';

let adminClientInstance: Client | null = null;
let adminDatabasesInstance: Databases | null = null;
let adminUsersInstance: Users | null = null;

const ENDPOINT = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1';
const PROJECT_ID = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '';
const API_KEY = process.env.APPWRITE_API_KEY || '';

function getAdminClient(): Client {
  if (!adminClientInstance) {
    if (!API_KEY) {
      throw new Error('APPWRITE_API_KEY is not set. Add it to .env.local for server-side Appwrite access.');
    }
    adminClientInstance = new Client()
      .setEndpoint(ENDPOINT)
      .setProject(PROJECT_ID)
      .setKey(API_KEY);
  }
  return adminClientInstance;
}

export function getAdminDatabases(): Databases {
  if (!adminDatabasesInstance) {
    adminDatabasesInstance = new Databases(getAdminClient());
  }
  return adminDatabasesInstance;
}

export function getAdminUsers(): Users {
  if (!adminUsersInstance) {
    adminUsersInstance = new Users(getAdminClient());
  }
  return adminUsersInstance;
}

export function isServerAppwriteConfigured(): boolean {
  return !!ENDPOINT && !!PROJECT_ID && !!API_KEY;
}
