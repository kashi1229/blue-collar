'use client';

import { useState, useEffect } from 'react';
import {
  Megaphone, Plus, Trash2, Loader2, Eye, EyeOff,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { authFetch } from '@/lib/auth-fetch';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Announcement {
  $id: string;
  title: string;
  body: string;
  type: 'info' | 'warning' | 'success';
  active: boolean;
  $createdAt: string;
}

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState<'info' | 'warning' | 'success'>('info');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  async function fetchAnnouncements() {
    try {
      const res = await authFetch('/api/admin/announcements');
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.data);
      }
    } catch {
      console.error('Failed to fetch announcements');
    } finally {
      setIsLoading(false);
    }
  }

  const handleCreate = async () => {
    if (!title.trim() || !body.trim()) {
      toast.error('Title and body are required');
      return;
    }
    setIsSaving(true);
    try {
      const res = await authFetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body, type, active: true }),
      });
      if (res.ok) {
        toast.success('Announcement created');
        setShowCreate(false);
        setTitle('');
        setBody('');
        fetchAnnouncements();
      }
    } catch {
      toast.error('Failed to create announcement');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (id: string, currentActive: boolean) => {
    try {
      const res = await authFetch('/api/admin/announcements', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, active: !currentActive }),
      });
      if (res.ok) {
        fetchAnnouncements();
      }
    } catch {
      toast.error('Failed to update');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await authFetch(`/api/admin/announcements?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Announcement deleted');
        fetchAnnouncements();
      }
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        {[1, 2].map(i => (
          <div key={i} className="h-24 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <ScrollAnimate>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Announcements</h1>
            <p className="text-neutral-500 text-sm mt-1">Create platform-wide announcements visible to all users</p>
          </div>
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4 mr-1" /> New Announcement
          </Button>
        </div>
      </ScrollAnimate>

      {announcements.length === 0 && (
        <Card className="text-center py-12">
          <Megaphone className="h-12 w-12 text-neutral-300 dark:text-neutral-700 mx-auto mb-4" />
          <p className="text-sm text-neutral-500">No announcements yet.</p>
        </Card>
      )}

      <div className="space-y-3">
        {announcements.map((ann, i) => (
          <ScrollAnimate key={ann.$id} delay={0.05 * Math.min(i, 5)}>
            <Card>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-medium text-neutral-900 dark:text-white">{ann.title}</h3>
                    <Badge variant={ann.type === 'info' ? 'info' : ann.type === 'warning' ? 'warning' : 'success'}>
                      {ann.type}
                    </Badge>
                    {!ann.active && <Badge variant="default">Inactive</Badge>}
                  </div>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400 line-clamp-2">{ann.body}</p>
                  <p className="text-xs text-neutral-400 mt-2">{formatDate(ann.$createdAt)}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => toggleActive(ann.$id, ann.active)}>
                    {ann.active ? <Eye className="h-4 w-4 text-green-500" /> : <EyeOff className="h-4 w-4 text-neutral-400" />}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(ann.$id)}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </div>
            </Card>
          </ScrollAnimate>
        ))}
      </div>

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Announcement" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Title</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Scheduled Maintenance"
              className="w-full h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Body</label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              rows={4}
              placeholder="We'll be performing maintenance on..."
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">Type</label>
            <div className="flex gap-2">
              {(['info', 'warning', 'success'] as const).map(t => (
                <Button
                  key={t}
                  size="sm"
                  variant={type === t ? 'primary' : 'secondary'}
                  onClick={() => setType(t)}
                  className="capitalize"
                >
                  {t}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              Create
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
