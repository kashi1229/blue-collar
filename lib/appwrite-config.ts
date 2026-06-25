export const appwriteConfig = {
  endpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1',
  projectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '',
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
