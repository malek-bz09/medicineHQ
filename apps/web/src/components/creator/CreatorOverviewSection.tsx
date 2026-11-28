'use client';

import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from '@/i18n/navigation';
import {
  ArrowRightIcon,
  BookOpenIcon,
  BroadcastIcon,
  CalendarBlankIcon,
  ChatCircleTextIcon,
  ExamIcon,
  PlusIcon,
  UsersIcon,
  WalletIcon,
} from '@phosphor-icons/react';
import { Badge, Button, Card } from '@/components/ui';
import type { CreatorOverviewData } from '@/lib/api';

export interface CreatorOverviewSectionProps {
  data: CreatorOverviewData;
  teacherFirstName: string;
}

export const CreatorOverviewSection: React.FC<CreatorOverviewSectionProps> = ({
  data,
  teacherFirstName,
}) => {
  const navigate = useNavigate();
  const [courseFilter, setCourseFilter] = useState<'all' | 'theoretical' | 'practical'>('all');

  const kpis = [
    {
      label: 'Cours publiés',
      value: `${data.publishedCoursesCount}`,
      subLabel: 'Brouillons',
      subValue: `${data.draftCoursesCount}`,
      icon: BookOpenIcon,
      to: '/teach/courses',
    },
    {
      label: 'Apprenants inscrits',
      value: `${data.totalLearnersCount}`,
      subLabel: 'Séries QCM actives',
      subValue: `${data.quizzesCount}`,
      icon: UsersIcon,
      to: '/teach/quizzes',
    },
    {
      label: 'Questions en attente',
      value: `${data.unansweredQuestionsCount}`,
      subLabel: 'Lives planifiés',
      subValue: `${data.upcomingLiveSessionsCount}`,
      icon: ChatCircleTextIcon,
      to: '/teach/questions',
    },
    {
      label: 'Revenu du mois',
      value: `${data.monthRevenue.toLocaleString('fr-FR')} €`,
      subLabel: 'Solde disponible',
      subValue: `${data.availableBalance.toLocaleString('fr-FR')} €`,
      icon: WalletIcon,
      to: '/teach/revenue',
    },
  ];

  const filteredRecentCourses = useMemo(() => {
    if (courseFilter === 'all') return data.recentCourses;
    return data.recentCourses.filter((c) => c.courseType === courseFilter);
  }, [courseFilter, data.recentCourses]);

  return (
    <div className="flex flex-col gap-[var(--space-6)]">
      {/* Top Guidance Banner (MedHQ Deep Gradient + concise structured bullet summary) */}
      <Card variant="deep" padding="lg" className="shadow-[var(--shadow-soft)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-[var(--space-6)]">
          <div className="max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-bold text-ink-inverse leading-snug">
              Bonjour {teacherFirstName} — Votre espace créateur MedHQ
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm text-ink-inverse-muted list-disc pl-5">
              <li>
                Publiez des cours théoriques, formations pratiques, manuels et banques de QCM.
              </li>
              <li>
                Animez vos sessions live et répondez directement aux questions de vos étudiants.
              </li>
              <li>
                Suivez vos ventes nettes (85 % reversés) et demandez vos virements à tout moment.
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              variant="inverse"
              size="md"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={() => navigate('/teach/courses?new=1')}
            >
              Nouveau cours
            </Button>
            <Button
              variant="outline"
              size="md"
              className="!bg-white/10 !text-ink-inverse !border-white/25 hover:!bg-white/20"
              leftIcon={<ExamIcon className="h-4 w-4" />}
              onClick={() => navigate('/teach/quizzes?new=1')}
            >
              Créer un QCM
            </Button>
          </div>
        </div>
      </Card>

      {/* 4-Column 2-Row Structured KPI Strip (Inspired by reference stat cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[var(--space-4)]">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="block focus-visible:rounded-[var(--radius-md)]"
            >
              <Card
                variant="interactive"
                padding="md"
                className="h-full border border-line-subtle hover:border-brand-azure/60 flex flex-col justify-between gap-3"
              >
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-ink-muted truncate">
                      {item.label}
                    </span>
                    <Icon className="mt-2 h-5 w-5 text-brand-azure" />
                  </div>
                  <p className="text-2xl sm:text-3xl font-extrabold font-[var(--font-mono)] tabular-nums text-brand-navy leading-none">
                    {item.value}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-line-subtle flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-ink-secondary">{item.subLabel}</span>
                  <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-azure">
                    {item.subValue}
                  </span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Two-Column Activity: Pending Student Questions + Upcoming Live Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-6)] items-start">
        <Card variant="default" padding="md" className="lg:col-span-7">
          <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
            <div>
              <h3 className="text-lg font-bold text-ink-primary">
                Questions étudiants en attente
              </h3>
              <p className="text-xs text-ink-muted">
                Répondez directement pour enrichir la fiche publique de vos cours.
              </p>
            </div>
            <Link
              to="/teach/questions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure hover:underline shrink-0"
            >
              <span>Tout voir</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.pendingQuestions.length === 0 ? (
            <div className="p-[var(--space-5)] rounded-[var(--radius-sm)] bg-surface-secondary/50 border border-line-subtle text-center">
              <p className="text-sm font-semibold text-ink-primary">
                Toutes les questions ont reçu une réponse
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Les nouvelles interrogations de vos étudiants apparaîtront ici.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line-subtle">
              {data.pendingQuestions.map((q) => (
                <li key={q.id} className="py-[var(--space-3)] first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-muted mb-1">
                    <span className="font-semibold text-ink-primary">
                      {q.authorName} · {q.authorYear}
                    </span>
                    <span className="font-mono tabular-nums">{q.askedAt}</span>
                  </div>
                  <p className="text-xs font-medium text-brand-azure mb-1">{q.courseTitle}</p>
                  <p className="text-sm text-ink-secondary line-clamp-2">{q.question}</p>
                  <div className="mt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="!min-h-[34px] !px-3 text-xs"
                      onClick={() => navigate('/teach/questions')}
                    >
                      Répondre
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card variant="default" padding="md" className="lg:col-span-5">
          <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
            <div>
              <h3 className="text-lg font-bold text-ink-primary">Prochaines sessions Live</h3>
              <p className="text-xs text-ink-muted">Ateliers interactifs et webinaires</p>
            </div>
            <Link
              to="/teach/live-sessions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-azure hover:underline shrink-0"
            >
              <span>Gérer</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.upcomingSessions.length === 0 ? (
            <div className="p-[var(--space-5)] rounded-[var(--radius-sm)] bg-surface-secondary/50 border border-line-subtle text-center">
              <p className="text-sm font-semibold text-ink-primary">Aucune session planifiée</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                leftIcon={<BroadcastIcon className="h-4 w-4" />}
                onClick={() => navigate('/teach/live-sessions')}
              >
                Planifier un live
              </Button>
            </div>
          ) : (
            <ul className="flex flex-col gap-[var(--space-3)]">
              {data.upcomingSessions.map((session) => (
                <li
                  key={session.id}
                  className="p-[var(--space-3)] rounded-[var(--radius-sm)] bg-surface-secondary/50 border border-line-subtle"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-brand-navy font-semibold">
                      <CalendarBlankIcon className="h-3.5 w-3.5 text-brand-azure" />
                      {session.scheduledDate} · {session.scheduledTime}
                    </span>
                    <Badge variant={session.status === 'live' ? 'success' : 'info'}>
                      {session.status === 'live' ? 'En direct' : 'Planifié'}
                    </Badge>
                  </div>
                  <p className="text-sm font-bold text-ink-primary line-clamp-2">
                    {session.title}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted font-mono tabular-nums">
                    {session.registeredCount} / {session.maxParticipants} inscrits ·{' '}
                    {session.durationMinutes} min
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Recent Courses Table with Segmented Filter Tabs */}
      <Card variant="default" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-[var(--space-4)]">
          <div>
            <h3 className="text-lg font-bold text-ink-primary">Vos cours récents</h3>
            <p className="text-xs text-ink-muted">
              Accès direct à l’éditeur de modules, leçons et supports téléchargeables.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-[var(--radius-sm)] bg-surface-canvas border border-line-subtle">
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'theoretical', label: 'Théoriques' },
                  { id: 'practical', label: 'Pratiques' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCourseFilter(tab.id)}
                  className={[
                    'px-3 min-h-[32px] rounded-[var(--radius-xs)] text-xs font-semibold whitespace-nowrap origami-transition cursor-pointer',
                    courseFilter === tab.id
                      ? 'bg-brand-navy text-ink-inverse'
                      : 'text-ink-secondary hover:text-brand-navy',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRightIcon className="h-4 w-4" />}
              onClick={() => navigate('/teach/courses')}
            >
              Tous les cours
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line-subtle text-xs font-semibold text-ink-muted">
                <th className="py-2.5 pr-4">Intitulé du cours</th>
                <th className="py-2.5 px-3">Format · Année</th>
                <th className="py-2.5 px-3 text-right">Programme</th>
                <th className="py-2.5 px-3 text-right">Tarif</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle text-sm">
              {filteredRecentCourses.map((course) => (
                <tr key={course.id} className="hover:bg-surface-secondary/35 origami-transition">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-ink-primary">{course.title}</p>
                    <p className="text-xs text-ink-muted">{course.specialty}</p>
                  </td>
                  <td className="py-3 px-3 text-xs text-ink-secondary whitespace-nowrap">
                    {course.courseType === 'practical' ? 'Pratique' : 'Théorique'} ·{' '}
                    {course.academicYear}
                  </td>
                  <td className="py-3 px-3 text-right text-xs font-mono tabular-nums text-ink-secondary whitespace-nowrap">
                    {course.modulesCount} mod. · {course.lessonsCount} leçons
                  </td>
                  <td className="py-3 px-3 text-right text-xs font-mono tabular-nums font-bold text-brand-navy whitespace-nowrap">
                    {course.isFree ? 'Gratuit' : `${course.priceAmount} ${course.currency}`}
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="!min-h-[34px] !px-3 text-xs text-brand-azure"
                      onClick={() => navigate(`/teach/courses?edit=${course.id}`)}
                    >
                      Éditer
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
