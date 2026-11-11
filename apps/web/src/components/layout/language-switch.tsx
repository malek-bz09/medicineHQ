'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';

/** Switches between /fr/... and /ar/... on the same page, keeping the query string. */
export function LanguageSwitch() {
  const t = useTranslations('language');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className="sr-only">{t('label')}</span>
      <select
        className="rounded-md border bg-surface px-2 py-1 text-sm text-foreground"
        value={locale}
        disabled={isPending}
        onChange={(event) => {
          const next = event.target.value as AppLocale;
          const query = Object.fromEntries(searchParams.entries());
          // pathname is locale-free and already resolved (e.g. /courses/abc).
          startTransition(() => router.replace({ pathname, query }, { locale: next }));
        }}
      >
        {routing.locales.map((value) => (
          <option key={value} value={value}>
            {t(value)}
          </option>
        ))}
      </select>
    </label>
  );
}
