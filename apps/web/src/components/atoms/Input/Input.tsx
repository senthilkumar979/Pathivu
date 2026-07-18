import { forwardRef, useId } from 'react';
import { cn } from '@/lib/cn';
import type { InputProps } from './Input.types';

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, leftAddon, rightAddon, id, disabled, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    const hintId = hint ? `${inputId}-hint` : undefined;

    return (
      <div className="flex w-full flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-foreground">
            {label}
          </label>
        )}
        <div
          className={cn(
            'flex items-center overflow-hidden rounded-lg border bg-card shadow-sm transition-all duration-200',
            'focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
            error ? 'border-destructive' : 'border-input hover:border-muted-foreground/30',
            disabled && 'opacity-50',
          )}
        >
          {leftAddon && (
            <span className="flex items-center pl-3 text-muted-foreground">{leftAddon}</span>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
            className={cn(
              'h-10 w-full bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground',
              'focus:outline-none disabled:cursor-not-allowed',
              leftAddon && 'pl-2',
              rightAddon && 'pr-2',
              className,
            )}
            {...props}
          />
          {rightAddon && (
            <span className="flex items-center pr-3 text-muted-foreground">{rightAddon}</span>
          )}
        </div>
        {error && (
          <p id={errorId} role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        {!error && hint && (
          <p id={hintId} className="text-xs text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
