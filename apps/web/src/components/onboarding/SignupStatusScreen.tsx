'use client';

import React, { useEffect } from 'react';
import { CheckIcon, ClockIcon, XIcon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import type { AccountStatus } from '@/types';

export type SignupStatusState = 'pending' | 'success' | 'failed';

export function mapAccountStatusToSignupState(status?: AccountStatus): SignupStatusState {
  if (status === 'approved') return 'success';
  if (status === 'refused' || status === 'suspended') return 'failed';
  return 'pending';
}

const STATUS_CONFIG: Record<
  SignupStatusState,
  {
    icon: typeof ClockIcon;
    iconClass: string;
    title: string;
    sentence: string;
  }
> = {
  pending: {
    icon: ClockIcon,
    iconClass: 'text-[var(--color-semantic-warning-text)]',
    title: 'Compte en attente',
    sentence: 'Votre inscription est en cours de validation par notre équipe.',
  },
  success: {
    icon: CheckIcon,
    iconClass: 'text-[var(--color-semantic-success-text)]',
    title: 'Inscription validée',
    sentence: 'Votre compte est désormais actif et prêt à être utilisé.',
  },
  failed: {
    icon: XIcon,
    iconClass: 'text-[var(--color-semantic-danger-text)]',
    title: 'Inscription refusée',
    sentence: 'Votre dossier d’inscription n’a pas pu être validé.',
  },
};

export interface SignupStatusCardProps {
  state: SignupStatusState;
  onDismiss?: () => void;
  className?: string;
}

export const SignupStatusCard: React.FC<SignupStatusCardProps> = ({
  state,
  onDismiss,
  className,
}) => {
  const config = STATUS_CONFIG[state];
  const Icon = config.icon;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={cn(
        'relative cursor-default w-full max-w-[330px] rounded-[14px] bg-surface-primary border border-line-subtle/80 shadow-[0_20px_45px_-12px_rgba(29,64,119,0.22)] px-6 py-8 text-center',
        className
      )}
    >
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer"
          className="absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-full text-ink-muted hover:bg-surface-secondary/80 hover:text-ink-primary origami-transition cursor-pointer"
        >
          <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}

      <Icon
        className={cn('mx-auto h-9 w-9', config.iconClass)}
        aria-hidden="true"
      />

      <h1 className="mt-4 text-lg font-bold text-ink-primary leading-snug">
        {config.title}
      </h1>

      <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
        {config.sentence}
      </p>
    </div>
  );
};

export interface SignupStatusOverlayProps {
  state: SignupStatusState;
  onDismiss?: () => void;
  className?: string;
}

export const SignupStatusOverlay: React.FC<SignupStatusOverlayProps> = ({
  state,
  onDismiss,
  className,
}) => {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismiss?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onDismiss]);

  return (
    <main
      onClick={onDismiss}
      className={cn(
        'fixed inset-0 z-[100] h-dvh w-full overflow-hidden flex items-center justify-center bg-surface-canvas/35 backdrop-blur-md px-4',
        onDismiss ? 'cursor-pointer' : '',
        className
      )}
    >
      <SignupStatusCard state={state} onDismiss={onDismiss} />
    </main>
  );
};
