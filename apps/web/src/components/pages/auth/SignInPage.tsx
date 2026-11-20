'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { AuthLayout } from '@/components/layout';
import { SignInForm } from './AuthForms';

export const SignInPage: React.FC = () => {
  const locale = useLocale();
  const isAr = locale === 'ar';

  return (
    <AuthLayout
      title={isAr ? 'تسجيل الدخول إلى MedHQ' : 'Connexion à MedHQ'}
      subtitle={
        isAr
          ? 'الولوج إلى مقرراتك الجامعية، أسئلة التدريب أو فضاء التدريس الخاص بك.'
          : 'Accédez à votre parcours universitaire, vos QCM ou votre espace d’enseignement.'
      }
      maxWidth="sm"
      footer={
        <p className="text-center">
          {isAr ? 'جديد في MedHQ؟ ' : 'Nouveau sur MedHQ ? '}
          <Link to="/register" className="font-semibold text-brand-azure hover:underline">
            {isAr ? 'إنشاء حساب' : 'Créer un compte'}
          </Link>
        </p>
      }
    >
      <SignInForm />
    </AuthLayout>
  );
};

export default SignInPage;
