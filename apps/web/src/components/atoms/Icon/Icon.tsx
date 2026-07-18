import { cn } from '@/lib/cn';
import type { IconProps } from './Icon.types';

export const Icon = ({ icon: LucideIcon, label, className, size = 20, ...props }: IconProps) => (
  <LucideIcon
    size={size}
    className={cn('shrink-0', className)}
    aria-hidden={label ? undefined : true}
    aria-label={label}
    role={label ? 'img' : undefined}
    {...props}
  />
);
