'use client';

import React, { useId } from 'react';
import { CheckIcon } from '@phosphor-icons/react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: React.ReactNode;
  description?: string;
  error?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, id, disabled, className = '', ...props }, ref) => {
    const generatedId = useId();
    const checkboxId = id || generatedId;
    const errorId = `${checkboxId}-error`;

    return (
      <div className={`flex flex-col gap-[var(--space-1)] ${className}`}>
        <label
          htmlFor={checkboxId}
          className={`flex items-start gap-[var(--space-3)] select-none ${
            disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          <span className="relative flex h-5 w-5 shrink-0 items-center justify-center mt-0.5">
            <input
              ref={ref}
              id={checkboxId}
              type="checkbox"
              disabled={disabled}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              className="peer sr-only"
              {...props}
            />
            <span
              className={[
                'h-5 w-5 rounded-[var(--radius-xs)] border origami-transition flex items-center justify-center',
                'bg-surface-primary border-line-default',
                'peer-hover:border-brand-azure',
                'peer-focus-visible:shadow-[var(--shadow-focus)]',
                'peer-checked:bg-brand-azure peer-checked:border-brand-azure',
              ].join(' ')}
            >
              <CheckIcon className="h-3.5 w-3.5 text-ink-inverse opacity-0 peer-checked:opacity-100" />
            </span>
            <CheckIcon
              className="pointer-events-none absolute h-3.5 w-3.5 text-ink-inverse opacity-0 peer-checked:opacity-100 origami-transition"
              aria-hidden="true"
            />
          </span>

          <span className="flex flex-col text-sm leading-snug">
            <span className="font-medium text-ink-primary">{label}</span>
            {description && (
              <span className="mt-0.5 text-xs text-ink-muted">
                {description}
              </span>
            )}
          </span>
        </label>

        {error && (
          <p
            id={errorId}
            role="alert"
            className="text-xs font-medium text-[var(--color-semantic-danger-text)] pl-8"
          >
            {error}
          </p>
        )}
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';
