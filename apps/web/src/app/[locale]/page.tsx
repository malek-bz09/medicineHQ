import { getTranslations, setRequestLocale } from 'next-intl/server';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-4 px-6 py-16">
      <p className="text-sm font-medium text-primary">Medicine HQ Algeria</p>
      <h1 className="font-heading text-4xl font-semibold tracking-tight text-primary-deep sm:text-5xl">
        {t('title')}
      </h1>
      <p className="max-w-2xl text-lg text-muted-foreground">{t('subtitle')}</p>
    </main>
  );
}
