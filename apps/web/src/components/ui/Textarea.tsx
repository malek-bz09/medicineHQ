'use client';

import React, { useId } from 'react';

const REQUIRED_MARK = '*';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, helperText, error, id, required, disabled, rows = 4, className = '', ...props }, ref) => {
    const generatedId = useId();
    const textareaId = id || generatedId;
    const errorId = `${textareaId}-error`;
    const helperId = `${textareaId}-helper`;

    return (
      <div className={`flex flex-col gap-[var(--space-1)] w-full ${className}`}>
        {label && (
          <label
            htmlFor={textareaId}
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

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={[
            'w-full rounded-[var(--radius-sm)] bg-surface-primary p-[var(--space-3)]',
            'border text-sm text-ink-primary placeholder:text-ink-muted',
            'origami-transition resize-y min-h-[104px]',
            error
              ? 'border-[var(--color-semantic-danger-border)] bg-[var(--color-semantic-danger-bg)]/40'
              : 'border-line-default hover:border-line-strong focus:border-brand-azure',
            disabled ? 'bg-surface-secondary opacity-65 cursor-not-allowed' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        />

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

Textarea.displayName = 'Textarea';
