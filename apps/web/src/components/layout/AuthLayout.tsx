'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import { Card, MedHQLogo } from '@/components/ui';
import { LanguageSwitch } from './LanguageSwitch';
import { PageContainer } from './PageContainer';

export interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  maxWidth?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const widthMap = {
  sm: 'max-w-[460px]',
  md: 'max-w-[540px]',
  lg: 'max-w-[760px]',
};

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  subtitle,
  maxWidth = 'sm',
  children,
  footer,
}) => {
  const locale = useLocale();
  const isAr = locale === 'ar';

  return (
    <div className="relative min-h-screen flex flex-col bg-surface-canvas overflow-x-hidden">

      <header className="relative z-10 py-[var(--space-5)]">
        <PageContainer>
          <div className="flex items-center justify-between gap-4">
            <Link to="/" aria-label="MedHQ Accueil">
              <MedHQLogo size="sm" />
            </Link>
            <div className="flex items-center gap-3 sm:gap-4">
              <LanguageSwitch />
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand-azure origami-transition whitespace-nowrap shrink-0"
              >
                <ArrowLeftIcon className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} aria-hidden="true" />
                <span>{isAr ? 'العودة للرئيسية' : 'Retour à l’accueil'}</span>
              </Link>
            </div>
          </div>
        </PageContainer>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-[var(--space-4)] py-[var(--space-8)]">
        <div className={`w-full ${widthMap[maxWidth]}`}>
          <Card variant="folded" padding="lg" className="shadow-[var(--shadow-soft)]">
            <div className="mb-[var(--space-6)]">
              <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-[var(--space-2)] text-sm text-ink-muted leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            {children}

            {footer && (
              <div className="mt-[var(--space-6)] pt-[var(--space-5)] border-t border-line-subtle text-sm text-ink-muted">
                {footer}
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
};
