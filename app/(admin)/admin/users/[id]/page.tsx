'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Mail, Phone, MapPin, Briefcase,
  CreditCard, Shield, Trash2, Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { useAuth } from '@/hooks/use-auth';
import { authFetch } from '@/lib/auth-fetch';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface UserData {
  $id: string;
  name: string;
  email: string;
  businessName: string;
  trade: string;
  serviceArea: string;
  phone: string;
  plan: string;
  role: string;
  subscriptionStatus: string;
  $createdAt: string;
}

export default function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user: currentUser } = useAuth();
  const router = useRouter();
  const [targetUser, setTargetUser] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await authFetch(`/api/admin/users/${id}`);
        if (res.ok) {
          const data = await res.json();
          setTargetUser(data.data);
        } else {
          toast.error('User not found');
          router.push('/admin/users');
        }
      } catch {
        toast.error('Failed to load user');
      } finally {
        setIsLoading(false);
      }
    }
    fetchUser();
  }, [id, router]);

  const handleRoleChange = async (newRole: string) => {
    if (!targetUser) return;
    setIsUpdating(true);
    try {
      const res = await authFetch(`/api/admin/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        setTargetUser(prev => prev ? { ...prev, role: newRole } : null);
        toast.success(`Role updated to ${newRole}`);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to update role');
      }
    } catch {
      toast.error('Failed to update role');
    } finally {
      setIsUpdating(false);
    }
  };

  const handlePlanChange = async (newPlan: string) => {
    if (!targetUser) return;
    setIsUpdating(true);
    try {
      const res = await authFetch(`/api/admin/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: newPlan }),
      });
      if (res.ok) {
        setTargetUser(prev => prev ? { ...prev, plan: newPlan } : null);
        toast.success(`Plan updated to ${newPlan}`);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to update plan');
      }
    } catch {
      toast.error('Failed to update plan');
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="h-64 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!targetUser) return null;

  const isSelf = targetUser.$id === currentUser?.$id;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Back link */}
      <ScrollAnimate>
        <Link href="/admin/users" className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to Users
        </Link>
      </ScrollAnimate>

      {/* User Header */}
      <ScrollAnimate delay={0.05}>
        <Card>
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 rounded-full bg-neutral-200 dark:bg-neutral-700 flex items-center justify-center text-xl font-bold text-neutral-600 dark:text-neutral-300 shrink-0">
              {(targetUser.name || targetUser.email || '?')[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
                  {targetUser.name || 'Unnamed'}
                </h2>
                {targetUser.role === 'super_admin' && (
                  <Badge variant="error"><Shield className="h-3 w-3 mr-1" /> Super Admin</Badge>
                )}
                <Badge variant={targetUser.plan === 'free' ? 'default' : 'success'} className="capitalize">
                  {targetUser.plan}
                </Badge>
              </div>
              <p className="text-sm text-neutral-500 mt-1">{targetUser.email}</p>
            </div>
          </div>
        </Card>
      </ScrollAnimate>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ScrollAnimate delay={0.1}>
          <Card>
            <h3 className="text-sm font-medium text-neutral-500 mb-3">Profile</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-neutral-400" />
                <span className="text-neutral-700 dark:text-neutral-300">{targetUser.email}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-neutral-400" />
                <span className="text-neutral-700 dark:text-neutral-300">{targetUser.phone || 'Not set'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-neutral-400" />
                <span className="text-neutral-700 dark:text-neutral-300">{targetUser.serviceArea || 'Not set'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Briefcase className="h-4 w-4 text-neutral-400" />
                <span className="text-neutral-700 dark:text-neutral-300 capitalize">{targetUser.trade}</span>
              </div>
            </div>
          </Card>
        </ScrollAnimate>

        <ScrollAnimate delay={0.15}>
          <Card>
            <h3 className="text-sm font-medium text-neutral-500 mb-3">Subscription</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <CreditCard className="h-4 w-4 text-neutral-400" />
                <span className="text-neutral-700 dark:text-neutral-300 capitalize">{targetUser.plan} plan</span>
              </div>
              <div className="text-sm">
                <span className="text-neutral-500">Status: </span>
                <Badge variant={targetUser.subscriptionStatus === 'active' ? 'success' : 'default'}>
                  {targetUser.subscriptionStatus || 'None'}
                </Badge>
              </div>
              <div className="text-sm text-neutral-500">
                Joined {formatDate(targetUser.$createdAt)}
              </div>
            </div>
          </Card>
        </ScrollAnimate>
      </div>

      {/* Actions */}
      <ScrollAnimate delay={0.2}>
        <Card>
          <h3 className="text-sm font-medium text-neutral-500 mb-4">Admin Actions</h3>
          <div className="space-y-4">
            {/* Role */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-neutral-900 dark:text-white">Role</p>
                <p className="text-xs text-neutral-500">Control user access level</p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={targetUser.role === 'user' ? 'primary' : 'secondary'}
                  onClick={() => handleRoleChange('user')}
                  disabled={isUpdating || isSelf}
                >
                  User
                </Button>
                <Button
                  size="sm"
                  variant={targetUser.role === 'super_admin' ? 'primary' : 'secondary'}
                  onClick={() => handleRoleChange('super_admin')}
                  disabled={isUpdating || isSelf}
                  className={targetUser.role === 'super_admin' ? 'bg-red-500 hover:bg-red-600' : ''}
                >
                  Super Admin
                </Button>
              </div>
            </div>

            {/* Plan */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-neutral-900 dark:text-white">Plan</p>
                <p className="text-xs text-neutral-500">Change subscription plan</p>
              </div>
              <div className="flex gap-1">
                {['free', 'starter', 'pro', 'business'].map(plan => (
                  <Button
                    key={plan}
                    size="sm"
                    variant={targetUser.plan === plan ? 'primary' : 'secondary'}
                    onClick={() => handlePlanChange(plan)}
                    disabled={isUpdating}
                    className="capitalize text-xs"
                  >
                    {plan}
                  </Button>
                ))}
              </div>
            </div>

            {isSelf && (
              <p className="text-xs text-amber-500">You cannot change your own role or delete your account.</p>
            )}
          </div>
        </Card>
      </ScrollAnimate>
    </div>
  );
}
