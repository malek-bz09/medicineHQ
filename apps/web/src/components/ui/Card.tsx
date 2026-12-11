'use client';

import React from 'react';

export type CardVariant =
  | 'default'
  | 'layered'
  | 'deep'
  | 'folded'
  | 'interactive'
  | 'glass'
  | 'glass-interactive'
  | 'glass-elevated'
  | 'glass-blue'
  | 'frosted';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
}

const variantClasses: Record<CardVariant, string> = {
  /* Solid White Card Styles */
  default:
    'bg-surface-primary border border-transparent text-ink-primary shadow-[var(--shadow-layer)]',
  layered: 'bg-surface-secondary border border-transparent text-ink-primary',
  deep: 'origami-grad-deep border border-transparent text-ink-inverse',
  folded:
    'bg-surface-primary border border-transparent text-ink-primary origami-fold-corner overflow-hidden shadow-[var(--shadow-layer)]',
  interactive:
    'bg-surface-primary border border-transparent text-ink-primary shadow-[var(--shadow-layer)] hover:-translate-y-0.5 hover:border-brand-azure hover:shadow-[var(--shadow-soft)] origami-transition',

  /* Frosted Glass Card Styles */
  glass:
    'bg-white/[0.18] backdrop-blur-2xl border border-transparent text-ink-primary shadow-[var(--shadow-soft)] hover:border-brand-azure/20 origami-transition',
  'glass-interactive':
    'bg-white/[0.18] backdrop-blur-2xl border border-transparent text-ink-primary shadow-[var(--shadow-soft)] hover:bg-white/[0.28] hover:border-brand-azure/30 origami-transition',
  'glass-elevated':
    'bg-white/[0.24] backdrop-blur-2xl border border-transparent text-ink-primary shadow-[var(--shadow-soft)] hover:bg-white/[0.32] hover:border-brand-azure/40 origami-transition',
  'glass-blue':
    'bg-[#003A75]/[0.18] backdrop-blur-2xl border border-transparent text-brand-navy shadow-[var(--shadow-soft)] hover:bg-[#003A75]/[0.26] hover:-translate-y-0.5 hover:border-[#003A75]/35 hover:shadow-[var(--shadow-elevated)] origami-transition',
  frosted:
    'student-header-frosted-sky border border-white/35 text-ink-primary shadow-[var(--shadow-soft)]',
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
        data-card-variant={variant}
        className={[
          'medhq-card',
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
