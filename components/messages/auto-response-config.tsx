'use client';

import { useState, useEffect, useCallback } from 'react';
import { Settings, ChevronDown, ChevronUp, Clock, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'bcauto-response-config';

export interface AutoResponseConfig {
  enabled: boolean;
  style: 'professional' | 'friendly' | 'formal';
  customRules: string;
  businessHoursOnly: boolean;
  businessHoursStart: string;
  businessHoursEnd: string;
}

const DEFAULT_CONFIG: AutoResponseConfig = {
  enabled: false,
  style: 'professional',
  customRules: '',
  businessHoursOnly: false,
  businessHoursStart: '08:00',
  businessHoursEnd: '18:00',
};

export function loadAutoResponseConfig(): AutoResponseConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return DEFAULT_CONFIG;
}

function saveConfig(config: AutoResponseConfig): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function isWithinBusinessHours(config: AutoResponseConfig): boolean {
  if (!config.businessHoursOnly) return true;
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const current = hours * 60 + minutes;
  const [startH, startM] = config.businessHoursStart.split(':').map(Number);
  const [endH, endM] = config.businessHoursEnd.split(':').map(Number);
  const start = startH * 60 + startM;
  const end = endH * 60 + endM;
  return current >= start && current <= end;
}

interface AutoResponseConfigPanelProps {
  className?: string;
}

export function AutoResponseConfigPanel({ className }: AutoResponseConfigPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState<AutoResponseConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    setConfig(loadAutoResponseConfig());
  }, []);

  const handleToggle = useCallback(() => {
    setConfig(prev => {
      const next = { ...prev, enabled: !prev.enabled };
      saveConfig(next);
      if (next.enabled) {
        toast.success('Auto-response enabled');
      } else {
        toast.success('Auto-response disabled');
      }
      return next;
    });
  }, []);

  const handleStyleChange = useCallback((style: AutoResponseConfig['style']) => {
    setConfig(prev => {
      const next = { ...prev, style };
      saveConfig(next);
      return next;
    });
  }, []);

  const handleRulesChange = useCallback((rules: string) => {
    setConfig(prev => ({ ...prev, customRules: rules }));
  }, []);

  const handleBusinessHoursToggle = useCallback(() => {
    setConfig(prev => {
      const next = { ...prev, businessHoursOnly: !prev.businessHoursOnly };
      saveConfig(next);
      return next;
    });
  }, []);

  const handleSave = useCallback(() => {
    saveConfig(config);
    toast.success('Auto-response settings saved');
  }, [config]);

  return (
    <div className={cn('border-t border-neutral-200 dark:border-neutral-800', className)}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-neutral-500" />
          <span className="font-medium text-neutral-700 dark:text-neutral-300">Auto-Response</span>
          <Badge variant={config.enabled ? 'success' : 'default'}>
            {config.enabled ? 'On' : 'Off'}
          </Badge>
        </div>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-neutral-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-neutral-400" />
        )}
      </button>

      {isOpen && (
        <div className="px-4 pb-4 space-y-4 border-t border-neutral-100 dark:border-neutral-800/50 pt-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-neutral-900 dark:text-white">Enable Auto-Response</p>
              <p className="text-xs text-neutral-500">AI responds to client messages automatically</p>
            </div>
            <button
              onClick={handleToggle}
              className={cn(
                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                config.enabled ? 'bg-brand-500' : 'bg-neutral-300 dark:bg-neutral-600'
              )}
            >
              <span className={cn(
                'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                config.enabled ? 'translate-x-6' : 'translate-x-1'
              )} />
            </button>
          </div>

          <div>
            <p className="text-sm font-medium text-neutral-900 dark:text-white mb-2">Response Style</p>
            <div className="flex gap-2">
              {(['professional', 'friendly', 'formal'] as const).map(style => (
                <button
                  key={style}
                  onClick={() => handleStyleChange(style)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border',
                    config.style === style
                      ? 'bg-brand-500 text-white border-brand-500'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                  )}
                >
                  {style.charAt(0).toUpperCase() + style.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-neutral-900 dark:text-white mb-1">Custom Rules</p>
            <p className="text-xs text-neutral-500 mb-2">Add instructions for AI responses</p>
            <textarea
              value={config.customRules}
              onChange={e => handleRulesChange(e.target.value)}
              placeholder="e.g., Always mention we offer 24/7 emergency service..."
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-neutral-500" />
                <p className="text-sm font-medium text-neutral-900 dark:text-white">Business Hours Only</p>
              </div>
              <button
                onClick={handleBusinessHoursToggle}
                className={cn(
                  'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                  config.businessHoursOnly ? 'bg-brand-500' : 'bg-neutral-300 dark:bg-neutral-600'
                )}
              >
                <span className={cn(
                  'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                  config.businessHoursOnly ? 'translate-x-6' : 'translate-x-1'
                )} />
              </button>
            </div>
            {config.businessHoursOnly && (
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={config.businessHoursStart}
                  onChange={e => setConfig(prev => ({ ...prev, businessHoursStart: e.target.value }))}
                  className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-xs"
                />
                <span className="text-xs text-neutral-500">to</span>
                <input
                  type="time"
                  value={config.businessHoursEnd}
                  onChange={e => setConfig(prev => ({ ...prev, businessHoursEnd: e.target.value }))}
                  className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-xs"
                />
              </div>
            )}
            <p className="text-[10px] text-neutral-400 mt-1">
              When enabled, AI only auto-responds during business hours
            </p>
          </div>

          <Button size="sm" onClick={handleSave} className="w-full">
            <Save className="h-3.5 w-3.5 mr-1.5" />
            Save Settings
          </Button>
        </div>
      )}
    </div>
  );
}
