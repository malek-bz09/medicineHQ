'use client';

import React, { useState } from 'react';
import { useLocale } from 'next-intl';
import { CheckCircleIcon, EnvelopeSimpleIcon, ShieldIcon } from '@phosphor-icons/react';
import { StudentShell } from '@/components/layout';
import { Alert, Button, Card } from '@/components/ui';
import { Checkbox } from '@/components/ui/shadcn/checkbox';
import { Separator } from '@/components/ui/shadcn/separator';
import { useAuth } from '@/hooks/useAuth';

const STRINGS = {
  fr: {
    saved: 'Vos préférences ont été enregistrées.',
    save: 'Enregistrer',
    accountSecurity: 'Sécurité du compte',
    connectedEmail: 'Adresse e-mail connectée',
    verificationStatus: 'Statut de vérification',
    platformRole: 'Rôle sur la plateforme',
    accreditationNumber: 'Numéro d’accréditation / RPPS',
  },
  ar: {
    saved: 'تم حفظ تفضيلاتك.',
    save: 'حفظ',
    accountSecurity: 'أمان الحساب',
    connectedEmail: 'البريد الإلكتروني المرتبط',
    verificationStatus: 'حالة التحقق',
    platformRole: 'الدور على المنصة',
    accreditationNumber: 'رقم الاعتماد / RPPS',
  },
} as const;

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const isTeacher = user?.role === 'teacher';

  const [notifyPrimary, setNotifyPrimary] = useState(true);
  const [notifySecondary, setNotifySecondary] = useState(true);
  const [notifyTertiary, setNotifyTertiary] = useState(isTeacher);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
  };

  return (
    <StudentShell
      title="Paramètres"
      subtitle={
        isTeacher
          ? 'Gérez vos préférences de notification créateur et la sécurité de votre compte enseignant.'
          : 'Gérez vos préférences de notification et la sécurité de votre compte étudiant.'
      }
    >
      <div className="max-w-3xl flex flex-col gap-[var(--space-6)]">
        <Card variant="default" padding="lg">
          <form onSubmit={handleSave} className="flex flex-col gap-[var(--space-5)]">
            <div className="flex items-center gap-2.5">
              <EnvelopeSimpleIcon className="h-5 w-5 text-brand-azure" />
              <h2 className="text-lg font-bold text-ink-primary">
                {isTeacher
                  ? 'Notifications enseignant & créateur'
                  : 'Notifications académiques'}
              </h2>
            </div>

            {saved && (
              <Alert variant="success">{t.saved}</Alert>
            )}

            <div className="flex flex-col gap-[var(--space-4)]">
              <label className="flex items-start gap-3 cursor-pointer">
                <Checkbox
                  checked={notifyPrimary}
                  onCheckedChange={(checked) => {
                    setNotifyPrimary(Boolean(checked));
                    setSaved(false);
                  }}
                  className="mt-0.5"
                />
                <div>
                  <p className="text-sm font-semibold text-ink-primary">
                    {isTeacher
                      ? 'Nouvelles questions d’étudiants'
                      : 'Réponses aux questions de cours'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {isTeacher
                      ? 'Recevoir un e-mail dès qu’un étudiant pose une question sur l’un de vos cours.'
                      : 'Recevoir un e-mail lorsqu’un enseignant répond à l’une de vos questions.'}
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <Checkbox
                  checked={notifySecondary}
                  onCheckedChange={(checked) => {
                    setNotifySecondary(Boolean(checked));
                    setSaved(false);
                  }}
                  className="mt-0.5"
                />
                <div>
                  <p className="text-sm font-semibold text-ink-primary">
                    {isTeacher
                      ? 'Inscriptions, sessions live et ventes'
                      : 'Validation d’accès aux cours'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {isTeacher
                      ? 'Être alerté lors des inscriptions à vos cours, ateliers pratiques, manuels ou webinaires.'
                      : 'Être prévenu dès qu’un administrateur active votre accès à un module demandé.'}
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <Checkbox
                  checked={notifyTertiary}
                  onCheckedChange={(checked) => {
                    setNotifyTertiary(Boolean(checked));
                    setSaved(false);
                  }}
                  className="mt-0.5"
                />
                <div>
                  <p className="text-sm font-semibold text-ink-primary">
                    {isTeacher
                      ? 'Suivi des virements et publications'
                      : 'Nouvelles opportunités dans ma spécialité'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {isTeacher
                      ? 'Confirmations de mise en ligne de vos contenus et avis de virement bancaire SEPA.'
                      : 'Alertes hebdomadaires pour les stages et ateliers ECOS publiés.'}
                  </p>
                </div>
              </label>
            </div>

            <div className="pt-[var(--space-2)] flex justify-end">
              <Button
                type="submit"
                variant="primary"
                size="md"
                leftIcon={saved ? <CheckCircleIcon className="h-4 w-4" /> : undefined}
              >
                {t.save}
              </Button>
            </div>
          </form>
        </Card>

        <Card variant="layered" padding="lg">
          <div className="flex items-center gap-2.5 mb-[var(--space-3)]">
            <ShieldIcon className="h-5 w-5 text-brand-navy" />
            <h2 className="text-lg font-bold text-ink-primary">{t.accountSecurity}</h2>
          </div>
          <Separator className="mb-[var(--space-4)]" />
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-[var(--space-4)] text-sm">
            <div>
              <dt className="text-xs text-ink-muted">{t.connectedEmail}</dt>
              <dd className="font-semibold text-ink-primary mt-0.5">{user?.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">{t.verificationStatus}</dt>
              <dd className="font-semibold text-brand-azure mt-0.5">
                {isTeacher ? 'Compte enseignant accrédité' : 'Compte étudiant validé'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">{t.platformRole}</dt>
              <dd className="font-semibold text-ink-primary mt-0.5">
                {isTeacher
                  ? `Enseignant & Créateur${user?.specialty ? ` · ${user.specialty}` : ''}`
                  : `Étudiant${user?.academicLevel ? ` · ${user.academicLevel}` : ''}`}
              </dd>
            </div>
            {isTeacher && user?.professionalSerialNumber && (
              <div>
                <dt className="text-xs text-ink-muted">{t.accreditationNumber}</dt>
                <dd className="font-semibold font-mono tabular-nums text-ink-primary mt-0.5">
                  {user.professionalSerialNumber}
                </dd>
              </div>
            )}
          </dl>
        </Card>
      </div>
    </StudentShell>
  );
};

export default SettingsPage;
