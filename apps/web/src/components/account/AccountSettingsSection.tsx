'use client';

import type { Locale, Me, UpdateMeBody } from '@mhq/contracts';
import { UserCircleIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { Alert, Button, Card, Input, Select } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from '@/i18n/navigation';
import { queryKeys } from '@/lib/query-keys';
import { onboardingService } from '@/services/onboardingService';

const STRINGS = {
  fr: {
    title: 'Informations personnelles',
    name: 'Nom complet',
    email: 'Adresse e-mail',
    language: 'Langue de l’application et des e-mails',
    save: 'Enregistrer',
    saved: 'Modifications enregistrées.',
    error: 'Impossible d’enregistrer pour le moment. Réessayez.',
    nameRequired: 'Le nom est obligatoire.',
  },
  ar: {
    title: 'المعلومات الشخصية',
    name: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    language: 'لغة التطبيق والرسائل',
    save: 'حفظ',
    saved: 'تم حفظ التغييرات.',
    error: 'تعذر الحفظ حاليًا. أعد المحاولة.',
    nameRequired: 'الاسم مطلوب.',
  },
} as const;

const LANGUAGE_OPTIONS: { value: Locale; label: string }[] = [
  { value: 'fr', label: 'Français' },
  { value: 'ar', label: 'العربية' },
];

/** Name and language via `PATCH /me`; a new language reloads the app in it (spec §9 `/account`). */
export function AccountSettingsSection({ me }: { me: Me }) {
  const t = useLocale() === 'ar' ? STRINGS.ar : STRINGS.fr;
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  const router = useRouter();
  const [name, setName] = useState(me.name);
  const [language, setLanguage] = useState<Locale>(me.locale);
  const [nameError, setNameError] = useState<string | undefined>();
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError(t.nameRequired);
      return;
    }
    setNameError(undefined);

    const body: UpdateMeBody = {};
    if (trimmed !== me.name) body.name = trimmed;
    if (language !== me.locale) body.locale = language;
    if (body.name === undefined && body.locale === undefined) {
      setStatus('saved');
      return;
    }

    setStatus('saving');
    try {
      const updated = await onboardingService.updateMe(body);
      queryClient.setQueryData(queryKeys.me, updated);
      if (body.locale) {
        // Same page in the new locale: the locale layout re-renders with its lang and dir.
        router.replace('/account', { locale: body.locale });
        router.refresh();
        return;
      }
      await refreshUser();
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  return (
    <Card variant="default" padding="lg">
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-[var(--space-4)]">
        <div className="flex items-center gap-2.5">
          <UserCircleIcon className="h-5 w-5 text-brand-azure" aria-hidden="true" />
          <h2 className="text-lg font-bold text-ink-primary">{t.title}</h2>
        </div>
        {status === 'saved' && <Alert variant="success">{t.saved}</Alert>}
        {status === 'error' && <Alert variant="danger">{t.error}</Alert>}
        <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2">
          <Input
            label={t.name}
            value={name}
            maxLength={120}
            dir="auto"
            onChange={(event) => {
              setName(event.target.value);
              setStatus('idle');
            }}
            error={nameError}
            disabled={status === 'saving'}
          />
          <Input label={t.email} value={me.email} dir="ltr" readOnly disabled />
        </div>
        <Select
          label={t.language}
          value={language}
          options={LANGUAGE_OPTIONS}
          onChange={(event) => {
            setLanguage(event.target.value === 'ar' ? 'ar' : 'fr');
            setStatus('idle');
          }}
          disabled={status === 'saving'}
        />
        <div className="flex justify-end">
          <Button type="submit" variant="primary" isLoading={status === 'saving'}>
            {t.save}
          </Button>
        </div>
      </form>
    </Card>
  );
}
