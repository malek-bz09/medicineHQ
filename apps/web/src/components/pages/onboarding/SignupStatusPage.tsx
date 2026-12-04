'use client';

import React, { Suspense, lazy } from 'react';
import { useNavigate } from '@/i18n/navigation';
import {
  SignupStatusOverlay,
  type SignupStatusState,
} from '@/components/onboarding/SignupStatusScreen';

const LazyLandingPage = lazy(() =>
  import('@/components/pages/landing/LandingPage').then((m) => ({ default: m.LandingPage }))
);

export interface SignupStatusPageProps {
  state: SignupStatusState;
  onDismiss?: () => void;
}

export const SignupStatusPage: React.FC<SignupStatusPageProps> = ({ state, onDismiss }) => {
  const navigate = useNavigate();
  const handleDismiss = onDismiss ?? (() => navigate('/', { replace: true }));

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 overflow-hidden scale-[1.02] blur-[6px]"
      >
        <Suspense fallback={<div className="h-full w-full bg-surface-canvas" />}>
          <LazyLandingPage />
        </Suspense>
      </div>

      <SignupStatusOverlay state={state} onDismiss={handleDismiss} />
    </div>
  );
};

export default SignupStatusPage;
