import { getTranslations } from 'next-intl/server';

export async function SiteFooter() {
  const t = await getTranslations();
  return (
    <footer className="border-t bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground">
        <p className="font-medium text-primary-deep">{t('brand.name')}</p>
        <p>{t('brand.tagline')}</p>
        <p>{t('footer.rights', { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  );
}
