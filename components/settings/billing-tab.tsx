'use client';

import { useRouter } from 'next/navigation';
import {
  CreditCard, ArrowUpRight,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/use-auth';
import { usePlan } from '@/hooks/use-plan';

export function BillingTab() {
  const router = useRouter();
  const { user } = useAuth();
  const { planId, plan, isSubscriptionActive } = usePlan();

  return (
    <div className="space-y-6">
      {/* Banner linking to new billing page */}
      <Card className="p-6">
        <div className="flex flex-col items-center text-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-brand-500/10 flex items-center justify-center">
            <CreditCard className="h-6 w-6 text-brand-500" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-1">
              Manage Your Subscription
            </h3>
            <p className="text-sm text-neutral-500 max-w-md">
              View your plan, usage, billing history, and manage your payment methods from the new Billing dashboard.
            </p>
          </div>
          <Button onClick={() => router.push('/billing')}>
            Open Billing Dashboard
            <ArrowUpRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </Card>

      {/* Quick summary card */}
      <Card className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-lg bg-brand-500/10 flex items-center justify-center shrink-0">
              <CreditCard className="h-5 w-5 text-brand-500" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-neutral-900 dark:text-white">{plan.name} Plan</h3>
                <Badge className="bg-brand-500 text-white">Current</Badge>
                {isSubscriptionActive && planId !== 'free' && (
                  <Badge className="bg-success-500 text-white">Active</Badge>
                )}
              </div>
              <p className="text-sm text-neutral-500 mt-1">
                {plan.monthlyPrice === 0 ? 'Free forever' : `$${plan.monthlyPrice}/month`} — {plan.description}
              </p>
              {user?.subscriptionStatus === 'past_due' && (
                <p className="text-sm text-error-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" /> Payment past due
                </p>
              )}
              {user?.currentPeriodEnd && (
                <p className="text-xs text-neutral-400 mt-1">
                  {user.subscriptionStatus === 'canceled' ? 'Access ends' : 'Renews'}: {new Date(user.currentPeriodEnd).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
