'use client';

import { useMemo } from 'react';
import { useAuth } from '@/hooks/use-auth';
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

export function usePlan(): UsePlanReturn {
  const { user } = useAuth();
  const planId = user?.plan || 'free';

  const plan = useMemo(() => getPlanById(planId), [planId]);
  const limits = useMemo(() => getPlanLimits(planId), [planId]);

  // Usage tracking - simplified for client-side
  // In production, these would come from Appwrite queries
  const usage: PlanUsage = useMemo(() => ({
    maxJobsPerMonth: 0,
    maxQuotesPerMonth: 0,
    maxInvoicesPerMonth: 0,
    maxCodeLookupsPerMonth: 0,
    maxPartSearchesPerMonth: 0,
    maxMessagesPerMonth: 0,
    maxTeamMembers: 1,
  }), []);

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
    isLoading: false,
  };
}
