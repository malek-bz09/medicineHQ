'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { useNavigate } from '@/i18n/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowsClockwiseIcon, EnvelopeOpenIcon } from '@phosphor-icons/react';
import { AuthLayout } from '@/components/layout';
import { Alert, Button, Input } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { ApiError, USE_MOCKS } from '@/services/apiClient';
import { authService } from '@/services/authService';

const verifySchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Veuillez saisir le code numérique à 6 chiffres reçu par e-mail.'),
});

type VerifyFormValues = z.infer<typeof verifySchema>;

const STRINGS = {
  fr: {
    wrongAddress: 'Mauvaise adresse ?',
    switchAccount: 'Changer de compte',
    demoBefore: 'Saisissez n’importe quel code à 6 chiffres (ex.',
    demoMiddle: ') pour continuer vers l’onboarding. Le code',
    demoAfter: 'simule une erreur serveur.',
    submit: 'Confirmer mon e-mail',
    resend: 'Renvoyer le code',
  },
  ar: {
    wrongAddress: 'عنوان خاطئ؟',
    switchAccount: 'تغيير الحساب',
    demoBefore: 'أدخل أي رمز مكوّن من 6 أرقام (مثلًا',
    demoMiddle: ') للمتابعة نحو الإعداد الأولي. الرمز',
    demoAfter: 'يحاكي خطأ في الخادم.',
    submit: 'تأكيد بريدي الإلكتروني',
    resend: 'إعادة إرسال الرمز',
  },
} as const;

const DEMO_VALID_CODE = '123456';
const DEMO_ERROR_CODE = '000000';

export const VerifyEmailPage: React.FC = () => {
  const s = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const navigate = useNavigate();
  const { user, setSession, signOut } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const email = user?.email || 'votre-email@medhq.edu';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VerifyFormValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { code: '' },
  });

  const onSubmit = async (values: VerifyFormValues) => {
    setServerError(null);
    setResendMessage(null);
    try {
      const res = await authService.verifyEmail({ email, code: values.code });
      setSession(res.user, res.token);
      navigate('/onboarding', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, msg]) => {
            setError(field as keyof VerifyFormValues, { type: 'server', message: msg });
          });
        }
        setServerError(err.message);
      } else {
        setServerError('Impossible de vérifier ce code pour le moment.');
      }
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    setServerError(null);
    try {
      const res = await authService.resendVerification(email);
      setResendMessage(res.message);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Erreur lors du renvoi du code.'
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthLayout
      title="Vérifiez votre adresse e-mail"
      subtitle={`Un code de confirmation à 6 chiffres a été envoyé à ${email}.`}
      maxWidth="sm"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{s.wrongAddress}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void signOut().then(() => navigate('/register'));
            }}
          >
            {s.switchAccount}
          </Button>
        </div>
      }
    >
      <form
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="flex flex-col gap-[var(--space-5)]"
        noValidate
      >
        {USE_MOCKS && (
          <Alert variant="info" title="Mode démonstration">
            {s.demoBefore} <strong>{DEMO_VALID_CODE}</strong>
            {s.demoMiddle} <strong>{DEMO_ERROR_CODE}</strong> {s.demoAfter}
          </Alert>
        )}

        {serverError && (
          <Alert variant="danger" title="Vérification échouée">
            {serverError}
          </Alert>
        )}

        {resendMessage && <Alert variant="success">{resendMessage}</Alert>}

        <Input
          label="Code de vérification (6 chiffres)"
          inputMode="numeric"
          maxLength={6}
          placeholder="123456"
          required
          leftIcon={<EnvelopeOpenIcon className="h-4 w-4" />}
          error={errors.code?.message}
          {...register('code')}
        />

        <div className="flex flex-col gap-[var(--space-3)]">
          <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
            {s.submit}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="md"
            fullWidth
            isLoading={isResending}
            leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
            onClick={() => void handleResend()}
          >
            {s.resend}
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
};

export default VerifyEmailPage;
