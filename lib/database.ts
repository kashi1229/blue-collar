import {
  getAppwriteDatabases,
  appwriteConfig,
  Query,
} from '@/lib/appwrite';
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
type AppwriteDoc = Record<string, unknown> & { $id: string };

// ─── Users ───────────────────────────────────────────────

export async function createUser(data: Omit<User, '$id' | 'createdAt'>) {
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

// ─── Jobs ────────────────────────────────────────────────

export async function createJob(data: Omit<Job, '$id' | 'createdAt'>) {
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
    [Query.equal('userId', userId), Query.orderDesc('createdAt'), ...queries]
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
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.quotes,
    'unique()',
    { ...data, createdAt: new Date().toISOString() }
  );
}

export async function getQuotes(jobId: string) {
  return databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.quotes,
    [Query.equal('jobId', jobId), Query.orderDesc('createdAt')]
  );
}

export async function getQuote(quoteId: string) {
  return databases().getDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.quotes,
    quoteId
  );
}

export async function updateQuote(quoteId: string, data: Partial<Quote>) {
  return databases().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.quotes,
    quoteId,
    data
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
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    'unique()',
    { ...data, createdAt: new Date().toISOString() }
  );
}

export async function getInvoices(userId: string) {
  return databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    [Query.equal('userId', userId), Query.orderDesc('createdAt')]
  );
}

export async function getInvoice(invoiceId: string) {
  return databases().getDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    invoiceId
  );
}

export async function updateInvoice(invoiceId: string, data: Partial<Invoice>) {
  return databases().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    invoiceId,
    data
  );
}

// ─── Parts ───────────────────────────────────────────────

export async function createPartLookup(data: Omit<PartLookup, '$id' | 'createdAt'>) {
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.parts,
    'unique()',
    { ...data, createdAt: new Date().toISOString() }
  );
}

export async function getPartLookups(userId: string) {
  return databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.parts,
    [Query.equal('userId', userId), Query.orderDesc('createdAt')]
  );
}

// ─── Code Lookups ────────────────────────────────────────

export async function createCodeLookup(data: Omit<CodeLookup, '$id' | 'createdAt'>) {
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.codeLookups,
    'unique()',
    { ...data, createdAt: new Date().toISOString() }
  );
}

export async function getCodeLookups(userId: string) {
  return databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.codeLookups,
    [Query.equal('userId', userId), Query.orderDesc('createdAt')]
  );
}

// ─── Messages ────────────────────────────────────────────

export async function createMessage(data: Omit<ClientMessage, '$id' | 'sentAt'>) {
  return databases().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.messages,
    'unique()',
    { ...data, sentAt: new Date().toISOString() }
  );
}

export async function getMessages(userId: string, jobFilters?: string[]) {
  const queries = [Query.equal('userId', userId), Query.orderAsc('sentAt')];
  if (jobFilters?.length) {
    queries.push(Query.equal('jobId', jobFilters[0]));
  }
  return databases().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.messages,
    queries
  );
}
