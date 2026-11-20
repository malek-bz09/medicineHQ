'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'brand' | 'inverse' | 'current';
  label?: string;
  className?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({
  size = 'md',
  tone = 'brand',
  label = 'Chargement en cours',
  className = '',
}) => {
  const sizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-5 w-5';
  const toneClass =
    tone === 'inverse'
      ? 'text-ink-inverse'
      : tone === 'current'
        ? 'text-current'
        : 'text-brand-azure';

  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-flex items-center justify-center ${className}`}
    >
      <Loader2
        className={`animate-spin ${sizeClass} ${toneClass}`}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
};
