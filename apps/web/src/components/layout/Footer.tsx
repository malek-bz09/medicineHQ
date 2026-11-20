'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { MedHQLogo } from '@/components/ui';
import { PageContainer } from './PageContainer';

export const Footer: React.FC = () => {
  const locale = useLocale();
  const isAr = locale === 'ar';

  return (
    <footer className="bg-surface-primary border-t border-line-subtle pt-[var(--space-12)] pb-24 md:pb-[var(--space-12)]">
      <PageContainer>
        <div className="grid grid-cols-1 gap-[var(--space-8)] md:grid-cols-4">
          <div className="md:col-span-2 flex flex-col items-start gap-[var(--space-3)]">
            <Link to="/" aria-label="MedHQ Accueil">
              <MedHQLogo size="sm" showTagline />
            </Link>
            <p className="max-w-sm text-sm text-ink-muted leading-relaxed">
              {isAr
                ? 'منصة جامعية مخصصة للتعلم الطبي التطبيقي، والتدريب على أسئلة الاختيار من متعدد، ومشاركة الفرص الأكاديمية بين الطلاب والأساتذة.'
                : 'Plateforme universitaire dédiée à l’apprentissage médical pratique, à l’entraînement par QCM et au partage d’opportunités académiques entre étudiants et enseignants.'}
            </p>
          </div>

          <div className="flex flex-col gap-[var(--space-2)]">
            <p className="text-sm font-bold font-[var(--font-display)] text-ink-primary mb-1">
              {isAr ? 'المنصة' : 'Plateforme'}
            </p>
            <a
              href="/#categories"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {isAr ? 'التخصصات الطبية' : 'Spécialités médicales'}
            </a>
            <a
              href="/#services"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {isAr ? 'التعليم والمسار المهني' : 'Éducation & Carrière'}
            </a>
            <a
              href="/#opportunites"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {isAr ? 'الفرص الأكاديمية' : 'Opportunités académiques'}
            </a>
            <a
              href="/#enseignants"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {isAr ? 'فضاء الأساتذة' : 'Espace Enseignants'}
            </a>
          </div>

          <div className="flex flex-col gap-[var(--space-2)]">
            <p className="text-sm font-bold font-[var(--font-display)] text-ink-primary mb-1">
              {isAr ? 'الدخول والحساب' : 'Accès & Compte'}
            </p>
            <Link
              to="/login"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {isAr ? 'تسجيل الدخول' : 'Se connecter'}
            </Link>
            <Link
              to="/register"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {isAr ? 'إنشاء حساب' : 'Créer un compte'}
            </Link>
            <Link
              to="/forgot-password"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {isAr ? 'نسيت كلمة المرور' : 'Mot de passe oublié'}
            </Link>
            <a
              href="mailto:contact@medhq.edu"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              contact@medhq.edu
            </a>
          </div>
        </div>

        <div className="mt-[var(--space-10)] pt-[var(--space-6)] border-t border-line-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-[var(--space-3)] text-xs text-ink-muted">
          <p>© {new Date().getFullYear()} MedHQ. {isAr ? 'جميع الحقوق محفوظة.' : 'Tous droits réservés.'}</p>
          <div className="flex items-center gap-[var(--space-4)]">
            <span>{isAr ? 'اعتماد أكاديمي موثوق' : 'Validation académique vérifiée'}</span>
            <span aria-hidden="true">·</span>
            <span>{isAr ? 'الخصوصية وحماية البيانات' : 'Confidentialité & RGPD'}</span>
          </div>
        </div>
      </PageContainer>
    </footer>
  );
};
