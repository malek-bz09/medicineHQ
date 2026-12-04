'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { AccountSettingsSection } from '@/components/account/AccountSettingsSection';
import { AccountStatusSection } from '@/components/account/AccountStatusSection';
import { StudentShell } from '@/components/layout';
import { useMe } from '@/components/layout/StatusBanner';
import { Alert, Button, Spinner } from '@/components/ui';

const STRINGS = {
  fr: {
    title: 'Mon compte',
    subtitle: 'Votre statut, votre profil et vos préférences.',
    loading: 'Chargement de votre compte…',
    error: 'Impossible de charger votre compte.',
    retry: 'Réessayer',
  },
  ar: {
    title: 'حسابي',
    subtitle: 'حالتك وملفك وتفضيلاتك.',
    loading: 'جارٍ تحميل حسابك…',
    error: 'تعذر تحميل حسابك.',
    retry: 'إعادة المحاولة',
  },
} as const;

/** `/account` (spec §9): status, review comment, re-upload, name and language. */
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
            <AccountSettingsSection key={me.data.id} me={me.data} />
          </>
        )}
      </div>
    </StudentShell>
  );
};

export default SettingsPage;
