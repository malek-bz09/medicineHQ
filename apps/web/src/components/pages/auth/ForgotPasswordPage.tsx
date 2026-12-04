'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { AuthLayout } from '@/components/layout';
import { ForgotPasswordForm } from './AuthForms';

const STRINGS = {
  fr: {
    remember: 'Vous vous souvenez de votre mot de passe ?',
    backToLogin: 'Retour à la connexion',
  },
  ar: {
    remember: 'هل تذكرت كلمة المرور؟',
    backToLogin: 'العودة إلى تسجيل الدخول',
  },
} as const;

export const ForgotPasswordPage: React.FC = () => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Saisissez votre adresse e-mail pour recevoir un lien sécurisé de réinitialisation."
      maxWidth="sm"
      footer={
        <p className="text-center">
          {s.remember}{' '}
          <Link to="/login" className="font-semibold text-brand-azure hover:underline">
            {s.backToLogin}
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
