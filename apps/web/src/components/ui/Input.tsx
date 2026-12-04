'use client';

import React, { useId } from 'react';

const REQUIRED_MARK = '*';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      helperText,
      error,
      leftIcon,
      rightSlot,
      id,
      required,
      disabled,
      className = '',
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const helperId = `${inputId}-helper`;

    return (
      <div className={`flex flex-col gap-[var(--space-1)] w-full ${className}`}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-ink-primary flex items-center gap-[var(--space-1)]"
          >
            <span>{label}</span>
            {required && (
              <span className="text-brand-azure" aria-hidden="true">
                {REQUIRED_MARK}
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span className="pointer-events-none absolute left-[var(--space-3)] text-ink-muted inline-flex">
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            className={[
              'w-full min-h-[44px] rounded-[var(--radius-sm)] bg-surface-primary',
              'border text-sm text-ink-primary placeholder:text-ink-muted',
              'origami-transition',
              leftIcon ? 'pl-10' : 'pl-[var(--space-3)]',
              rightSlot ? 'pr-10' : 'pr-[var(--space-3)]',
              error
                ? 'border-[var(--color-semantic-danger-border)] bg-[var(--color-semantic-danger-bg)]/40'
                : 'border-line-default hover:border-line-strong focus:border-brand-azure',
              disabled ? 'bg-surface-secondary opacity-65 cursor-not-allowed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            {...props}
          />

          {rightSlot && (
            <div className="absolute right-[var(--space-2)] flex items-center">
              {rightSlot}
            </div>
          )}
        </div>

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="text-xs font-medium text-[var(--color-semantic-danger-text)]"
          >
            {error}
          </p>
        ) : (
          helperText && (
            <p id={helperId} className="text-xs text-ink-muted">
              {helperText}
            </p>
          )
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
