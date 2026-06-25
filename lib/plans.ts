import type { User } from '@/types';

// ─── Plan IDs ─────────────────────────────────────────────

export type PlanId = User['plan'];
export type BillingInterval = 'month' | 'year';

// ─── Plan Definitions ─────────────────────────────────────

export interface PlanFeature {
  readonly label: string;
  readonly included: boolean;
}

export interface PlanDefinition {
  readonly id: PlanId;
  readonly name: string;
  readonly monthlyPrice: number;
  readonly annualPrice: number;
  readonly description: string;
  readonly features: PlanFeature[];
  readonly limits: PlanLimits;
  readonly stripePriceId?: string;
  readonly stripePriceIdAnnual?: string;
  readonly highlighted?: boolean;
}

export interface PlanLimits {
  readonly maxJobsPerMonth: number;
  readonly maxQuotesPerMonth: number;
  readonly maxInvoicesPerMonth: number;
  readonly maxCodeLookupsPerMonth: number;
  readonly maxPartSearchesPerMonth: number;
  readonly maxMessagesPerMonth: number;
  readonly maxTeamMembers: number;
}

// ─── Plan Constants ───────────────────────────────────────

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: {
    maxJobsPerMonth: 5,
    maxQuotesPerMonth: 5,
    maxInvoicesPerMonth: 3,
    maxCodeLookupsPerMonth: 0,
    maxPartSearchesPerMonth: 0,
    maxMessagesPerMonth: 0,
    maxTeamMembers: 1,
  },
  starter: {
    maxJobsPerMonth: 50,
    maxQuotesPerMonth: 50,
    maxInvoicesPerMonth: 30,
    maxCodeLookupsPerMonth: 10,
    maxPartSearchesPerMonth: 10,
    maxMessagesPerMonth: 0,
    maxTeamMembers: 1,
  },
  pro: {
    maxJobsPerMonth: -1, // unlimited
    maxQuotesPerMonth: -1,
    maxInvoicesPerMonth: -1,
    maxCodeLookupsPerMonth: -1,
    maxPartSearchesPerMonth: -1,
    maxMessagesPerMonth: 50,
    maxTeamMembers: 1,
  },
  business: {
    maxJobsPerMonth: -1,
    maxQuotesPerMonth: -1,
    maxInvoicesPerMonth: -1,
    maxCodeLookupsPerMonth: -1,
    maxPartSearchesPerMonth: -1,
    maxMessagesPerMonth: -1,
    maxTeamMembers: 5,
  },
};

export const PLANS: PlanDefinition[] = [
  {
    id: 'free',
    name: 'Free',
    monthlyPrice: 0,
    annualPrice: 0,
    description: 'Try Blue-Collar AI with limited features',
    stripePriceId: '',
    stripePriceIdAnnual: '',
    features: [
      { label: 'Voice Estimator (5 jobs/mo)', included: true },
      { label: 'Invoice & Payments (3/mo)', included: true },
      { label: 'Job History (5 jobs/mo)', included: true },
      { label: 'Code Lookup', included: false },
      { label: 'Parts Assistant', included: false },
      { label: 'Client Texting AI', included: false },
      { label: 'Priority support', included: false },
    ],
    limits: PLAN_LIMITS.free,
  },
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: 49,
    annualPrice: 499,
    description: 'For solo electricians getting started',
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER || '',
    stripePriceIdAnnual: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER_ANNUAL || '',
    features: [
      { label: 'Voice Estimator (50 jobs/mo)', included: true },
      { label: 'Invoice & Payments (30/mo)', included: true },
      { label: 'Job History (50 jobs/mo)', included: true },
      { label: 'Code Lookup (10/mo)', included: true },
      { label: 'Parts Assistant (10/mo)', included: true },
      { label: 'Client Texting AI', included: false },
      { label: 'Email support', included: true },
    ],
    limits: PLAN_LIMITS.starter,
  },
  {
    id: 'pro',
    name: 'Pro',
    monthlyPrice: 99,
    annualPrice: 999,
    description: 'For growing electrical businesses',
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO || '',
    stripePriceIdAnnual: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_ANNUAL || '',
    highlighted: true,
    features: [
      { label: 'Voice Estimator (unlimited)', included: true },
      { label: 'Invoice & Payments (unlimited)', included: true },
      { label: 'Job History (unlimited)', included: true },
      { label: 'Code Lookup (unlimited)', included: true },
      { label: 'Parts Assistant (unlimited)', included: true },
      { label: 'Client Texting AI (50/mo)', included: true },
      { label: 'Priority support', included: true },
      { label: 'Custom branding', included: true },
    ],
    limits: PLAN_LIMITS.pro,
  },
  {
    id: 'business',
    name: 'Business',
    monthlyPrice: 199,
    annualPrice: 1999,
    description: 'For teams and contractors',
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_BUSINESS || '',
    stripePriceIdAnnual: process.env.NEXT_PUBLIC_STRIPE_PRICE_BUSINESS_ANNUAL || '',
    features: [
      { label: 'Everything in Pro', included: true },
      { label: 'Client Texting AI (unlimited)', included: true },
      { label: 'Team accounts (5 users)', included: true },
      { label: 'Advanced analytics', included: true },
      { label: 'API access', included: true },
      { label: 'Dedicated support', included: true },
    ],
    limits: PLAN_LIMITS.business,
  },
];

// ─── Plan Helpers ─────────────────────────────────────────

export function getPlanById(planId: PlanId): PlanDefinition {
  return PLANS.find(p => p.id === planId) || PLANS[0];
}

export function getPlanPrice(planId: PlanId, interval: BillingInterval = 'month'): number {
  const plan = getPlanById(planId);
  return interval === 'year' ? plan.annualPrice : plan.monthlyPrice;
}

export function getPlanLimits(planId: PlanId): PlanLimits {
  return getPlanById(planId).limits;
}

export function getStripePriceId(planId: PlanId, interval: BillingInterval = 'month'): string | undefined {
  const plan = getPlanById(planId);
  if (planId === 'free') return undefined;
  return interval === 'year' ? plan.stripePriceIdAnnual : plan.stripePriceId;
}

export function isFeatureIncluded(planId: PlanId, feature: string): boolean {
  const plan = getPlanById(planId);
  return plan.features.some(f => f.label.toLowerCase().includes(feature.toLowerCase()) && f.included);
}

/**
 * Check if a usage count is within the plan limit.
 * Returns true if unlimited (-1) or within limit.
 */
export function isWithinLimit(planId: PlanId, feature: keyof PlanLimits, currentUsage: number): boolean {
  const limits = getPlanLimits(planId);
  const max = limits[feature];
  if (max === -1) return true; // unlimited
  return currentUsage < max;
}

/**
 * Get remaining usage for a feature. Returns -1 if unlimited.
 */
export function getRemainingUsage(planId: PlanId, feature: keyof PlanLimits, currentUsage: number): number {
  const limits = getPlanLimits(planId);
  const max = limits[feature];
  if (max === -1) return -1; // unlimited
  return Math.max(0, max - currentUsage);
}

/**
 * Plan hierarchy for comparison. Higher number = higher tier.
 */
const PLAN_HIERARCHY: Record<PlanId, number> = {
  free: 0,
  starter: 1,
  pro: 2,
  business: 3,
};

export function isPlanHigherThan(a: PlanId, b: PlanId): boolean {
  return PLAN_HIERARCHY[a] > PLAN_HIERARCHY[b];
}

export function isPlanLowerThan(a: PlanId, b: PlanId): boolean {
  return PLAN_HIERARCHY[a] < PLAN_HIERARCHY[b];
}

export function getUpgradeTarget(currentPlan: PlanId): PlanId | null {
  const hierarchy = PLAN_HIERARCHY[currentPlan];
  if (hierarchy >= 3) return null; // already at highest
  const entries = Object.entries(PLAN_HIERARCHY) as [PlanId, number][];
  const next = entries.find(([, v]) => v === hierarchy + 1);
  return next ? next[0] : null;
}

export function getDowngradeTarget(currentPlan: PlanId): PlanId | null {
  const hierarchy = PLAN_HIERARCHY[currentPlan];
  if (hierarchy <= 0) return null; // already at lowest
  const entries = Object.entries(PLAN_HIERARCHY) as [PlanId, number][];
  const prev = entries.find(([, v]) => v === hierarchy - 1);
  return prev ? prev[0] : null;
}
