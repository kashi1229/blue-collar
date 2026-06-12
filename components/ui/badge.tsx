import { type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
}

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
    success: 'bg-success-50 text-success-600 dark:bg-success-500/10 dark:text-success-500',
    warning: 'bg-warning-50 text-warning-600 dark:bg-warning-500/10 dark:text-warning-500',
    error: 'bg-error-50 text-error-600 dark:bg-error-500/10 dark:text-error-500',
    info: 'bg-info-50 text-info-600 dark:bg-info-500/10 dark:text-info-500',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

export { Badge };
