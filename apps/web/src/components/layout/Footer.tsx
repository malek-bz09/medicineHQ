'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { MedHQLogo } from '@/components/ui';
import { PageContainer } from './PageContainer';

const CONTACT_EMAIL = 'contact@medhq.edu';

const STRINGS = {
  fr: {
    tagline:
      'Plateforme universitaire dédiée à l’apprentissage médical pratique, à l’entraînement par QCM et au partage d’opportunités académiques entre étudiants et enseignants.',
    platform: 'Plateforme',
    specialties: 'Spécialités médicales',
    services: 'Éducation & Carrière',
    opportunities: 'Opportunités académiques',
    teachers: 'Espace Enseignants',
    access: 'Accès & Compte',
    login: 'Se connecter',
    register: 'Créer un compte',
    forgot: 'Mot de passe oublié',
    rights: 'Tous droits réservés.',
    validation: 'Validation académique vérifiée',
    privacy: 'Confidentialité & RGPD',
  },
  ar: {
    tagline:
      'منصة جامعية مخصصة للتعلم الطبي التطبيقي، والتدريب على أسئلة الاختيار من متعدد، ومشاركة الفرص الأكاديمية بين الطلاب والأساتذة.',
    platform: 'المنصة',
    specialties: 'التخصصات الطبية',
    services: 'التعليم والمسار المهني',
    opportunities: 'الفرص الأكاديمية',
    teachers: 'فضاء الأساتذة',
    access: 'الدخول والحساب',
    login: 'تسجيل الدخول',
    register: 'إنشاء حساب',
    forgot: 'نسيت كلمة المرور',
    rights: 'جميع الحقوق محفوظة.',
    validation: 'اعتماد أكاديمي موثوق',
    privacy: 'الخصوصية وحماية البيانات',
  },
} as const;

export const Footer: React.FC = () => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const copyright = `${new Date().getFullYear()} MedHQ. ${s.rights}`;

  return (
    <footer className="bg-surface-primary border-t border-line-subtle pt-[var(--space-12)] pb-24 md:pb-[var(--space-12)]">
      <PageContainer>
        <div className="grid grid-cols-1 gap-[var(--space-8)] md:grid-cols-4">
          <div className="md:col-span-2 flex flex-col items-start gap-[var(--space-3)]">
            <Link to="/" aria-label="MedHQ Accueil">
              <MedHQLogo size="sm" showTagline />
            </Link>
            <p className="max-w-sm text-sm text-ink-muted leading-relaxed">
              {s.tagline}
            </p>
          </div>

          <div className="flex flex-col gap-[var(--space-2)]">
            <p className="text-sm font-bold font-[var(--font-display)] text-ink-primary mb-1">
              {s.platform}
            </p>
            <Link
              to="/#categories"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {s.specialties}
            </Link>
            <Link
              to="/#services"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {s.services}
            </Link>
            <Link
              to="/#opportunites"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {s.opportunities}
            </Link>
            <Link
              to="/#enseignants"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {s.teachers}
            </Link>
          </div>

          <div className="flex flex-col gap-[var(--space-2)]">
            <p className="text-sm font-bold font-[var(--font-display)] text-ink-primary mb-1">
              {s.access}
            </p>
            <Link
              to="/login"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {s.login}
            </Link>
            <Link
              to="/register"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {s.register}
            </Link>
            <Link
              to="/forgot-password"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {s.forgot}
            </Link>
            <a
              href="mailto:contact@medhq.edu"
              className="text-sm text-ink-muted hover:text-brand-azure origami-transition"
            >
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>

        <div className="mt-[var(--space-10)] pt-[var(--space-6)] border-t border-line-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-[var(--space-3)] text-xs text-ink-muted">
          <p>© {copyright}</p>
          <div className="flex items-center gap-[var(--space-4)]">
            <span>{s.validation}</span>
            <span aria-hidden="true">·</span>
            <span>{s.privacy}</span>
          </div>
        </div>
      </PageContainer>
    </footer>
  );
};
