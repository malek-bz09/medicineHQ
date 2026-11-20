'use client';

import React from 'react';
import { Link } from '@/i18n/navigation';
import { AuthLayout } from '@/components/layout';
import { ForgotPasswordForm } from './AuthForms';

export const ForgotPasswordPage: React.FC = () => {
  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Saisissez votre adresse e-mail pour recevoir un lien sécurisé de réinitialisation."
      maxWidth="sm"
      footer={
        <p className="text-center">
          Vous vous souvenez de votre mot de passe ?{' '}
          <Link to="/login" className="font-semibold text-brand-azure hover:underline">
            Retour à la connexion
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
