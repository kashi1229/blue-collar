export type UserRole = 'user' | 'super_admin';

export interface User {
  readonly $id: string;
  readonly email: string;
  name: string;
  businessName: string;
  trade: 'electrician' | 'plumber' | 'hvac' | 'general';
  serviceArea: string;
  phone: string;
  plan: 'free' | 'starter' | 'pro' | 'business';
  role: UserRole;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  subscriptionStatus?: 'active' | 'canceled' | 'past_due' | 'trialing' | 'incomplete' | '';
  currentPeriodEnd?: string;
  billingInterval?: 'month' | 'year';
  billingEmail?: string;
  billingAddress?: string;
  taxId?: string;
  stripeDefaultPaymentMethodId?: string;
  avatarUrl?: string;
  notifyEmail?: string;
  notifySms?: string;
  notifyPush?: string;
  notifyMarketing?: string;
  createdAt?: string;
}

export interface Job {
  readonly $id: string;
  readonly userId: string;
  title: string;
  description: string;
  status: 'draft' | 'quoted' | 'in_progress' | 'completed' | 'invoiced' | 'paid';
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  address: string;
  quoteAmount: number;
  invoiceAmount: number;
  createdAt?: string;
  completedAt?: string;
}

export interface LineItem {
  readonly id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Quote {
  readonly $id: string;
  readonly jobId: string;
  readonly userId: string;
  items: LineItem[];
  subtotal: number;
  tax: number;
  taxRate: number;
  total: number;
  pdfUrl?: string;
  status: 'draft' | 'sent' | 'accepted' | 'declined';
  notes?: string;
  createdAt?: string;
}

export interface Invoice {
  readonly $id: string;
  readonly jobId: string;
  readonly userId: string;
  readonly quoteId?: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  items: LineItem[];
  subtotal: number;
  tax: number;
  taxRate: number;
  total: number;
  stripePaymentId?: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'void';
  dueDate: string;
  notes?: string;
  createdAt?: string;
  paidAt?: string;
}

export interface PartLookup {
  readonly $id: string;
  readonly userId: string;
  description: string;
  partNumber: string;
  name: string;
  supplier: string;
  price: number;
  availability: 'in_stock' | 'limited' | 'out_of_stock' | 'unknown';
  url?: string;
  createdAt?: string;
}

export interface CodeLookup {
  readonly $id: string;
  readonly userId: string;
  question: string;
  answer: string;
  codeReference: string;
  section?: string;
  createdAt?: string;
}

export interface ClientMessage {
  readonly $id: string;
  readonly jobId?: string;
  readonly userId: string;
  clientPhone: string;
  clientName?: string;
  direction: 'inbound' | 'outbound';
  content: string;
  aiGenerated: boolean;
  sentAt?: string;
}

export interface VoiceRecording {
  readonly blob: Blob;
  readonly duration: number;
  readonly mimeType: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

export interface TranscriptionResult {
  text: string;
  duration: number;
}

export interface AIQuoteResult {
  title: string;
  description: string;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
  }>;
  notes: string;
  estimatedDuration: string;
}

export interface AICodeResult {
  answer: string;
  codeReference: string;
  section: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface AIPartResult {
  name: string;
  partNumber: string;
  description: string;
  supplier: string;
  price: number;
  availability: 'in_stock' | 'limited' | 'out_of_stock' | 'unknown';
}

export interface AIMessageResult {
  response: string;
  tone: 'professional' | 'friendly' | 'formal';
  suggestedFollowUp?: string;
}
