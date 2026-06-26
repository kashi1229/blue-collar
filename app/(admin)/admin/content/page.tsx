'use client';

import { useState, useEffect } from 'react';
import {
  Palette, Save, Loader2, RotateCcw,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollAnimate } from '@/components/ui/scroll-animate';
import { authFetch } from '@/lib/auth-fetch';
import toast from 'react-hot-toast';

interface ContentData {
  theme: {
    primaryColor: string;
    accentColor: string;
    darkModeDefault: boolean;
  };
  copy: {
    heroTitle: string;
    heroSubtitle: string;
    featuresTitle: string;
  };
}

const defaultContent: ContentData = {
  theme: {
    primaryColor: '#0ea5e9',
    accentColor: '#8b5cf6',
    darkModeDefault: true,
  },
  copy: {
    heroTitle: 'Blue-Collar AI',
    heroSubtitle: 'Voice-powered business tools for tradespeople',
    featuresTitle: 'Everything You Need',
  },
};

export default function AdminContentPage() {
  const [content, setContent] = useState<ContentData>(defaultContent);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function fetchContent() {
      try {
        const res = await authFetch('/api/admin/content');
        if (res.ok) {
          const data = await res.json();
          if (data.data) {
            setContent({
              theme: { ...defaultContent.theme, ...data.data.theme },
              copy: { ...defaultContent.copy, ...data.data.copy },
            });
          }
        }
      } catch {
        console.error('Failed to fetch content');
      } finally {
        setIsLoading(false);
      }
    }
    fetchContent();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await authFetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(content),
      });
      if (res.ok) {
        toast.success('Content saved successfully');
      } else {
        toast.error('Failed to save content');
      }
    } catch {
      toast.error('Failed to save content');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setContent(defaultContent);
    toast.success('Reset to defaults (save to apply)');
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
        <div className="h-64 bg-neutral-200 dark:bg-neutral-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <ScrollAnimate>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Content & Theme</h1>
            <p className="text-neutral-500 text-sm mt-1">Customize platform appearance and content</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={handleReset}>
              <RotateCcw className="h-4 w-4 mr-1" /> Reset
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Save className="h-4 w-4 mr-1" />}
              Save Changes
            </Button>
          </div>
        </div>
      </ScrollAnimate>

      {/* Theme Settings */}
      <ScrollAnimate delay={0.05}>
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Palette className="h-5 w-5 text-brand-500" />
            <h3 className="text-sm font-medium text-neutral-900 dark:text-white">Theme Colors</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Primary Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={content.theme.primaryColor}
                  onChange={e => setContent(prev => ({
                    ...prev,
                    theme: { ...prev.theme, primaryColor: e.target.value },
                  }))}
                  className="h-10 w-14 rounded border border-neutral-200 dark:border-neutral-700 cursor-pointer"
                />
                <input
                  value={content.theme.primaryColor}
                  onChange={e => setContent(prev => ({
                    ...prev,
                    theme: { ...prev.theme, primaryColor: e.target.value },
                  }))}
                  className="flex-1 h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Accent Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={content.theme.accentColor}
                  onChange={e => setContent(prev => ({
                    ...prev,
                    theme: { ...prev.theme, accentColor: e.target.value },
                  }))}
                  className="h-10 w-14 rounded border border-neutral-200 dark:border-neutral-700 cursor-pointer"
                />
                <input
                  value={content.theme.accentColor}
                  onChange={e => setContent(prev => ({
                    ...prev,
                    theme: { ...prev.theme, accentColor: e.target.value },
                  }))}
                  className="flex-1 h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={content.theme.darkModeDefault}
                  onChange={e => setContent(prev => ({
                    ...prev,
                    theme: { ...prev.theme, darkModeDefault: e.target.checked },
                  }))}
                  className="h-4 w-4 rounded border-neutral-300"
                />
                <span className="text-sm text-neutral-700 dark:text-neutral-300">Default to dark mode</span>
              </label>
            </div>
          </div>

          {/* Preview */}
          <div className="mt-4 p-4 rounded-lg border border-neutral-200 dark:border-neutral-700">
            <p className="text-xs text-neutral-500 mb-2">Preview</p>
            <div className="flex gap-2">
              <div
                className="h-8 w-8 rounded-lg"
                style={{ backgroundColor: content.theme.primaryColor }}
              />
              <div
                className="h-8 w-8 rounded-lg"
                style={{ backgroundColor: content.theme.accentColor }}
              />
              <div className="flex-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center px-3">
                <span className="text-xs text-neutral-500">Button preview</span>
              </div>
            </div>
          </div>
        </Card>
      </ScrollAnimate>

      {/* Content Settings */}
      <ScrollAnimate delay={0.1}>
        <Card>
          <h3 className="text-sm font-medium text-neutral-900 dark:text-white mb-4">Landing Page Content</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Hero Title
              </label>
              <input
                value={content.copy.heroTitle}
                onChange={e => setContent(prev => ({
                  ...prev,
                  copy: { ...prev.copy, heroTitle: e.target.value },
                }))}
                className="w-full h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Hero Subtitle
              </label>
              <input
                value={content.copy.heroSubtitle}
                onChange={e => setContent(prev => ({
                  ...prev,
                  copy: { ...prev.copy, heroSubtitle: e.target.value },
                }))}
                className="w-full h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Features Section Title
              </label>
              <input
                value={content.copy.featuresTitle}
                onChange={e => setContent(prev => ({
                  ...prev,
                  copy: { ...prev.copy, featuresTitle: e.target.value },
                }))}
                className="w-full h-10 px-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>
        </Card>
      </ScrollAnimate>
    </div>
  );
}
