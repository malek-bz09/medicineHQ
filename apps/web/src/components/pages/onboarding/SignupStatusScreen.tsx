'use client';

import React from 'react';
import { useSearchParams } from '@/i18n/navigation';
import {
  CheckIcon,
  ClockIcon,
  XIcon,
  type IconWeight,
} from '@phosphor-icons/react';
import type { AccountStatus } from '@/types';

export type SignupStatusVariant = 'pending' | 'success' | 'failed';

export function mapAccountStatusToSignupStatus(status?: AccountStatus): SignupStatusVariant {
  if (status === 'approved') return 'success';
  if (status === 'refused' || status === 'suspended') return 'failed';
  return 'pending';
}

const STATUS_CONFIG: Record<
  SignupStatusVariant,
  {
    icon: React.ComponentType<{ className?: string; weight?: IconWeight; 'aria-hidden'?: boolean }>;
    circleClass: string;
    title: string;
    message: string;
  }
> = {
  pending: {
    icon: ClockIcon,
    circleClass: 'bg-amber-100 text-amber-600',
    title: 'Inscription en attente',
    message: 'Votre demande est en cours de validation par notre équipe.',
  },
  success: {
    icon: CheckIcon,
    circleClass: 'bg-emerald-100 text-emerald-600',
    title: 'Inscription validée',
    message: 'Votre compte a été approuvé avec succès.',
  },
  failed: {
    icon: XIcon,
    circleClass: 'bg-red-100 text-red-600',
    title: 'Inscription refusée',
    message: 'Votre demande d’inscription n’a pas été acceptée.',
  },
};

export interface SignupStatusCardProps {
  status: SignupStatusVariant;
}

export const SignupStatusCard: React.FC<SignupStatusCardProps> = ({ status }) => {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <div className="w-full max-w-[330px] rounded-2xl bg-surface-primary border border-line-subtle/60 shadow-[0_20px_40px_-12px_rgba(29,64,119,0.12)] px-7 py-8 text-center">
      <div
        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${config.circleClass}`}
      >
        <Icon className="h-6 w-6" aria-hidden />
      </div>

      <h1 className="mt-4 text-lg font-bold text-ink-primary leading-snug">
        {config.title}
      </h1>

      <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
        {config.message}
      </p>
    </div>
  );
};

export interface SignupStatusScreenProps {
  status?: SignupStatusVariant;
  className?: string;
}

export const SignupStatusScreen: React.FC<SignupStatusScreenProps> = ({
  status,
  className = '',
}) => {
  const [searchParams] = useSearchParams();
  const queryStatus = searchParams.get('status');
  const resolvedStatus: SignupStatusVariant =
    status ??
    (queryStatus === 'success' || queryStatus === 'failed' || queryStatus === 'pending'
      ? queryStatus
      : 'pending');

  return (
    <div
      className={[
        'h-dvh w-full overflow-hidden flex items-center justify-center bg-surface-canvas px-4',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <SignupStatusCard status={resolvedStatus} />
    </div>
  );
};

export default SignupStatusScreen;
