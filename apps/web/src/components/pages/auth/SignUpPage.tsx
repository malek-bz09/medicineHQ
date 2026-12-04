'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate, useSearchParams } from '@/i18n/navigation';
import { AuthLayout } from '@/components/layout';
import { mapAccountStatusToSignupState } from '@/components/onboarding/SignupStatusScreen';
import { SignupStatusPage } from '@/components/pages/onboarding/SignupStatusPage';
import type { User } from '@/types';
import { SignUpForm } from './AuthForms';

export const SignUpPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'teacher' ? 'teacher' : 'student';
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const locale = useLocale();
  const isAr = locale === 'ar';

  if (pendingUser) {
    return (
      <SignupStatusPage
        state={mapAccountStatusToSignupState(pendingUser.status)}
        onDismiss={() => navigate('/', { replace: true })}
      />
    );
  }

  return (
    <AuthLayout
      title={isAr ? 'إنشاء حساب MedHQ' : 'Créer un compte MedHQ'}
      subtitle={
        isAr
          ? 'أكمل ملفك كطالب أو كأستاذ لتقديم طلب الانضمام إلى المنصة.'
          : 'Complétez votre dossier étudiant ou enseignant pour soumettre votre demande d’accès.'
      }
      maxWidth="lg"
      footer={
        <p className="text-center">
          {isAr ? 'لديك حساب بالفعل؟ ' : 'Vous avez déjà un compte ? '}
          <Link
            to="/login"
            className="font-semibold text-brand-azure hover:underline"
          >
            {isAr ? 'تسجيل الدخول' : 'Se connecter'}
          </Link>
        </p>
      }
    >
      <SignUpForm
        initialRole={initialRole}
        onRegistered={(user) => setPendingUser(user)}
      />
    </AuthLayout>
  );
};

export default SignUpPage;
