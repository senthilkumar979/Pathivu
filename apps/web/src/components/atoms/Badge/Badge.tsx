import { cn } from '@/lib/cn';
import type { BadgeProps } from './Badge.types';

const variantStyles = {
  default: 'bg-muted text-muted-foreground',
  accent: 'bg-accent/15 text-accent',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-destructive/15 text-destructive',
  outline: 'border border-border bg-transparent text-muted-foreground',
} as const;

export const Badge = ({ className, variant = 'default', children, ...props }: BadgeProps) => (
  <span
    className={cn(
      'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium transition-colors',
      variantStyles[variant],
      className,
    )}
    {...props}
  >
    {children}
  </span>
);
