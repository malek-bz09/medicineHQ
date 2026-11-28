'use client';

import React from 'react';
import { useNavigate } from '@/i18n/navigation';
import { EnvelopeSimpleIcon, ShieldWarningIcon } from '@phosphor-icons/react';
import { DashboardLayout } from '@/components/layout';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

export const AccountSuspendedPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto">
        <Card variant="folded" padding="lg" className="shadow-[var(--shadow-soft)]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-[var(--space-5)]">
            <ShieldWarningIcon
              className="h-8 w-8 text-[var(--color-semantic-danger-text)]"
              aria-hidden="true"
            />
            <Badge variant="danger" icon={<ShieldWarningIcon className="h-3.5 w-3.5" />}>
              Compte suspendu
            </Badge>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary">
            Accès temporairement suspendu
          </h1>
          <p className="mt-[var(--space-3)] text-base text-ink-secondary leading-relaxed">
            L’accès aux cours, aux QCM et aux outils de publication est actuellement bloqué pour le
            compte <strong>{user?.email}</strong>.
          </p>

          <Alert variant="danger" title="Raison de la suspension" className="mt-[var(--space-6)]">
            {user?.statusReason ||
              'Une vérification administrative est en cours sur ce compte. Veuillez contacter notre équipe de modération pour régulariser votre accès.'}
          </Alert>

          <div className="mt-[var(--space-6)] pt-[var(--space-5)] border-t border-line-subtle flex flex-wrap items-center gap-[var(--space-3)]">
            <Button
              variant="primary"
              leftIcon={<EnvelopeSimpleIcon className="h-4 w-4" />}
              onClick={() => {
                window.location.href = 'mailto:support@medhq.edu?subject=Suspension%20compte%20MedHQ';
              }}
            >
              Contacter l’administration
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                navigate('/', { replace: true });
                void signOut();
              }}
            >
              Retour à l’accueil
            </Button>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AccountSuspendedPage;
