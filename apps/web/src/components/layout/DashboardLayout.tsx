'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate } from '@/i18n/navigation';
import { SignOutIcon } from '@phosphor-icons/react';
import { Avatar, Button, MedHQLogo } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { LanguageSwitch } from './LanguageSwitch';
import { PageContainer } from './PageContainer';

export interface DashboardLayoutProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<string, string> = {
  student: 'Étudiant en médecine',
  teacher: 'Enseignant / Praticien',
  admin: 'Administrateur',
  super_admin: 'Super Administrateur',
};

const STRINGS = {
  fr: { signOut: 'Déconnexion' },
  ar: { signOut: 'تسجيل الخروج' },
} as const;

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  subtitle,
  children,
}) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];

  const handleSignOut = async () => {
    navigate('/', { replace: true });
    await signOut();
  };

  const fullName = user ? `${user.firstName} ${user.lastName}` : 'Membre MedHQ';

  return (
    <div className="relative min-h-screen flex flex-col student-content-panel overflow-x-hidden">

      <header className="relative z-20 bg-white/70 backdrop-blur-md border-b border-white/60">
        <PageContainer>
          <div className="flex h-[68px] items-center justify-between gap-6">
            <Link to="/" aria-label="MedHQ Accueil">
              <MedHQLogo size="sm" />
            </Link>

            <div className="flex items-center gap-[var(--space-4)] min-w-0">
              <LanguageSwitch />
              {user && (
                <div className="hidden sm:flex items-center gap-[var(--space-3)] min-w-0">
                  <Avatar name={fullName} src={user.avatarUrl} size="sm" />
                  <div className="min-w-0 text-left">
                    <p className="text-sm font-semibold text-ink-primary truncate max-w-[180px]">
                      {fullName}
                    </p>
                    <p className="text-xs text-ink-muted truncate max-w-[180px]">
                      {ROLE_LABELS[user.role] || user.role}
                    </p>
                  </div>
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                leftIcon={<SignOutIcon className="h-4 w-4" />}
                onClick={() => void handleSignOut()}
              >
                {s.signOut}
              </Button>
            </div>
          </div>
        </PageContainer>
      </header>

      <main className="relative z-10 flex-1 py-[var(--space-10)]">
        <PageContainer>
          {(title || subtitle) && (
            <div className="mb-[var(--space-8)] max-w-2xl">
              {title && (
                <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-[var(--space-2)] text-base text-ink-secondary">
                  {subtitle}
                </p>
              )}
            </div>
          )}
          {children}
        </PageContainer>
      </main>
    </div>
  );
};
