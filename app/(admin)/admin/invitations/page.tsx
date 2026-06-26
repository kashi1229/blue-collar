'use client';

import { useState, useEffect } from 'react';
import {
  Mail, Plus, Copy, Trash2, Loader2, Check,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { authFetch } from '@/lib/auth-fetch';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Invitation {
  $id: string;
  token: string;
  email?: string;
  status: string;
  usedCount: number;
  maxUses: number;
  $createdAt: string;
}

export default function AdminInvitationsPage() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetchInvitations();
  }, []);

  async function fetchInvitations() {
    try {
      const res = await authFetch('/api/admin/invitations');
      if (res.ok) {
        const data = await res.json();
        setInvitations(data.data);
      }
    } catch {
      console.error('Failed to fetch invitations');
    } finally {
      setIsLoading(false);
    }
  }

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      const res = await authFetch('/api/admin/invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newEmail || undefined }),
      });
      if (res.ok) {
        toast.success('Invitation created');
        setShowCreate(false);
        setNewEmail('');
        fetchInvitations();
      } else {
        toast.error('Failed to create invitation');
      }
    } catch {
      toast.error('Failed to create invitation');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await authFetch(`/api/admin/invitations?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Invitation deleted');
        fetchInvitations();
      }
    } catch {
      toast.error('Failed to delete invitation');
    }
  };

  const copyLink = (token: string, id: string) => {
    const url = `${window.location.origin}/sign-up?invite=${token}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success('Link copied to clipboard');
  };

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        {[1, 2, 3].map(i => (
          <div key={i} className="h-20 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <ScrollAnimate>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Invitations</h1>
            <p className="text-neutral-500 text-sm mt-1">Generate free access links for beta testers</p>
          </div>
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4 mr-1" /> New Invitation
          </Button>
        </div>
      </ScrollAnimate>

      {invitations.length === 0 && (
        <Card className="text-center py-12">
          <Mail className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
          <p className="text-sm text-neutral-500">No invitations yet. Create one to get started.</p>
        </Card>
      )}

      <div className="space-y-2">
        {invitations.map((inv, i) => (
          <ScrollAnimate key={inv.$id} delay={0.05 * Math.min(i, 5)}>
            <Card>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <Mail className="h-5 w-5 text-neutral-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono text-neutral-700 dark:text-neutral-300 truncate">
                        {inv.token.slice(0, 8)}...
                      </span>
                      <Badge variant={inv.status === 'active' ? 'success' : inv.status === 'used' ? 'info' : 'default'}>
                        {inv.status}
                      </Badge>
                    </div>
                    {inv.email && (
                      <p className="text-xs text-neutral-500 mt-0.5">Sent to: {inv.email}</p>
                    )}
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Created {formatDate(inv.$createdAt)} · Used {inv.usedCount || 0} time{(inv.usedCount || 0) !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyLink(inv.token, inv.$id)}
                  >
                    {copiedId === inv.$id ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(inv.$id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </div>
            </Card>
          </ScrollAnimate>
        ))}
      </div>

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Invitation" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Email (optional)
            </label>
            <input
              type="email"
              value={newEmail}
              onChange={e => setNewEmail(e.target.value)}
              placeholder="test@example.com"
              className="w-full h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
            <p className="text-xs text-neutral-400 mt-1">Leave blank for a generic link</p>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={isCreating}>
              {isCreating ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Create Link
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
