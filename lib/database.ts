import {
  getAppwriteDatabases,
} from '@/lib/appwrite';
import { appwriteConfig } from '@/lib/appwrite-config';
import { Query } from 'appwrite';
import type {
  User,
  Job,
  Quote,
  Invoice,
  PartLookup,
  CodeLookup,
  ClientMessage,
  LineItem,
} from '@/types';

const databases = () => getAppwriteDatabases();

// ─── Users ───────────────────────────────────────────────

export async function createUser(data: Omit<User, '$id'>) {
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    'unique()',
    data
  );
}

export async function getUser(userId: string) {
  return databases().getDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    userId
  ) as Promise<Record<string, unknown>>;
}

export async function updateUser(userId: string, data: Partial<User>) {
  return databases().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    userId,
    data
  );
}

/**
 * Count documents in a collection for a user, optionally filtered by date range.
 * Uses listDocuments with limit=0 to get only the total count.
 */
export async function countUserDocuments(
  collectionKey: keyof typeof appwriteConfig.collections,
  userId: string,
  dateField?: string,
  startDate?: string,
  endDate?: string
): Promise<number> {
  const collectionId = appwriteConfig.collections[collectionKey];
  if (!collectionId) return 0;

  const queries = [Query.equal('userId', userId), Query.limit(1)];
  if (dateField && startDate) {
    queries.push(Query.greaterThanEqual(dateField, startDate));
  }
  if (dateField && endDate) {
    queries.push(Query.lessThanEqual(dateField, endDate));
  }

  const result = await databases().listDocuments(
    appwriteConfig.databaseId,
    collectionId,
    queries
  );
  return result.total;
}

// ─── Jobs ────────────────────────────────────────────────

export async function createJob(data: Omit<Job, '$id'>) {
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.jobs,
    'unique()',
    data
  );
}

export async function getJobs(
  userId: string,
  queries: string[] = []
) {
  return databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.jobs,
    [Query.equal('userId', userId), Query.orderDesc('$id'), ...queries]
  );
}

export async function getJob(jobId: string) {
  return databases().getDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.jobs,
    jobId
  );
}

export async function updateJob(jobId: string, data: Partial<Job>) {
  return databases().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.jobs,
    jobId,
    data
  );
}

export async function deleteJob(jobId: string) {
  return databases().deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.jobs,
    jobId
  );
}

// ─── Quotes ──────────────────────────────────────────────

export async function createQuote(data: {
  jobId: string;
  userId: string;
  items: LineItem[];
  subtotal: number;
  tax: number;
  taxRate: number;
  total: number;
  pdfUrl?: string;
  status: Quote['status'];
  notes?: string;
}) {
  // Appwrite string[] requires JSON-serialized items
  const serializedItems = data.items.map(item => JSON.stringify(item));
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.quotes,
    'unique()',
    { ...data, items: serializedItems }
  );
}

export async function getQuotes(jobId: string) {
  const result = await databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.quotes,
    [Query.equal('jobId', jobId), Query.orderDesc('$id')]
  );
  // Deserialize items from JSON strings
  result.documents = result.documents.map(doc => ({
    ...doc,
    items: (doc.items as string[]).map(item => JSON.parse(item)),
  }));
  return result;
}

export async function getQuote(quoteId: string) {
  const doc = await databases().getDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.quotes,
    quoteId
  );
  // Deserialize items from JSON strings
  return {
    ...doc,
    items: (doc.items as string[]).map(item => JSON.parse(item)),
  };
}

export async function updateQuote(quoteId: string, data: Partial<Quote>) {
  const updateData = { ...data };
  if (updateData.items) {
    updateData.items = updateData.items.map(item => JSON.stringify(item)) as unknown as Quote['items'];
  }
  return databases().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.quotes,
    quoteId,
    updateData
  );
}

// ─── Invoices ────────────────────────────────────────────

export async function createInvoice(data: {
  jobId?: string;
  userId: string;
  quoteId?: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  items?: LineItem[];
  subtotal?: number;
  tax?: number;
  taxRate?: number;
  amount?: number;
  total?: number;
  status?: Invoice['status'];
  dueDate?: string;
  notes?: string;
  }) {
  // Appwrite string[] requires JSON-serialized items
  const serializedData = { ...data };
  if (serializedData.items) {
    serializedData.items = serializedData.items.map(item => JSON.stringify(item)) as unknown as Invoice['items'];
  }
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    'unique()',
    serializedData
  );
}

export async function getInvoices(userId: string) {
  const result = await databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    [Query.equal('userId', userId), Query.orderDesc('$id')]
  );
  // Deserialize items from JSON strings
  result.documents = result.documents.map(doc => ({
    ...doc,
    items: (doc.items as string[]).map(item => JSON.parse(item)),
  }));
  return result;
}

export async function getInvoice(invoiceId: string) {
  const doc = await databases().getDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    invoiceId
  );
  // Deserialize items from JSON strings
  return {
    ...doc,
    items: (doc.items as string[]).map(item => JSON.parse(item)),
  };
}

export async function updateInvoice(invoiceId: string, data: Partial<Invoice>) {
  const updateData = { ...data };
  if (updateData.items) {
    updateData.items = updateData.items.map(item => JSON.stringify(item)) as unknown as Invoice['items'];
  }
  return databases().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    invoiceId,
    updateData
  );
}

export async function deleteInvoice(invoiceId: string) {
  return databases().deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    invoiceId
  );
}

// ─── Parts ───────────────────────────────────────────────

export async function createPartLookup(data: Omit<PartLookup, '$id'>) {
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.parts,
    'unique()',
    data
  );
}

export async function getPartLookups(userId: string) {
  return databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.parts,
    [Query.equal('userId', userId), Query.orderDesc('$id')]
  );
}

export async function deletePartLookup(documentId: string) {
  return databases().deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.parts,
    documentId
  );
}

// ─── Code Lookups ────────────────────────────────────────

export async function createCodeLookup(data: Omit<CodeLookup, '$id'>) {
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.codeLookups,
    'unique()',
    data
  );
}

export async function getCodeLookups(userId: string) {
  return databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.codeLookups,
    [Query.equal('userId', userId), Query.orderDesc('$id')]
  );
}

export async function deleteCodeLookup(documentId: string) {
  return databases().deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.codeLookups,
    documentId
  );
}

// ─── Messages ────────────────────────────────────────────

export async function createMessage(data: Omit<ClientMessage, '$id' | 'sentAt'>) {
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.messages,
    'unique()',
    data
  );
}

export async function getMessages(userId: string, jobFilters?: string[]) {
  const queries = [Query.equal('userId', userId), Query.orderAsc('$id')];
  if (jobFilters?.length) {
    queries.push(Query.equal('jobId', jobFilters[0]));
  }
  return databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.messages,
    queries
  );
}

export async function deleteMessage(documentId: string) {
  return databases().deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.messages,
    documentId
  );
}
