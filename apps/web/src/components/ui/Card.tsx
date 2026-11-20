'use client';

import React from 'react';

export type CardVariant = 'default' | 'layered' | 'deep' | 'folded' | 'interactive';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
}

const variantClasses: Record<CardVariant, string> = {
  default: 'bg-surface-primary border border-line-subtle text-ink-primary shadow-[var(--shadow-layer)]',
  layered: 'bg-surface-secondary border border-line-subtle text-ink-primary',
  deep: 'origami-grad-deep border border-transparent text-ink-inverse',
  folded: 'bg-surface-primary border border-line-subtle text-ink-primary origami-fold-corner overflow-hidden shadow-[var(--shadow-layer)]',
  interactive:
    'bg-surface-primary border border-line-subtle text-ink-primary shadow-[var(--shadow-layer)] hover:-translate-y-0.5 hover:border-brand-azure hover:shadow-[var(--shadow-soft)] origami-transition',
};

const paddingClasses: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-[var(--space-4)]',
  md: 'p-[var(--space-6)]',
  lg: 'p-[var(--space-8)]',
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ variant = 'default', padding = 'md', className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={[
          'rounded-[var(--radius-md)]',
          variantClasses[variant],
          paddingClasses[padding],
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
