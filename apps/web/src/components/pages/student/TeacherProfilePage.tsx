'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { ArrowLeftIcon, ArrowsClockwiseIcon, BookOpenIcon, UserCircleIcon } from '@phosphor-icons/react';
import { CatalogCourseCard } from '@/components/catalog/CatalogCourseCard';
import { StudentShell } from '@/components/layout';
import { useMe } from '@/components/layout/StatusBanner';
import { Alert, Avatar, Button, Card } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { ApiClientError, getTeacherProfile } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

const STRINGS = {
  fr: {
    title: 'Profil enseignant',
    backToCatalogue: 'Catalogue des cours',
    courses: 'Cours publiés',
    courseCount: (count: number) => (count > 1 ? `${count} cours publiés` : `${count} cours publié`),
    noCourses: 'Cet enseignant n’a pas encore publié de cours.',
    notFoundTitle: 'Enseignant introuvable',
    notFound: 'Ce profil n’existe pas ou n’est pas un profil enseignant.',
    loadError: 'Impossible de charger ce profil.',
    retry: 'Réessayer',
    loading: 'Chargement du profil…',
  },
  ar: {
    title: 'ملف الأستاذ',
    backToCatalogue: 'كتالوج الدورات',
    courses: 'الدورات المنشورة',
    courseCount: (count: number) => `${count} دورات منشورة`,
    noCourses: 'لم ينشر هذا الأستاذ أي دورة بعد.',
    notFoundTitle: 'الأستاذ غير موجود',
    notFound: 'هذا الملف غير موجود أو ليس ملف أستاذ.',
    loadError: 'تعذّر تحميل هذا الملف.',
    retry: 'إعادة المحاولة',
    loading: 'جارٍ تحميل الملف…',
  },
} as const;

export interface TeacherProfilePageProps {
  teacherId: string;
}

/**
 * `/teachers/[id]` (spec §9, #12): a teacher's public profile (name,
 * specialty, bio) and published courses from `GET /teachers/:id`. A user who
 * is not a teacher with a profile answers 404 (D-12): a not-found state.
 */
export const TeacherProfilePage: React.FC<TeacherProfilePageProps> = ({ teacherId }) => {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const { data: me } = useMe();
  const studentYear =
    me?.role === 'student' && me.profile?.kind === 'student' ? me.profile.academicYear : null;

  const query = useQuery({
    queryKey: queryKeys.teacher(teacherId),
    queryFn: () => getTeacherProfile(teacherId),
    retry: (count, error) =>
      !(error instanceof ApiClientError && error.statusCode < 500) && count < 2,
  });
  const profile = query.data;
  const notFound =
    query.error instanceof ApiClientError &&
    (query.error.code === 'NOT_FOUND' || query.error.code === 'VALIDATION');

  const backLink = (
    <Link
      to="/courses"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-azure hover:underline"
    >
      <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      {t.backToCatalogue}
    </Link>
  );

  let body: React.ReactNode;
  if (query.isPending) {
    body = (
      <div className="flex flex-col gap-[var(--space-4)]" aria-busy="true" aria-label={t.loading}>
        <div className="h-[140px] animate-pulse rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary" />
        <div className="grid grid-cols-1 gap-[var(--space-5)] md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-[220px] animate-pulse rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary"
            />
          ))}
        </div>
      </div>
    );
  } else if (notFound) {
    body = (
      <Card variant="layered" padding="lg" className="flex flex-col items-center gap-3 text-center">
        <UserCircleIcon className="h-10 w-10 text-brand-azure" aria-hidden="true" />
        <h2 className="text-lg font-bold text-ink-primary">{t.notFoundTitle}</h2>
        <p className="max-w-prose text-sm text-ink-secondary">{t.notFound}</p>
        {backLink}
      </Card>
    );
  } else if (query.isError || !profile) {
    body = (
      <Alert
        variant="danger"
        title={t.loadError}
        action={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
            onClick={() => void query.refetch()}
          >
            {t.retry}
          </Button>
        }
      >
        {query.error?.message}
      </Alert>
    );
  } else {
    body = (
      <div className="flex flex-col gap-[var(--space-6)]">
        <Card variant="layered" padding="lg" className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Avatar name={profile.name} size="xl" />
          <div className="min-w-0 flex-1">
            <h1 dir="auto" className="text-xl font-bold text-ink-primary sm:text-2xl">
              {profile.name}
            </h1>
            <p dir="auto" className="mt-1 text-sm font-semibold text-brand-azure">
              {profile.specialty}
            </p>
            {profile.bio && (
              <p
                dir="auto"
                className="mt-3 max-w-[70ch] whitespace-pre-line text-sm leading-relaxed text-ink-secondary"
              >
                {profile.bio}
              </p>
            )}
            <p className="mt-3 text-xs text-ink-muted tabular-nums">
              {t.courseCount(profile.courses.length)}
            </p>
          </div>
        </Card>

        <section className="flex flex-col gap-[var(--space-4)]">
          <h2 className="text-base font-bold text-ink-primary">{t.courses}</h2>
          {profile.courses.length === 0 ? (
            <Card variant="layered" padding="lg" className="text-center">
              <BookOpenIcon className="mx-auto mb-[var(--space-3)] h-9 w-9 text-brand-azure" />
              <p className="text-sm text-ink-secondary">{t.noCourses}</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-[var(--space-5)] md:grid-cols-2 lg:grid-cols-3">
              {profile.courses.map((course) => (
                <CatalogCourseCard key={course.id} course={course} studentYear={studentYear} />
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <StudentShell title={profile?.name ?? t.title}>
      <div className="flex flex-col gap-[var(--space-4)]">
        <div>{backLink}</div>
        {body}
      </div>
    </StudentShell>
  );
};

export default TeacherProfilePage;
