import { Slot } from '@radix-ui/react-slot';
import { forwardRef } from 'react';
import { cn } from '@/lib/cn';
import { Spinner } from '@/components/atoms/Spinner';
import type { ButtonProps } from './Button.types';

const variantStyles = {
  primary:
    'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 hover:shadow-md active:scale-[0.98]',
  secondary:
    'bg-secondary text-secondary-foreground border border-border shadow-sm hover:bg-muted hover:shadow-md active:scale-[0.98]',
  ghost: 'text-foreground hover:bg-muted active:scale-[0.98]',
  danger:
    'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 hover:shadow-md active:scale-[0.98]',
} as const;

const sizeStyles = {
  sm: 'h-8 gap-1.5 px-3 text-xs rounded-lg',
  md: 'h-10 gap-2 px-4 text-sm rounded-lg',
  lg: 'h-12 gap-2.5 px-6 text-base rounded-lg',
} as const;

const buttonClassName = (
  variant: ButtonProps['variant'],
  size: ButtonProps['size'],
  className?: string,
) =>
  cn(
    'inline-flex items-center justify-center font-medium transition-all duration-200',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    variantStyles[variant ?? 'primary'],
    sizeStyles[size ?? 'md'],
    className,
  );

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      children,
      type = 'button',
      asChild = false,
      ...props
    },
    ref,
  ) => {
    if (asChild) {
      return (
        <Slot ref={ref} className={buttonClassName(variant, size, className)} {...props}>
          {children}
        </Slot>
      );
    }

    const isDisabled = disabled ?? isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={buttonClassName(variant, size, className)}
        {...props}
      >
        {isLoading ? <Spinner size="sm" className="shrink-0" /> : leftIcon}
        {children}
        {!isLoading && rightIcon}
      </button>
    );
  },
);

Button.displayName = 'Button';
