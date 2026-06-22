'use client';

import { Lock, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { usePlan } from '@/hooks/use-plan';
import { getPlanById, type PlanId } from '@/lib/plans';
import Link from 'next/link';

interface PlanGateProps {
  readonly requiredPlan: PlanId;
  readonly feature: string;
  readonly children: React.ReactNode;
}

const PLAN_ORDER: PlanId[] = ['free', 'starter', 'pro', 'business'];

function requiresUpgrade(currentPlan: PlanId, requiredPlan: PlanId): boolean {
  return PLAN_ORDER.indexOf(currentPlan) < PLAN_ORDER.indexOf(requiredPlan);
}

export function PlanGate({ requiredPlan, feature, children }: PlanGateProps) {
  const { planId } = usePlan();

  if (!requiresUpgrade(planId, requiredPlan)) {
    return <>{children}</>;
  }

  const requiredPlanDef = getPlanById(requiredPlan);

  return (
    <Card className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="h-12 w-12 rounded-full bg-brand-500/10 flex items-center justify-center mb-4">
        <Lock className="h-6 w-6 text-brand-500" />
      </div>
      <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">
        {feature} requires {requiredPlanDef.name} plan
      </h3>
      <p className="text-sm text-neutral-500 mb-4 max-w-md">
        Upgrade to the {requiredPlanDef.name} plan (${requiredPlanDef.price}/mo) to access {feature} and other premium features.
      </p>
      <Link href="/settings?tab=billing">
        <Button>
          Upgrade to {requiredPlanDef.name} <ArrowUpRight className="h-4 w-4 ml-1" />
        </Button>
      </Link>
    </Card>
  );
}

interface FeatureLimitBannerProps {
  readonly feature: string;
  readonly remaining: number;
  readonly unlimited?: boolean;
}

export function FeatureLimitBanner({ feature, remaining, unlimited }: FeatureLimitBannerProps) {
  if (unlimited || remaining === -1) return null;

  if (remaining <= 0) {
    return (
      <div className="bg-warning-500/10 border border-warning-500/20 rounded-lg px-4 py-3 flex items-center gap-3">
        <Lock className="h-4 w-4 text-warning-500 shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-medium text-neutral-900 dark:text-white">
            {feature} limit reached
          </p>
          <p className="text-xs text-neutral-500">
            Upgrade your plan for more {feature.toLowerCase()}.
          </p>
        </div>
        <Link href="/settings?tab=billing">
          <Button variant="secondary" size="sm">
            Upgrade
          </Button>
        </Link>
      </div>
    );
  }

  if (remaining <= 3) {
    return (
      <div className="bg-brand-500/5 border border-brand-500/20 rounded-lg px-4 py-2 flex items-center gap-2">
        <p className="text-xs text-neutral-600 dark:text-neutral-400">
          {remaining} {feature.toLowerCase()} remaining this month
        </p>
      </div>
    );
  }

  return null;
}
