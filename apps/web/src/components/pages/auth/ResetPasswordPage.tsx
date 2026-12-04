'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate, useSearchParams } from '@/i18n/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { EyeIcon, EyeSlashIcon, LockIcon } from '@phosphor-icons/react';
import { AuthLayout } from '@/components/layout';
import { Alert, Button, Input } from '@/components/ui';
import { ApiError } from '@/services/apiClient';
import { authService } from '@/services/authService';

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
      .regex(/[A-Z]/, 'Incluez au moins une lettre majuscule.')
      .regex(/[0-9]/, 'Incluez au moins un chiffre.'),
    confirmPassword: z.string().min(1, 'Veuillez confirmer votre mot de passe.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les deux mots de passe ne correspondent pas.',
    path: ['confirmPassword'],
  });

type ResetFormValues = z.infer<typeof resetSchema>;

const STRINGS = {
  fr: {
    backToLogin: 'Retour à la connexion',
    noToken: 'Aucun jeton de réinitialisation détecté.',
    requestNewLink: 'Demander un nouveau lien',
    period: '.',
    signInNow: 'Se connecter maintenant',
    submit: 'Mettre à jour le mot de passe',
  },
  ar: {
    backToLogin: 'العودة إلى تسجيل الدخول',
    noToken: 'لم يتم العثور على رمز إعادة التعيين.',
    requestNewLink: 'طلب رابط جديد',
    period: '.',
    signInNow: 'تسجيل الدخول الآن',
    submit: 'تحديث كلمة المرور',
  },
} as const;

export const ResetPasswordPage: React.FC = () => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ResetFormValues) => {
    setServerError(null);
    if (!token) {
      setServerError('Jeton de réinitialisation manquant. Veuillez refaire une demande.');
      return;
    }

    try {
      const res = await authService.resetPassword({
        token,
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      setSuccessMessage(res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, msg]) => {
            setError(field as keyof ResetFormValues, { type: 'server', message: msg });
          });
        }
        setServerError(err.message);
      } else {
        setServerError('Impossible de mettre à jour votre mot de passe.');
      }
    }
  };

  return (
    <AuthLayout
      title="Nouveau mot de passe"
      subtitle="Choisissez un nouveau mot de passe sécurisé pour votre compte MedHQ."
      maxWidth="sm"
      footer={
        <p className="text-center">
          <Link to="/login" className="font-semibold text-brand-azure hover:underline">
            {s.backToLogin}
          </Link>
        </p>
      }
    >
      {!token && (
        <Alert variant="warning" title="Lien incomplet" className="mb-[var(--space-4)]">
          {s.noToken}{' '}
          <Link to="/forgot-password" className="underline font-semibold">
            {s.requestNewLink}
          </Link>
          {s.period}
        </Alert>
      )}

      {successMessage ? (
        <div className="flex flex-col gap-[var(--space-4)]">
          <Alert variant="success" title="Mot de passe modifié">
            {successMessage}
          </Alert>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => navigate('/login')}
          >
            {s.signInNow}
          </Button>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(onSubmit)(e)}
          className="flex flex-col gap-[var(--space-4)]"
          noValidate
        >
          {serverError && (
            <Alert variant="danger" title="Erreur">
              {serverError}
            </Alert>
          )}

          <Input
            label="Nouveau mot de passe"
            type={showPassword ? 'text' : 'password'}
            placeholder="8 caractères min., 1 majuscule, 1 chiffre"
            autoComplete="new-password"
            required
            leftIcon={<LockIcon className="h-4 w-4" />}
            error={errors.password?.message}
            rightSlot={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="!min-h-[32px] !px-2 text-ink-muted"
                aria-label={showPassword ? 'Masquer' : 'Afficher'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
              </Button>
            }
            {...register('password')}
          />

          <Input
            label="Confirmer le mot de passe"
            type={showPassword ? 'text' : 'password'}
            placeholder="Répétez le mot de passe"
            autoComplete="new-password"
            required
            leftIcon={<LockIcon className="h-4 w-4" />}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            disabled={!token}
          >
            {s.submit}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPasswordPage;
