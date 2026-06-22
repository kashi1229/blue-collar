'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CreditCard, Check, ArrowUpRight, ArrowDownRight,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/hooks/use-auth';
import { usePlan } from '@/hooks/use-plan';
import { PLANS, getUpgradeTarget, getDowngradeTarget, getPlanById, type PlanId } from '@/lib/plans';
import { authFetch } from '@/lib/auth-fetch';
import toast from 'react-hot-toast';

export function BillingTab() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const { planId, plan, isSubscriptionActive } = usePlan();
  const [isLoading, setIsLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showDowngradeModal, setShowDowngradeModal] = useState(false);
  const [downgradeTarget, setDowngradeTarget] = useState<string | null>(null);

  const upgradeTarget = getUpgradeTarget(planId);
  const downgradeTargetPlan = getDowngradeTarget(planId);

  const handleAuthError = (error: unknown) => {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('session') || message.includes('Session') || message.includes('sign in')) {
      toast.error('Your session has expired. Please sign in again.');
      router.push('/sign-in');
      return true;
    }
    return false;
  };

  const handleUpgrade = async (targetPlanId: string) => {
    setIsLoading(true);
    try {
      const response = await authFetch('/api/stripe/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upgrade', planId: targetPlanId }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to start upgrade');
      }
      if (result.data?.url) {
        window.location.href = result.data.url;
      }
    } catch (error) {
      if (handleAuthError(error)) return;
      const message = error instanceof Error ? error.message : 'Failed to start upgrade';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDowngrade = async (targetPlanId: string) => {
    setIsLoading(true);
    try {
      const response = await authFetch('/api/stripe/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'downgrade', planId: targetPlanId }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to process downgrade');
      }
      await refreshUser();
      toast.success(`Downgraded to ${getPlanById(targetPlanId as PlanId).name} plan`);
      setShowDowngradeModal(false);
    } catch (error) {
      if (handleAuthError(error)) return;
      const message = error instanceof Error ? error.message : 'Failed to downgrade';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    setIsLoading(true);
    try {
      const response = await authFetch('/api/stripe/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to cancel subscription');
      }
      await refreshUser();
      toast.success('Subscription cancelled. You will retain access until the end of your billing period.');
      setShowCancelModal(false);
    } catch (error) {
      if (handleAuthError(error)) return;
      const message = error instanceof Error ? error.message : 'Failed to cancel subscription';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenPortal = async () => {
    setIsLoading(true);
    try {
      const response = await authFetch('/api/stripe/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'portal' }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to open billing portal');
      }
      if (result.data?.url) {
        window.location.href = result.data.url;
      }
    } catch (error) {
      if (handleAuthError(error)) return;
      const message = error instanceof Error ? error.message : 'Failed to open billing portal';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Billing & Subscription</h2>

      {/* Current Plan Card */}
      <Card variant="outlined" className="border-brand-500 bg-brand-500/5">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-neutral-900 dark:text-white">{plan.name} Plan</h3>
              <Badge className="bg-brand-500 text-white">Current</Badge>
              {isSubscriptionActive && planId !== 'free' && (
                <Badge className="bg-success-500 text-white">Active</Badge>
              )}
            </div>
            <p className="text-sm text-neutral-500 mt-1">
              {plan.price === 0 ? 'Free forever' : `$${plan.price}/month`} — {plan.description}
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
          <span className="text-2xl font-bold text-brand-500">
            {plan.price === 0 ? 'Free' : `$${plan.price}`}
            {plan.price > 0 && <span className="text-sm font-normal text-neutral-500">/mo</span>}
          </span>
        </div>
      </Card>

      {/* Manage Subscription */}
      {planId !== 'free' && (
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleOpenPortal}
            disabled={isLoading}
          >
            <CreditCard className="h-4 w-4 mr-1" /> Manage Payment Method
          </Button>
          {downgradeTargetPlan && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDowngradeTarget(downgradeTargetPlan);
                setShowDowngradeModal(true);
              }}
              disabled={isLoading}
            >
              <ArrowDownRight className="h-4 w-4 mr-1" /> Downgrade Plan
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-error-500 hover:text-error-600 hover:bg-error-500/10"
            onClick={() => setShowCancelModal(true)}
            disabled={isLoading}
          >
            Cancel Subscription
          </Button>
        </div>
      )}

      {/* Plan Comparison */}
      <div>
        <h3 className="text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-3">All Plans</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLANS.map(p => {
            const isCurrent = p.id === planId;
            const isUpgrade = upgradeTarget === p.id;
            const isDowngrade = downgradeTargetPlan === p.id;

            return (
              <Card
                key={p.id}
                variant="outlined"
                className={isCurrent ? 'border-brand-500' : ''}
              >
                <div className="flex flex-col h-full">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-neutral-900 dark:text-white">{p.name}</h4>
                    {isCurrent && <Badge className="bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs">Current</Badge>}
                  </div>
                  <p className="text-xl font-bold text-neutral-900 dark:text-white">
                    {p.price === 0 ? 'Free' : `$${p.price}`}
                    {p.price > 0 && <span className="text-sm font-normal text-neutral-500">/mo</span>}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1 mb-3">{p.description}</p>
                  <ul className="space-y-1.5 mb-4 flex-1">
                    {p.features.slice(0, 4).map((f, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs">
                        <Check className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${f.included ? 'text-success-500' : 'text-neutral-300 dark:text-neutral-600'}`} />
                        <span className={f.included ? 'text-neutral-700 dark:text-neutral-300' : 'text-neutral-400 dark:text-neutral-500'}>
                          {f.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {isCurrent ? (
                    <Button variant="primary" size="sm" className="w-full" disabled>
                      Current Plan
                    </Button>
                  ) : isUpgrade ? (
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      onClick={() => handleUpgrade(p.id)}
                      isLoading={isLoading}
                    >
                      Upgrade <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  ) : isDowngrade ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setDowngradeTarget(p.id);
                        setShowDowngradeModal(true);
                      }}
                    >
                      Downgrade
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm" className="w-full" disabled>
                      {p.price < plan.price ? 'Downgrade' : 'Upgrade'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Upgrade Modal */}
      {upgradeTarget && (
        <Modal
          isOpen={false}
          onClose={() => {}}
          title="Upgrade Plan"
          size="sm"
        >
          <div />
        </Modal>
      )}

      {/* Downgrade Confirmation Modal */}
      <Modal
        isOpen={showDowngradeModal}
        onClose={() => setShowDowngradeModal(false)}
        title="Downgrade Plan"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Are you sure you want to downgrade to the {downgradeTarget ? getPlanById(downgradeTarget as PlanId).name : ''} plan?
            Some features may become unavailable. Your downgrade will take effect at the end of your current billing period.
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowDowngradeModal(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => downgradeTarget && handleDowngrade(downgradeTarget)}
              isLoading={isLoading}
            >
              Confirm Downgrade
            </Button>
          </div>
        </div>
      </Modal>

      {/* Cancel Subscription Modal */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel Subscription"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your current billing period. You can resubscribe at any time.
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowCancelModal(false)}>
              Keep Subscription
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelSubscription}
              isLoading={isLoading}
            >
              Cancel Subscription
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
