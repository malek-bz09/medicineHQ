'use client';

import React from 'react';
import { useNavigate } from '@/i18n/navigation';
import {
  BookOpenIcon,
  CheckCircleIcon,
  GraduationCapIcon,
  StethoscopeIcon,
} from '@phosphor-icons/react';
import { DashboardLayout } from '@/components/layout';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

export const ApprovedSpacePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const isTeacher = user?.role === 'teacher';

  return (
    <DashboardLayout
      title={`Bienvenue, ${user?.firstName || 'Membre'} ${user?.lastName || ''}`}
      subtitle="Votre compte académique est vérifié et actif sur MedHQ."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-[var(--space-6)]">
        <Card variant="deep" padding="lg" className="lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-[var(--space-4)]">
              <Badge
                variant="info"
                icon={<CheckCircleIcon className="h-3.5 w-3.5" />}
                className="!bg-surface-primary !text-brand-navy"
              >
                Compte approuvé
              </Badge>
              <span className="text-xs text-ink-inverse-muted">
                {isTeacher ? 'Espace Enseignant' : 'Espace Étudiant'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold text-ink-inverse">
              Accès vérifié à la plateforme MedHQ
            </h2>
            <p className="mt-[var(--space-3)] text-base text-ink-inverse-muted leading-relaxed max-w-xl">
              Les gardes d’accès et votre authentification sont opérationnelles. Le catalogue des
              cours, les modules QCM et les outils pédagogiques de la Phase 2 se déploieront
              directement dans cet espace sécurisé.
            </p>
          </div>

          <div className="mt-[var(--space-8)] flex flex-wrap items-center gap-[var(--space-3)]">
            <Button variant="inverse" onClick={() => navigate('/')}>
              Voir les opportunités publiques
            </Button>
          </div>
        </Card>

        <Card variant="folded" padding="lg" className="flex flex-col justify-between gap-[var(--space-5)]">
          <div>
            <div className="text-brand-azure mb-[var(--space-3)]">
              {isTeacher ? (
                <StethoscopeIcon className="h-7 w-7" aria-hidden="true" />
              ) : (
                <GraduationCapIcon className="h-7 w-7" aria-hidden="true" />
              )}
            </div>
            <h3 className="text-lg font-bold text-ink-primary">
              Profil académique vérifié
            </h3>
            <dl className="mt-[var(--space-4)] flex flex-col gap-[var(--space-3)] text-sm">
              <div>
                <dt className="text-xs text-ink-muted">Université</dt>
                <dd className="font-semibold text-ink-primary">
                  {user?.university || 'Faculté partenaire'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Spécialité</dt>
                <dd className="font-semibold text-ink-primary">
                  {user?.specialty || 'Médecine Générale'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Niveau / Titre</dt>
                <dd className="font-semibold text-ink-primary">
                  {user?.academicLevel || (isTeacher ? 'Enseignant accrédité' : 'Étudiant vérifié')}
                </dd>
              </div>
            </dl>
          </div>

          <Alert variant="info" className="!p-[var(--space-3)]">
            <span className="inline-flex items-center gap-1.5 text-xs">
              <BookOpenIcon className="h-3.5 w-3.5 shrink-0" />
              Phase 1 active : Authentification, Onboarding & Gardes de routes.
            </span>
          </Alert>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ApprovedSpacePage;
