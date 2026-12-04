'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useParams } from '@/i18n/navigation';
import {
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  BuildingsIcon,
  CalendarBlankIcon,
  CheckCircleIcon,
  EnvelopeSimpleIcon,
  FirstAidKitIcon,
  MapPinIcon,
  PaperPlaneTiltIcon,
  StethoscopeIcon,
} from '@phosphor-icons/react';
import { StudentShell } from '@/components/layout';
import { Alert, Badge, Button, Card } from '@/components/ui';
import {
  getOpportunityById,
  type Opportunity,
  type OpportunityType,
} from '@/lib/api';

const OPPORTUNITY_TYPE_LABELS: Record<OpportunityType, string> = {
  stage: 'Stage clinique',
  recherche: 'Recherche',
  mentorat: 'Tutorat & ECOS',
  congres: 'Congrès',
};

const STRINGS = {
  fr: {
    backToOpportunities: 'Retour aux opportunités',
    retry: 'Réessayer',
    published: 'Publiée :',
    overview: 'Présentation',
    missions: 'Missions et déroulement',
    audience: 'Public cible & prérequis',
    practicalInfo: 'Informations pratiques',
    publishedBy: 'Publiée par',
    deadline: 'Date limite',
    contact: 'Contact académique',
    interestSent: 'Votre dossier de profil étudiant MedHQ a été signalé à',
    period: '.',
    interest: 'Manifester mon intérêt',
  },
  ar: {
    backToOpportunities: 'العودة إلى الفرص',
    retry: 'إعادة المحاولة',
    published: 'نُشرت:',
    overview: 'نظرة عامة',
    missions: 'المهام وسير العمل',
    audience: 'الفئة المستهدفة والمتطلبات',
    practicalInfo: 'معلومات عملية',
    publishedBy: 'نشرها',
    deadline: 'آخر أجل',
    contact: 'جهة الاتصال الأكاديمية',
    interestSent: 'تم إرسال ملفك الطلابي في MedHQ إلى',
    period: '.',
    interest: 'إبداء اهتمامي',
  },
} as const;

const inParens = (value: string) => `(${value})`;

export const OpportunityDetailPage: React.FC = () => {
  const { opportunityId } = useParams<{ opportunityId: string }>();
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];

  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  const fetchOpportunity = useCallback(async () => {
    if (!opportunityId) return;
    await getOpportunityById(opportunityId)
      .then((opp) => {
        setOpportunity(opp);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les détails de cette opportunité.'
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [opportunityId]);

  const loadOpportunity = useCallback(async () => {
    if (!opportunityId) return;
    setIsLoading(true);
    setError(null);
    await fetchOpportunity();
  }, [opportunityId, fetchOpportunity]);

  useEffect(() => {
    void fetchOpportunity();
  }, [fetchOpportunity]);

  return (
    <StudentShell
      breadcrumb={
        <Link
          to="/opportunities"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-azure hover:underline"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span>{t.backToOpportunities}</span>
        </Link>
      }
    >
      {isLoading ? (
        <div className="h-[380px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle" />
      ) : error || !opportunity ? (
        <Alert
          variant="danger"
          title="Opportunité introuvable"
          action={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
              onClick={() => void loadOpportunity()}
            >
              {t.retry}
            </Button>
          }
        >
          {error || 'Cette opportunité n’est plus disponible.'}
        </Alert>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-6)] items-start">
          {/* Main Detail Card */}
          <div className="lg:col-span-8 flex flex-col gap-[var(--space-6)]">
            <Card variant="default" padding="lg">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-4)]">
                <Badge variant="info" icon={<FirstAidKitIcon className="h-3.5 w-3.5" />}>
                  {OPPORTUNITY_TYPE_LABELS[opportunity.type]}
                </Badge>
                <span className="text-xs text-ink-muted">
                  {t.published} {opportunity.publishedAt}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                {opportunity.title}
              </h1>

              <div className="mt-[var(--space-4)] flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <BuildingsIcon className="h-4 w-4 text-brand-azure" />
                  {opportunity.organization}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPinIcon className="h-4 w-4 text-brand-azure" />
                  {opportunity.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <StethoscopeIcon className="h-4 w-4 text-brand-azure" />
                  {opportunity.specialty}
                </span>
              </div>

              <div className="mt-[var(--space-6)] pt-[var(--space-5)] border-t border-line-subtle flex flex-col gap-[var(--space-5)]">
                <div>
                  <h2 className="text-base font-bold text-ink-primary mb-[var(--space-2)]">
                    {t.overview}
                  </h2>
                  <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                    {opportunity.summary}
                  </p>
                </div>

                {opportunity.details && opportunity.details.length > 0 && (
                  <div>
                    <h2 className="text-base font-bold text-ink-primary mb-[var(--space-2)]">
                      {t.missions}
                    </h2>
                    <ul className="flex flex-col gap-2">
                      {opportunity.details.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-sm text-ink-secondary"
                        >
                          <CheckCircleIcon className="h-4 w-4 text-brand-azure shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {opportunity.requirements && opportunity.requirements.length > 0 && (
                  <div>
                    <h2 className="text-base font-bold text-ink-primary mb-[var(--space-2)]">
                      {t.audience}
                    </h2>
                    <ul className="flex flex-col gap-2">
                      {opportunity.requirements.map((req) => (
                        <li
                          key={req}
                          className="flex items-start gap-2 text-sm text-ink-secondary"
                        >
                          <CheckCircleIcon className="h-4 w-4 text-brand-navy shrink-0 mt-0.5" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Side Action & Author Card */}
          <aside className="lg:col-span-4 flex flex-col gap-[var(--space-5)]">
            <Card variant="folded" padding="lg" className="shadow-[var(--shadow-soft)]">
              <h2 className="text-base font-bold text-ink-primary mb-[var(--space-4)]">
                {t.practicalInfo}
              </h2>

              <dl className="flex flex-col gap-[var(--space-3)] text-sm mb-[var(--space-5)]">
                <div>
                  <dt className="text-xs text-ink-muted">{t.publishedBy}</dt>
                  <dd className="font-semibold text-ink-primary">
                    {opportunity.authorName}{' '}
                    {inParens(opportunity.authorRole === 'teacher' ? 'Enseignant' : 'Étudiant')}
                  </dd>
                </div>
                {opportunity.deadline && (
                  <div>
                    <dt className="text-xs text-ink-muted">{t.deadline}</dt>
                    <dd className="font-semibold text-ink-primary inline-flex items-center gap-1.5">
                      <CalendarBlankIcon className="h-3.5 w-3.5 text-brand-azure" />
                      {opportunity.deadline}
                    </dd>
                  </div>
                )}
                {opportunity.contactEmail && (
                  <div>
                    <dt className="text-xs text-ink-muted">{t.contact}</dt>
                    <dd className="font-semibold text-brand-azure inline-flex items-center gap-1.5 break-all">
                      <EnvelopeSimpleIcon className="h-3.5 w-3.5 shrink-0" />
                      {opportunity.contactEmail}
                    </dd>
                  </div>
                )}
              </dl>

              {applied ? (
                <Alert variant="success" title="Intérêt enregistré">
                  {t.interestSent} {opportunity.authorName}{t.period}
                </Alert>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  leftIcon={<PaperPlaneTiltIcon className="h-4 w-4" />}
                  onClick={() => setApplied(true)}
                >
                  {t.interest}
                </Button>
              )}
            </Card>
          </aside>
        </div>
      )}
    </StudentShell>
  );
};

export default OpportunityDetailPage;
