'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell, Check, CheckCheck, FileText, Mic, Package,
  MessageSquare, Clock, CreditCard, X,
} from 'lucide-react';
import { useNotifications, type Notification, type NotificationType } from '@/hooks/use-notifications';
import { cn } from '@/lib/utils';

// ─── Helpers ─────────────────────────────────────────────

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'invoice_overdue':
    case 'invoice_sent': return <FileText className="h-4 w-4" />;
    case 'payment_received': return <CreditCard className="h-4 w-4" />;
    case 'quote_pending': return <Mic className="h-4 w-4" />;
    case 'new_message': return <MessageSquare className="h-4 w-4" />;
    case 'job_completed': return <Clock className="h-4 w-4" />;
    default: return <Bell className="h-4 w-4" />;
  }
}

function getPriorityColor(priority: Notification['priority']) {
  switch (priority) {
    case 'high': return 'bg-red-500/10 text-red-500 border-red-500/20';
    case 'medium': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
    case 'low': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
    default: return 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 border-neutral-200 dark:border-neutral-700';
  }
}

// ─── Types ───────────────────────────────────────────────

interface NotificationPanelProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

// ─── Component ───────────────────────────────────────────

export function NotificationPanel({ isOpen, onClose }: NotificationPanelProps) {
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    formatRelativeTime,
  } = useNotifications();

  const panelRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen, onClose]);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  const handleNotificationClick = useCallback((notification: Notification) => {
    markAsRead(notification.id);
    router.push(notification.href);
    onClose();
  }, [markAsRead, router, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={panelRef}
      className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-neutral-900 rounded-xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden z-50"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-neutral-500" />
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
            Notifications
          </h3>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-brand-500 text-white rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1 px-2 py-1 text-xs text-neutral-500 hover:text-brand-500 transition-colors rounded"
              title="Mark all as read"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Mark all read</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 rounded text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-h-[60vh] overflow-y-auto">
        {isLoading && notifications.length === 0 && (
          <div className="px-4 py-8 text-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 dark:border-neutral-700 border-t-brand-500 mx-auto" />
            <p className="text-xs text-neutral-500 mt-3">Loading notifications...</p>
          </div>
        )}

        {!isLoading && notifications.length === 0 && (
          <div className="px-4 py-8 text-center">
            <Bell className="h-8 w-8 text-neutral-300 dark:text-neutral-600 mx-auto mb-3" />
            <p className="text-sm text-neutral-500">No notifications</p>
            <p className="text-xs text-neutral-400 mt-1">You&apos;re all caught up!</p>
          </div>
        )}

        {notifications.map((notification) => (
          <button
            key={notification.id}
            onClick={() => handleNotificationClick(notification)}
            className={cn(
              'w-full flex items-start gap-3 px-4 py-3 text-left transition-colors border-b border-neutral-100 dark:border-neutral-800 last:border-0',
              notification.read
                ? 'opacity-60 hover:opacity-100'
                : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
            )}
          >
            {/* Icon */}
            <div className={cn(
              'mt-0.5 p-1.5 rounded-lg shrink-0 border',
              getPriorityColor(notification.priority)
            )}>
              {getNotificationIcon(notification.type)}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className={cn(
                  'text-sm font-medium truncate',
                  notification.read
                    ? 'text-neutral-600 dark:text-neutral-400'
                    : 'text-neutral-900 dark:text-white'
                )}>
                  {notification.title}
                </span>
                {!notification.read && (
                  <span className="h-2 w-2 bg-brand-500 rounded-full shrink-0" />
                )}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                {notification.description}
              </p>
              <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-1">
                {formatRelativeTime(notification.timestamp)}
              </p>
            </div>

            {/* Read indicator */}
            {notification.read && (
              <Check className="h-3.5 w-3.5 text-green-500 shrink-0 mt-1" />
            )}
          </button>
        ))}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="px-4 py-2 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/30">
          <p className="text-xs text-neutral-400 text-center">
            {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Bell Button with Badge ──────────────────────────────

interface NotificationBellProps {
  readonly onClick: () => void;
}

export function NotificationBell({ onClick }: NotificationBellProps) {
  const { unreadCount } = useNotifications();

  return (
    <button
      onClick={onClick}
      className="relative p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
      title={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-[10px] font-bold bg-brand-500 text-white rounded-full">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
}
