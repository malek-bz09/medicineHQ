'use client';

import React from 'react';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'inverse' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'origami-grad-deep text-ink-inverse border border-transparent hover:opacity-95 shadow-[var(--shadow-layer)]',
  secondary:
    'bg-surface-secondary text-ink-primary border border-line-default hover:bg-surface-tertiary hover:border-line-strong',
  outline:
    'bg-surface-primary text-ink-primary border border-line-default hover:bg-surface-secondary hover:border-brand-azure',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-surface-secondary hover:text-ink-primary',
  inverse:
    'bg-surface-primary text-brand-navy border border-transparent hover:bg-surface-secondary shadow-[var(--shadow-layer)]',
  danger:
    'bg-[var(--color-semantic-danger-bg)] text-[var(--color-semantic-danger-text)] border border-[var(--color-semantic-danger-border)] hover:opacity-90',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-[var(--space-4)] py-[var(--space-2)] text-sm gap-[var(--space-2)]',
  md: 'min-h-[44px] px-[var(--space-5)] py-[var(--space-2)] text-sm gap-[var(--space-2)]',
  lg: 'min-h-[48px] px-[var(--space-6)] py-[var(--space-3)] text-base gap-[var(--space-3)]',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      className = '',
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={[
          'inline-flex items-center justify-center font-semibold font-[var(--font-display)]',
          'rounded-[var(--radius-sm)] whitespace-nowrap shrink-0 origami-transition cursor-pointer',
          'disabled:opacity-55 disabled:cursor-not-allowed active:scale-[0.99]',
          variantClasses[variant],
          sizeClasses[size],
          fullWidth ? 'w-full' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {isLoading ? (
          <Spinner size="sm" tone="current" label="Traitement" />
        ) : (
          leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
        )}
        <span className="truncate">{children}</span>
        {!isLoading && rightIcon && <span className="inline-flex shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
