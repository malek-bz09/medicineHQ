'use client';

import React from 'react';
import { Languages } from 'lucide-react';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';

export function LanguageSwitch({ className = '' }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const toggleLocale = () => {
    const nextLocale = locale === 'fr' ? 'ar' : 'fr';
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <button
      type="button"
      onClick={toggleLocale}
      className={`inline-flex items-center justify-center p-2 text-ink-secondary hover:text-brand-azure transition-colors cursor-pointer rounded-full hover:bg-surface-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure ${className}`}
      aria-label={locale === 'fr' ? 'Passer en arabe' : 'Passer en français'}
      title={locale === 'fr' ? 'العربية' : 'Français'}
    >
      <Languages className="h-5 w-5" strokeWidth={1.75} />
    </button>
  );
}
