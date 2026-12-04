'use client';

import React, { useId } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';

const REQUIRED_MARK = '*';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      helperText,
      error,
      options,
      placeholder,
      id,
      required,
      disabled,
      className = '',
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const errorId = `${selectId}-error`;
    const helperId = `${selectId}-helper`;

    return (
      <div className={`flex flex-col gap-[var(--space-1)] w-full ${className}`}>
        {label && (
          <label
            htmlFor={selectId}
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
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            required={required}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            className={[
              'w-full min-h-[44px] appearance-none rounded-[var(--radius-sm)] bg-surface-primary',
              'pl-[var(--space-3)] pr-10 border text-sm text-ink-primary',
              'origami-transition cursor-pointer',
              error
                ? 'border-[var(--color-semantic-danger-border)] bg-[var(--color-semantic-danger-bg)]/40'
                : 'border-line-default hover:border-line-strong focus:border-brand-azure',
              disabled ? 'bg-surface-secondary opacity-65 cursor-not-allowed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
          </select>

          <CaretDownIcon
            className="pointer-events-none absolute right-[var(--space-3)] h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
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

Select.displayName = 'Select';
