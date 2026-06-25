'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { countUserDocuments } from '@/lib/database';
import {
  getPlanById,
  getPlanLimits,
  isWithinLimit,
  getRemainingUsage,
  isFeatureIncluded,
  type PlanId,
  type PlanLimits,
  type PlanDefinition,
} from '@/lib/plans';

interface PlanUsage {
  maxJobsPerMonth: number;
  maxQuotesPerMonth: number;
  maxInvoicesPerMonth: number;
  maxCodeLookupsPerMonth: number;
  maxPartSearchesPerMonth: number;
  maxMessagesPerMonth: number;
  maxTeamMembers: number;
}

interface UsePlanReturn {
  plan: PlanDefinition;
  planId: PlanId;
  limits: PlanLimits;
  usage: PlanUsage;
  isFree: boolean;
  isStarter: boolean;
  isPro: boolean;
  isBusiness: boolean;
  hasFeature: (feature: string) => boolean;
  canUseFeature: (feature: keyof PlanLimits) => boolean;
  getRemaining: (feature: keyof PlanLimits) => number;
  isSubscriptionActive: boolean;
  isLoading: boolean;
}

function getCurrentMonthRange(): { startDate: string; endDate: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  return {
    startDate: start.toISOString(),
    endDate: end.toISOString(),
  };
}

const DEFAULT_USAGE: PlanUsage = {
  maxJobsPerMonth: 0,
  maxQuotesPerMonth: 0,
  maxInvoicesPerMonth: 0,
  maxCodeLookupsPerMonth: 0,
  maxPartSearchesPerMonth: 0,
  maxMessagesPerMonth: 0,
  maxTeamMembers: 1,
};

export function usePlan(): UsePlanReturn {
  const { user, isLoading: authLoading } = useAuth();
  const planId = user?.plan || 'free';
  const userId = user?.$id;

  const [usage, setUsage] = useState<PlanUsage>(DEFAULT_USAGE);
  const [usageLoading, setUsageLoading] = useState(true);

  const fetchUsage = useCallback(async () => {
    if (!userId) {
      setUsage(DEFAULT_USAGE);
      setUsageLoading(false);
      return;
    }

    setUsageLoading(true);
    try {
      const { startDate, endDate } = getCurrentMonthRange();

      const [jobs, quotes, invoices, codeLookups, parts, messages] = await Promise.all([
        countUserDocuments('jobs', userId, '$createdAt', startDate, endDate),
        countUserDocuments('quotes', userId, '$createdAt', startDate, endDate),
        countUserDocuments('invoices', userId, '$createdAt', startDate, endDate),
        countUserDocuments('codeLookups', userId, '$createdAt', startDate, endDate),
        countUserDocuments('parts', userId, '$createdAt', startDate, endDate),
        countUserDocuments('messages', userId, '$createdAt', startDate, endDate),
      ]);

      setUsage({
        maxJobsPerMonth: jobs,
        maxQuotesPerMonth: quotes,
        maxInvoicesPerMonth: invoices,
        maxCodeLookupsPerMonth: codeLookups,
        maxPartSearchesPerMonth: parts,
        maxMessagesPerMonth: messages,
        maxTeamMembers: 1,
      });
    } catch {
      // On error, keep previous usage values
    } finally {
      setUsageLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  const plan = useMemo(() => getPlanById(planId), [planId]);
  const limits = useMemo(() => getPlanLimits(planId), [planId]);

  return {
    plan,
    planId,
    limits,
    usage,
    isFree: planId === 'free',
    isStarter: planId === 'starter',
    isPro: planId === 'pro',
    isBusiness: planId === 'business',
    hasFeature: (feature: string) => isFeatureIncluded(planId, feature),
    canUseFeature: (feature: keyof PlanLimits) => isWithinLimit(planId, feature, usage[feature] || 0),
    getRemaining: (feature: keyof PlanLimits) => getRemainingUsage(planId, feature, usage[feature] || 0),
    isSubscriptionActive: user?.subscriptionStatus === 'active' || planId === 'free',
    isLoading: authLoading || usageLoading,
  };
}
