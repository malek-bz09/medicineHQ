'use client';

import React from 'react';

export type BadgeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'deep';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-secondary text-ink-secondary border border-line-subtle',
  info: 'bg-[var(--color-semantic-info-bg)] text-[var(--color-semantic-info-text)] border border-[var(--color-semantic-info-border)]',
  success: 'bg-[var(--color-semantic-success-bg)] text-[var(--color-semantic-success-text)] border border-[var(--color-semantic-success-border)]',
  warning: 'bg-[var(--color-semantic-warning-bg)] text-[var(--color-semantic-warning-text)] border border-[var(--color-semantic-warning-border)]',
  danger: 'bg-[var(--color-semantic-danger-bg)] text-[var(--color-semantic-danger-text)] border border-[var(--color-semantic-danger-border)]',
  deep: 'origami-grad-deep text-ink-inverse border border-transparent',
};

/**
 * Semantic Status Badge using soft origami small corner radius (not pill capsules).
 * Pair with an icon or explicit label so status is never communicated by color alone.
 */
export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  icon,
  className = '',
  children,
  ...props
}) => {
  return (
    <span
      className={[
        'inline-flex items-center gap-[var(--space-1)] px-[var(--space-2)] py-[var(--space-1)]',
        'rounded-[var(--radius-sm)] text-xs font-semibold leading-none whitespace-nowrap shrink-0',
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {icon && <span className="inline-flex shrink-0" aria-hidden="true">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
