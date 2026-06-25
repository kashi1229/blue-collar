import { getAdminDatabases } from '@/lib/server-appwrite';
import { appwriteConfig } from '@/lib/appwrite-config';
import { Query } from 'node-appwrite';
import { getPlanLimits, type PlanId } from '@/lib/plans';

export type UsageFeature =
  | 'codeLookups'
  | 'parts'
  | 'messages'
  | 'quotes'
  | 'jobs'
  | 'invoices';

const FEATURE_LIMIT_KEY: Record<UsageFeature, keyof ReturnType<typeof getPlanLimits>> = {
  codeLookups: 'maxCodeLookupsPerMonth',
  parts: 'maxPartSearchesPerMonth',
  messages: 'maxMessagesPerMonth',
  quotes: 'maxQuotesPerMonth',
  jobs: 'maxJobsPerMonth',
  invoices: 'maxInvoicesPerMonth',
};

export interface UsageResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
}

export function getBillingPeriodStart(
  currentPeriodEnd: string | undefined | null,
  billingInterval: string | undefined | null
): string {
  if (currentPeriodEnd) {
    const endDate = new Date(currentPeriodEnd);
    const ms = billingInterval === 'year' ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
    return new Date(endDate.getTime() - ms).toISOString();
  }

  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
}

export async function getUsage(
  userId: string,
  feature: UsageFeature,
  planId: PlanId,
  currentPeriodEnd?: string | null,
  billingInterval?: string | null
): Promise<UsageResult> {
  const limitKey = FEATURE_LIMIT_KEY[feature];
  const limits = getPlanLimits(planId);
  const limit = limits[limitKey] as number;

  if (limit === Infinity || limit < 0) {
    return { allowed: true, used: 0, limit, remaining: Infinity };
  }

  const collectionId = appwriteConfig.collections[feature];
  if (!collectionId) {
    return { allowed: false, used: 0, limit: 0, remaining: 0 };
  }

  const periodStart = getBillingPeriodStart(currentPeriodEnd, billingInterval);

  const db = getAdminDatabases();

  const queries = [
    Query.equal('userId', userId),
    Query.greaterThanEqual('$createdAt', periodStart),
    Query.limit(1),
  ];

  const result = await db.listDocuments(
    appwriteConfig.databaseId,
    collectionId,
    queries
  );

  const used = result.total;
  const allowed = used < limit;
  const remaining = Math.max(0, limit - used);

  return { allowed, used, limit, remaining };
}
