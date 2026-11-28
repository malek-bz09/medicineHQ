'use client';

import React from 'react';
import {
  CheckCircleIcon,
  InfoIcon,
  ShieldWarningIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  title?: string;
  action?: React.ReactNode;
}

const variantClasses: Record<AlertVariant, string> = {
  info: 'bg-[var(--color-semantic-info-bg)] border-[var(--color-semantic-info-border)] text-[var(--color-semantic-info-text)]',
  success: 'bg-[var(--color-semantic-success-bg)] border-[var(--color-semantic-success-border)] text-[var(--color-semantic-success-text)]',
  warning: 'bg-[var(--color-semantic-warning-bg)] border-[var(--color-semantic-warning-border)] text-[var(--color-semantic-warning-text)]',
  danger: 'bg-[var(--color-semantic-danger-bg)] border-[var(--color-semantic-danger-border)] text-[var(--color-semantic-danger-text)]',
};

const icons: Record<AlertVariant, React.ReactNode> = {
  info: <InfoIcon className="h-5 w-5 text-brand-azure shrink-0" aria-hidden="true" />,
  success: <CheckCircleIcon className="h-5 w-5 text-[var(--color-semantic-success-text)] shrink-0" aria-hidden="true" />,
  warning: <WarningCircleIcon className="h-5 w-5 text-[var(--color-semantic-warning-text)] shrink-0" aria-hidden="true" />,
  danger: <ShieldWarningIcon className="h-5 w-5 text-[var(--color-semantic-danger-text)] shrink-0" aria-hidden="true" />,
};

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  title,
  action,
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      role={variant === 'danger' ? 'alert' : 'status'}
      className={[
        'rounded-[var(--radius-md)] border p-[var(--space-4)]',
        'flex items-start gap-[var(--space-3)]',
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      <div className="mt-0.5">{icons[variant]}</div>
      <div className="flex-1 min-w-0 text-sm leading-relaxed">
        {title && <p className="font-semibold font-[var(--font-display)] mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};
