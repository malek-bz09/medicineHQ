'use client';

import { getTranslations } from 'next-intl/server';

/** Route placeholder so the whole app tree builds before features land. */
export async function ScaffoldPage() {
  const t = await getTranslations('common');

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-3 px-6 py-16">
      <h1 className="font-heading text-3xl font-semibold text-primary-deep">
        {t('placeholderTitle')}
      </h1>
      <p className="text-muted-foreground">{t('placeholderBody')}</p>
    </main>
  );
}
