'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowRight, LogIn, UserPlus } from 'lucide-react';
import {
  SignupStatusOverlay,
  mapAccountStatusToSignupState,
} from '@/components/onboarding/SignupStatusScreen';
import { Card, Modal } from '@/components/ui';
import {
  ForgotPasswordForm,
  SignInForm,
  SignUpForm,
} from '@/components/pages/auth/AuthForms';
import type { User } from '@/types';

export type AuthModalMode = 'choose' | 'signin' | 'signup' | 'forgot';

interface AuthModalContextValue {
  openAuthModal: (mode: AuthModalMode, initialRole?: 'student' | 'teacher') => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue | undefined>(undefined);

export const AuthModalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<AuthModalMode>('signin');
  const [initialRole, setInitialRole] = useState<'student' | 'teacher'>('student');
  const [pendingUser, setPendingUser] = useState<User | null>(null);

  const openAuthModal = useCallback(
    (nextMode: AuthModalMode, role: 'student' | 'teacher' = 'student') => {
      setMode(nextMode);
      setInitialRole(role);
      setPendingUser(null);
      setIsOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setIsOpen(false);
    setPendingUser(null);
  }, []);

  const locale = useLocale();
  const isAr = locale === 'ar';

  const title =
    mode === 'choose'
      ? (isAr ? 'الدخول إلى MedHQ' : 'Accéder à MedHQ')
      : mode === 'signup'
        ? (isAr ? 'إنشاء حساب MedHQ' : 'Créer un compte MedHQ')
        : mode === 'forgot'
          ? (isAr ? 'استعادة كلمة المرور' : 'Mot de passe oublié')
          : (isAr ? 'تسجيل الدخول إلى MedHQ' : 'Connexion à MedHQ');

  const description =
    mode === 'choose'
      ? (isAr
          ? 'سجل دخولك إلى فضاءك أو قدم طلباً لإنشاء حساب جديد.'
          : 'Connectez-vous à votre espace existant ou soumettez une nouvelle inscription.')
      : mode === 'signup'
        ? (isAr
            ? 'أكمل ملفك الأكاديمي كطالب أو كأستاذ لإرسال طلب الانضمام.'
            : 'Complétez votre dossier étudiant ou enseignant pour soumettre votre demande d’accès.')
        : mode === 'forgot'
          ? (isAr
              ? 'أدخل بريدك الإلكتروني لاستلام رابط آمن لتعيين كلمة مرور جديدة.'
              : 'Saisissez votre adresse e-mail pour recevoir un lien sécurisé de réinitialisation.')
          : (isAr
              ? 'الولوج إلى مقرراتك الجامعية، أسئلة التدريب أو فضاء التدريس الخاص بك.'
              : 'Accédez à votre parcours universitaire, vos QCM ou votre espace d’enseignement.');

  const modalSize =
    mode === 'signup'
      ? 'xl'
      : mode === 'choose'
        ? 'md'
        : 'sm';

  return (
    <AuthModalContext.Provider value={{ openAuthModal, closeAuthModal }}>
      {children}

      {isOpen && pendingUser ? (
        <SignupStatusOverlay
          state={mapAccountStatusToSignupState(pendingUser.status)}
          onDismiss={closeAuthModal}
        />
      ) : (
        <Modal
          isOpen={isOpen}
          onClose={closeAuthModal}
          title={title}
          description={description}
          size={modalSize}
        >
          <>
            {mode === 'choose' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)]">
                <Card
                  variant="interactive"
                  padding="md"
                  role="button"
                  tabIndex={0}
                  onClick={() => setMode('signin')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setMode('signin');
                    }
                  }}
                  className={`flex flex-col justify-between gap-[var(--space-4)] cursor-pointer ${isAr ? 'text-right' : 'text-left'}`}
                >
                  <div>
                    <LogIn
                      className="h-6 w-6 text-brand-azure mb-[var(--space-3)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold text-ink-primary">
                      {isAr ? 'تسجيل الدخول' : 'Se connecter'}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-ink-muted leading-relaxed">
                      {isAr
                        ? 'الولوج إلى حسابك الأكاديمي كطالب أو كأستاذ معتمد.'
                        : 'Accédez à votre compte étudiant ou enseignant déjà validé.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-[var(--space-3)] border-t border-line-subtle text-xs font-semibold text-brand-azure">
                    <span>{isAr ? 'متابعة الدخول' : 'Ouvrir la connexion'}</span>
                    <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </div>
                </Card>

                <Card
                  variant="interactive"
                  padding="md"
                  role="button"
                  tabIndex={0}
                  onClick={() => setMode('signup')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setMode('signup');
                    }
                  }}
                  className={`flex flex-col justify-between gap-[var(--space-4)] cursor-pointer ${isAr ? 'text-right' : 'text-left'}`}
                >
                  <div>
                    <UserPlus
                      className="h-6 w-6 text-brand-navy mb-[var(--space-3)]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold text-ink-primary">
                      {isAr ? 'إنشاء حساب' : 'S’inscrire'}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-ink-muted leading-relaxed">
                      {isAr
                        ? 'أنشئ ملفك الجامعي بالوثائق الرسمية أو المعرف المهني.'
                        : 'Créez votre profil universitaire avec justificatif ou numéro professionnel.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-[var(--space-3)] border-t border-line-subtle text-xs font-semibold text-brand-navy">
                    <span>{isAr ? 'تقديم طلب جديد' : 'Créer un compte'}</span>
                    <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </div>
                </Card>
              </div>
            )}

            {mode === 'signin' && (
              <SignInForm
                onSuccess={closeAuthModal}
                onForgotPassword={() => setMode('forgot')}
                onSwitchToSignUp={() => setMode('signup')}
              />
            )}

            {mode === 'signup' && (
              <SignUpForm
                key={initialRole}
                initialRole={initialRole}
                onRegistered={(user) => setPendingUser(user)}
                onClose={closeAuthModal}
                onSwitchToSignIn={() => setMode('signin')}
              />
            )}

            {mode === 'forgot' && (
              <ForgotPasswordForm
                onSuccessLinkNavigate={closeAuthModal}
                onSwitchToSignIn={() => setMode('signin')}
              />
            )}
          </>
        </Modal>
      )}
    </AuthModalContext.Provider>
  );
};

export function useAuthModal(): AuthModalContextValue {
  const ctx = useContext(AuthModalContext);
  if (!ctx) {
    throw new Error('useAuthModal must be used inside an AuthModalProvider.');
  }
  return ctx;
}
