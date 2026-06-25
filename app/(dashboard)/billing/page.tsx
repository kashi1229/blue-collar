'use client';

import { useState, useEffect } from 'react';
import {
  CreditCard, Check, AlertCircle,
  FileText, Download,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/hooks/use-auth';
import { usePlan } from '@/hooks/use-plan';
import { PLANS, getPlanById } from '@/lib/plans';
import { authFetch } from '@/lib/auth-fetch';
import toast from 'react-hot-toast';

interface Invoice {
  id: string;
  number: string | null;
  status: string;
  amountDue: number;
  amountPaid: number;
  currency: string;
  created: number;
  pdfUrl: string | null;
  hostedUrl: string | null;
}

export default function BillingPage() {
  const { user, refreshUser } = useAuth();
  const { planId, plan, limits, usage, isSubscriptionActive } = usePlan();

  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoicesLoading, setInvoicesLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showDowngradeModal, setShowDowngradeModal] = useState(false);
  const [downgradeTarget, setDowngradeTarget] = useState<string | null>(null);

  const currentBillingInterval = user?.billingInterval || 'month';

  useEffect(() => {
    if (!user?.stripeCustomerId) {
      setInvoicesLoading(false);
      return;
    }

    let cancelled = false;

    authFetch('/api/stripe/sync-invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stripeCustomerId: user.stripeCustomerId, limit: 12 }),
    })
      .then(res => res.json())
      .then(result => {
        if (!cancelled && result.data?.invoices) {
          setInvoices(result.data.invoices);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setInvoicesLoading(false);
      });

    return () => { cancelled = true; };
  }, [user?.stripeCustomerId]);

  const handleStripeAction = async (action: string, extraBody: Record<string, string> = {}) => {
    setActionLoading(action);
    try {
      const res = await authFetch('/api/stripe/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extraBody }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Request failed');

      if (result.data?.url) {
        window.location.href = result.data.url;
        return;
      }

      toast.success(result.data?.message || 'Done');
      await refreshUser();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpgrade = async (targetPlanId: string, billingInterval: 'month' | 'year') => {
    setActionLoading(`upgrade-${targetPlanId}`);
    try {
      const res = await authFetch('/api/stripe/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upgrade', planId: targetPlanId, billingInterval }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to start upgrade');
      if (result.data?.url) {
        window.location.href = result.data.url;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to start upgrade';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDowngrade = async () => {
    if (!downgradeTarget) return;
    setActionLoading('downgrade');
    try {
      const res = await authFetch('/api/stripe/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'downgrade', planId: downgradeTarget, billingInterval: currentBillingInterval }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Downgrade failed');
      toast.success(result.data?.message || 'Downgrade scheduled');
      setShowDowngradeModal(false);
      await refreshUser();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Downgrade failed';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const usageMeters = [
    { label: 'Jobs', used: usage.maxJobsPerMonth, limit: limits.maxJobsPerMonth },
    { label: 'Quotes', used: usage.maxQuotesPerMonth, limit: limits.maxQuotesPerMonth },
    { label: 'Invoices', used: usage.maxInvoicesPerMonth, limit: limits.maxInvoicesPerMonth },
    { label: 'Code Lookups', used: usage.maxCodeLookupsPerMonth, limit: limits.maxCodeLookupsPerMonth },
    { label: 'Parts Searches', used: usage.maxPartSearchesPerMonth, limit: limits.maxPartSearchesPerMonth },
    { label: 'Messages', used: usage.maxMessagesPerMonth, limit: limits.maxMessagesPerMonth },
  ];

  const formatAmount = (cents: number, currency: string) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);

  const planOrder = ['free', 'starter', 'pro', 'business'];
  const currentPlanIndex = planOrder.indexOf(planId);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Billing</h1>
          <p className="text-sm text-neutral-500 mt-1">Manage your subscription and billing information</p>
        </div>
        {planId !== 'free' && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleStripeAction('portal')}
            disabled={actionLoading !== null}
          >
            {actionLoading === 'portal' ? <Spinner className="h-4 w-4" /> : <CreditCard className="h-4 w-4 mr-1" />}
            Stripe Dashboard
          </Button>
        )}
      </div>

      {/* Current Plan Card */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-brand-500/10 flex items-center justify-center shrink-0">
              <CreditCard className="h-6 w-6 text-brand-500" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">{plan.name} Plan</h2>
                <Badge className="bg-brand-500 text-white">Current</Badge>
                {isSubscriptionActive && planId !== 'free' && (
                  <Badge className="bg-success-500 text-white">Active</Badge>
                )}
              </div>
              <p className="text-sm text-neutral-500 mt-1">
                {plan.monthlyPrice === 0 ? 'Free forever' : `$${plan.monthlyPrice}/${currentBillingInterval === 'year' ? 'yr' : 'mo'}`}
                {planId !== 'free' && currentBillingInterval === 'year' && ` ($${plan.monthlyPrice}/mo)`}
                {' — '}{plan.description}
              </p>
              {user?.subscriptionStatus === 'past_due' && (
                <p className="text-sm text-error-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" /> Payment past due
                </p>
              )}
              {user?.currentPeriodEnd && planId !== 'free' && (
                <p className="text-xs text-neutral-400 mt-1">
                  {user.subscriptionStatus === 'canceled' ? 'Access ends' : 'Renews'}: {new Date(user.currentPeriodEnd).toLocaleDateString()}
                </p>
              )}
              {planId !== 'free' && user?.billingInterval && (
                <p className="text-xs text-neutral-400 mt-1">
                  Billed {user.billingInterval === 'year' ? 'annually' : 'monthly'}
                </p>
              )}
            </div>
          </div>

          {planId !== 'free' && (
            <div className="flex gap-2 shrink-0">
              {user?.subscriptionStatus === 'canceled' ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleStripeAction('reactivate')}
                  disabled={actionLoading !== null}
                >
                  {actionLoading === 'reactivate' ? <Spinner className="h-4 w-4" /> : null}
                  Reactivate
                </Button>
              ) : (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowCancelModal(true)}
                    disabled={actionLoading !== null}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleStripeAction('portal')}
                    disabled={actionLoading !== null}
                  >
                    {actionLoading === 'portal' ? <Spinner className="h-4 w-4" /> : 'Manage'}
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Usage Meters */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {usageMeters.map(m => {
            const pct = m.limit > 0 ? Math.min(100, Math.round((m.used / m.limit) * 100)) : m.used > 0 ? 100 : 0;
            const isLimited = m.limit > 0 && m.limit < Infinity;
            return (
              <div key={m.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-neutral-600 dark:text-neutral-400">{m.label}</span>
                  <span className="text-neutral-500">
                    {isLimited ? `${m.used} / ${m.limit}` : `${m.used}`}
                  </span>
                </div>
                {isLimited && (
                  <div className="h-2 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct >= 90 ? 'bg-error-500' : pct >= 75 ? 'bg-warning-500' : 'bg-brand-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Plan Comparison */}
      <div>
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Compare Plans</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLANS.map(p => {
            const planIdx = planOrder.indexOf(p.id);
            const isCurrent = p.id === planId;
            const isUpgrade = planIdx > currentPlanIndex;
            const isDowngrade = planIdx < currentPlanIndex;

            return (
              <Card
                key={p.id}
                className={`p-4 flex flex-col ${
                  p.highlighted ? 'border-brand-500' : ''
                } ${isCurrent ? 'ring-2 ring-brand-500' : ''}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-neutral-900 dark:text-white">{p.name}</h4>
                  {isCurrent && <Badge className="bg-brand-500/10 text-brand-600 dark:text-brand-400 text-xs">Current</Badge>}
                </div>
                <p className="text-xl font-bold text-neutral-900 dark:text-white">
                  {p.monthlyPrice === 0 ? 'Free' : `$${p.monthlyPrice}`}
                  {p.monthlyPrice > 0 && <span className="text-sm font-normal text-neutral-500">/mo</span>}
                </p>
                {p.annualPrice > 0 && (
                  <p className="text-xs text-neutral-400 mb-2">${p.annualPrice}/yr (save {Math.round((1 - p.annualPrice / (p.monthlyPrice * 12)) * 100)}%)</p>
                )}
                <p className="text-xs text-neutral-500 mb-3">{p.description}</p>
                <ul className="space-y-1.5 mb-4 flex-1">
                  {p.features.slice(0, 5).map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs">
                      <Check className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${f.included ? 'text-success-500' : 'text-neutral-300 dark:text-neutral-600'}`} />
                      <span className={f.included ? 'text-neutral-700 dark:text-neutral-300' : 'text-neutral-400 dark:text-neutral-500'}>
                        {f.label}
                      </span>
                    </li>
                  ))}
                </ul>
                {isCurrent && planId !== 'free' && (
                  <Button variant="primary" size="sm" className="w-full" disabled>
                    Current Plan
                  </Button>
                )}
                {isCurrent && planId === 'free' && (
                  <Button variant="primary" size="sm" className="w-full" disabled>
                    Free
                  </Button>
                )}
                {isUpgrade && (
                  <div className="space-y-1">
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      onClick={() => handleUpgrade(p.id, 'month')}
                      disabled={actionLoading !== null}
                    >
                      {actionLoading === `upgrade-${p.id}` ? <Spinner className="h-4 w-4" /> : `Upgrade`}
                    </Button>
                    {p.annualPrice > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full text-xs"
                        onClick={() => handleUpgrade(p.id, 'year')}
                        disabled={actionLoading !== null}
                      >
                        {actionLoading === `upgrade-${p.id}` ? '' : `$${p.annualPrice}/yr`}
                      </Button>
                    )}
                  </div>
                )}
                {isDowngrade && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      setDowngradeTarget(p.id);
                      setShowDowngradeModal(true);
                    }}
                    disabled={actionLoading !== null}
                  >
                    Downgrade
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* Billing History */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-4">Billing History</h2>
        {invoicesLoading ? (
          <div className="flex items-center justify-center py-8">
            <Spinner className="h-6 w-6 text-neutral-400" />
          </div>
        ) : invoices.length === 0 ? (
          <p className="text-sm text-neutral-500 py-4 text-center">
            {user?.stripeCustomerId ? 'No invoices yet' : 'Subscribe to a plan to see invoices'}
          </p>
        ) : (
          <div className="space-y-2">
            {invoices.map(inv => {
              const statusColors: Record<string, string> = {
                paid: 'text-success-600 bg-success-50 dark:bg-success-500/10',
                open: 'text-warning-600 bg-warning-50 dark:bg-warning-500/10',
                past_due: 'text-error-600 bg-error-50 dark:bg-error-500/10',
                void: 'text-neutral-500 bg-neutral-100 dark:bg-neutral-800',
                uncollectible: 'text-neutral-500 bg-neutral-100 dark:bg-neutral-800',
              };
              return (
                <div key={inv.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                      <FileText className="h-4 w-4 text-neutral-500" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-neutral-900 dark:text-white">
                        {inv.number || 'Invoice'}
                      </p>
                      <p className="text-xs text-neutral-400">
                        {new Date(inv.created * 1000).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-neutral-900 dark:text-white">
                      {formatAmount(inv.amountPaid || inv.amountDue, inv.currency)}
                    </span>
                    <Badge className={`text-xs capitalize ${statusColors[inv.status] || ''}`}>
                      {inv.status}
                    </Badge>
                    {inv.pdfUrl && (
                      <a href={inv.pdfUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="sm">
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowCancelModal(false)}>
          <Card className="p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Cancel Subscription</h3>
            <p className="text-sm text-neutral-500 mb-4">
              Your {plan.name} plan will be cancelled at the end of the current billing period.
              You will lose access to premium features at that time.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setShowCancelModal(false)}>Keep Plan</Button>
              <Button
                variant="destructive"
                onClick={() => {
                  handleStripeAction('cancel');
                  setShowCancelModal(false);
                }}
                disabled={actionLoading !== null}
              >
                {actionLoading === 'cancel' ? <Spinner className="h-4 w-4" /> : null}
                Cancel Subscription
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Downgrade Modal */}
      {showDowngradeModal && downgradeTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowDowngradeModal(false)}>
          <Card className="p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-2">Downgrade Plan</h3>
            <p className="text-sm text-neutral-500 mb-4">
              You will be downgraded to {getPlanById(downgradeTarget as 'free' | 'starter' | 'pro' | 'business')?.name} at the end of the current billing period.
              Some features may become unavailable.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setShowDowngradeModal(false)}>Keep Current</Button>
              <Button
                variant="destructive"
                onClick={handleDowngrade}
                disabled={actionLoading !== null}
              >
                {actionLoading === 'downgrade' ? <Spinner className="h-4 w-4" /> : null}
                Confirm Downgrade
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
