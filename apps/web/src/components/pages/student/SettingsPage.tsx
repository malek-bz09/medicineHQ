'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { AccountSettingsSection } from '@/components/account/AccountSettingsSection';
import { AccountStatusSection } from '@/components/account/AccountStatusSection';
import {
  AuthoredCoursesSection,
  MyCoursesSection,
  MyOpportunitiesSection,
} from '@/components/account/ProfileSections';
import { StudentShell } from '@/components/layout';
import { useMe } from '@/components/layout/StatusBanner';
import { Alert, Button, Spinner } from '@/components/ui';

const STRINGS = {
  fr: {
    title: 'Mon compte',
    subtitle: 'Votre statut, vos cours, vos annonces et vos préférences.',
    loading: 'Chargement de votre compte…',
    error: 'Impossible de charger votre compte.',
    retry: 'Réessayer',
  },
  ar: {
    title: 'حسابي',
    subtitle: 'حالتك ودروسك وإعلاناتك وتفضيلاتك.',
    loading: 'جارٍ تحميل حسابك…',
    error: 'تعذر تحميل حسابك.',
    retry: 'إعادة المحاولة',
  },
} as const;

/**
 * `/account` (spec §9, D-31): status, review comment, re-upload; authored courses
 * (teachers), followed courses with progress, own posts; name and language.
 */
export const SettingsPage: React.FC = () => {
  const t = useLocale() === 'ar' ? STRINGS.ar : STRINGS.fr;
  const me = useMe();

  return (
    <StudentShell title={t.title} subtitle={t.subtitle}>
      <div className="flex max-w-3xl flex-col gap-[var(--space-6)]">
        {me.isPending ? (
          <div className="flex items-center gap-2 py-[var(--space-8)] text-sm text-ink-muted">
            <Spinner size="sm" label={t.loading} />
            <span>{t.loading}</span>
          </div>
        ) : me.isError ? (
          <Alert
            variant="danger"
            action={
              <Button variant="outline" size="sm" onClick={() => void me.refetch()}>
                {t.retry}
              </Button>
            }
          >
            {t.error}
          </Alert>
        ) : (
          <>
            <AccountStatusSection me={me.data} />
            {me.data.status !== 'incomplete' && (
              <>
                {me.data.role === 'teacher' && <AuthoredCoursesSection />}
                <MyCoursesSection isTeacher={me.data.role === 'teacher'} />
                {(me.data.role === 'student' || me.data.role === 'teacher') && (
                  <MyOpportunitiesSection />
                )}
              </>
            )}
            <AccountSettingsSection key={me.data.id} me={me.data} />
          </>
        )}
      </div>
    </StudentShell>
  );
};

export default SettingsPage;
