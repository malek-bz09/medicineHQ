'use client';

import { useEffect } from 'react';
import { LandingPage } from '@/components/pages/landing/LandingPage';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from '@/i18n/navigation';
import { getDestinationForAccountStatus } from '@/services/authService';

export default function Page() {
  const { user, isInitializing } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isInitializing || !user) return;

    navigate(
      user.role === 'admin' || user.role === 'super_admin'
        ? '/admin'
        : getDestinationForAccountStatus(user.status),
      { replace: true },
    );
  }, [isInitializing, navigate, user]);

  if (isInitializing || user) return null;

  return <LandingPage />;
}
