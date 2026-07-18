import { cn } from '@/lib/cn';
import type { CardProps, CardSectionProps } from './Card.types';

export const Card = ({ className, children, ...props }: CardProps) => (
  <div
    className={cn(
      'rounded-xl border border-border bg-card text-card-foreground shadow-sm transition-shadow duration-200 hover:shadow-md',
      className,
    )}
    {...props}
  >
    {children}
  </div>
);

export const CardHeader = ({ className, children, ...props }: CardSectionProps) => (
  <div className={cn('flex flex-col gap-1.5 border-b border-border px-6 py-4', className)} {...props}>
    {children}
  </div>
);

export const CardBody = ({ className, children, ...props }: CardSectionProps) => (
  <div className={cn('px-6 py-5', className)} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ className, children, ...props }: CardSectionProps) => (
  <div
    className={cn('flex items-center gap-3 border-t border-border px-6 py-4', className)}
    {...props}
  >
    {children}
  </div>
);
