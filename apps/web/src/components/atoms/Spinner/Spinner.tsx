import { cn } from '@/lib/cn';
import type { SpinnerProps } from './Spinner.types';

const sizeStyles = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-8 w-8 border-[3px]',
} as const;

export const Spinner = ({ className, size = 'md', label = 'Loading', ...props }: SpinnerProps) => (
  <div
    role="status"
    aria-label={label}
    className={cn(
      'animate-spin rounded-full border-muted border-t-accent',
      sizeStyles[size],
      className,
    )}
    {...props}
  />
);
