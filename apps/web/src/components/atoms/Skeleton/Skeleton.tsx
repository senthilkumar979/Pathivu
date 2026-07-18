import { cn } from '@/lib/cn';
import type { SkeletonProps } from './Skeleton.types';

export const Skeleton = ({ className, width, height, style, ...props }: SkeletonProps) => (
  <div
    aria-hidden="true"
    className={cn('animate-pulse rounded-lg bg-muted', className)}
    style={{ width, height, ...style }}
    {...props}
  />
);
