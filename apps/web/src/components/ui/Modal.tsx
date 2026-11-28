'use client';

import React, { useEffect, useId } from 'react';
import { XIcon } from '@phosphor-icons/react';
import { Button } from './button';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  children,
}) => {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-[var(--space-4)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-brand-navy/40 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog panel */}
      <div
        className={[
          'relative z-10 w-full rounded-[var(--radius-lg)] bg-surface-primary',
          'border border-line-subtle shadow-[var(--shadow-elevated)]',
          'flex flex-col max-h-[90vh] overflow-hidden',
          sizeClasses[size],
        ].join(' ')}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-[var(--space-4)] px-[var(--space-6)] py-[var(--space-5)] border-b border-line-subtle">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-xl font-bold text-ink-primary leading-snug"
            >
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-sm text-ink-muted">
                {description}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="!px-2.5"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {/* Scrollable body */}
        <div className="px-[var(--space-6)] py-[var(--space-5)] overflow-y-auto flex-1">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-[var(--space-6)] py-[var(--space-4)] bg-surface-canvas border-t border-line-subtle flex flex-wrap items-center justify-end gap-[var(--space-3)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
