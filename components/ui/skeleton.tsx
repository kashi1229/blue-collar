import { cn } from '@/lib/utils';

export interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circle' | 'rectangle';
}

function Skeleton({ className, variant = 'text' }: SkeletonProps) {
  const variants = {
    text: 'h-4 w-full rounded',
    circle: 'h-10 w-10 rounded-full',
    rectangle: 'h-32 w-full rounded-lg',
  };

  return (
    <div
      className={cn(
        'animate-pulse bg-neutral-200 dark:bg-neutral-800',
        variants[variant],
        className
      )}
    />
  );
}

export { Skeleton };
