'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowsClockwiseIcon,
  BookOpenIcon,
  ImageIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import type { TeacherCourse } from '@mhq/contracts';
import { resolveAssetUrl } from '@/assets/media';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { deleteTeacherCourse, listTeacherCourses } from '@/lib/api/creator';
import { queryKeys } from '@/lib/query-keys';
import { ConfirmDialog } from './BuilderDialogs';
import {
  builderErrorMessage,
  COURSE_STATUS_LABELS,
  courseStatusVariant,
  formatPrice,
  ReviewCommentCallout,
  useCreatorLocale,
} from './courseBuilderShared';

const STRINGS = {
  fr: {
    newCourse: 'Nouveau cours',
    loadError: 'Impossible de charger vos cours.',
    retry: 'Réessayer',
    emptyTitle: 'Aucun cours pour le moment',
    emptyBody:
      'Créez votre premier cours : informations, chapitres et leçons (vidéo, PDF, article, lien, QCM), puis soumettez-le pour revue.',
    open: 'Ouvrir',
    delete: 'Supprimer',
    deleteTitle: 'Supprimer ce brouillon ?',
    deleteBody: 'Le cours, ses chapitres et ses leçons seront supprimés définitivement.',
    cancel: 'Annuler',
    theoretical: 'Théorique',
    practical: (year: number | null) => (year ? `Pratique · ${year}e année et plus` : 'Pratique'),
    lessons: (count: number) => `${count} leçon${count > 1 ? 's' : ''}`,
    updated: 'Modifié le',
  },
  ar: {
    newCourse: 'درس جديد',
    loadError: 'تعذّر تحميل دروسك.',
    retry: 'إعادة المحاولة',
    emptyTitle: 'لا توجد دروس بعد',
    emptyBody:
      'أنشئ درسك الأول: المعلومات والفصول والدروس (فيديو، PDF، مقال، رابط، اختبار)، ثم أرسله للمراجعة.',
    open: 'فتح',
    delete: 'حذف',
    deleteTitle: 'حذف هذه المسودة؟',
    deleteBody: 'سيُحذف الدرس وفصوله ودروسه نهائيًا.',
    cancel: 'إلغاء',
    theoretical: 'نظري',
    practical: (year: number | null) => (year ? `تطبيقي · السنة ${year} فما فوق` : 'تطبيقي'),
    lessons: (count: number) => `${count} درس`,
    updated: 'آخر تعديل',
  },
} as const;

const primaryLinkClass =
  'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-brand-azure px-[var(--space-4)] text-sm font-semibold text-white origami-transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure';
const outlineLinkClass =
  'inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-line-default bg-surface-primary px-[var(--space-3)] text-sm font-semibold text-ink-primary origami-transition hover:border-brand-azure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure';

/** "New course" link for the section header. */
export function NewCourseLink() {
  const t = STRINGS[useCreatorLocale()];
  return (
    <Link href="/teach/courses/new" className={primaryLinkClass}>
      <PlusIcon className="h-4 w-4" aria-hidden="true" />
      {t.newCourse}
    </Link>
  );
}

/**
 * `/teach`: the teacher's own courses with status and the admin's latest
 * comment (`GET /teacher/courses`, spec §6 Teacher).
 */
export function CreatorCoursesSection() {
  const locale = useCreatorLocale();
  const t = STRINGS[locale];
  const queryClient = useQueryClient();
  const [toDelete, setToDelete] = useState<TeacherCourse | null>(null);

  const coursesQuery = useQuery({
    queryKey: queryKeys.teacherCourses,
    queryFn: listTeacherCourses,
  });

  const remove = useMutation({
    mutationFn: (courseId: string) => deleteTeacherCourse(courseId),
    onSuccess: async (_, courseId) => {
      setToDelete(null);
      queryClient.removeQueries({ queryKey: queryKeys.teacherCourse(courseId), exact: true });
      await queryClient.invalidateQueries({ queryKey: queryKeys.teacherCourses, exact: true });
    },
  });

  if (coursesQuery.isPending) {
    return (
      <div className="flex flex-col gap-[var(--space-3)]" aria-busy="true">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="h-[120px] rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (coursesQuery.isError) {
    return (
      <Alert
        variant="danger"
        title={t.loadError}
        action={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
            onClick={() => void coursesQuery.refetch()}
          >
            {t.retry}
          </Button>
        }
      >
        {builderErrorMessage(coursesQuery.error, locale)}
      </Alert>
    );
  }

  const courses = coursesQuery.data;
  if (courses.length === 0) {
    return (
      <Card variant="default" padding="lg" className="flex flex-col items-start gap-3">
        <BookOpenIcon className="h-8 w-8 text-brand-azure" aria-hidden="true" />
        <h2 className="text-lg font-bold text-ink-primary">{t.emptyTitle}</h2>
        <p className="text-sm text-ink-secondary">{t.emptyBody}</p>
        <NewCourseLink />
      </Card>
    );
  }

  const dateFormat = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'fr-FR', {
    dateStyle: 'medium',
  });

  return (
    <>
      <ul className="flex flex-col gap-[var(--space-3)]">
        {courses.map((course) => {
          const coverUrl = course.coverKey ? resolveAssetUrl(course.coverKey) : undefined;
          return (
            <li key={course.id}>
              <Card variant="default" padding="md" className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] bg-surface-secondary sm:w-[160px]">
                  {coverUrl ? (
                    <Image src={coverUrl} alt="" fill unoptimized className="object-cover" />
                  ) : (
                    <ImageIcon className="h-7 w-7 text-ink-muted" aria-hidden="true" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/teach/courses/${course.id}`}
                      dir="auto"
                      className="min-w-0 break-words font-semibold text-ink-primary hover:text-brand-azure"
                    >
                      {course.title}
                    </Link>
                    <Badge variant={courseStatusVariant(course.status)}>
                      {COURSE_STATUS_LABELS[locale][course.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {[
                      course.category === 'practical'
                        ? t.practical(course.academicYear)
                        : t.theoretical,
                      formatPrice(course.priceDzd, locale),
                      t.lessons(course.lessonCount),
                      `${t.updated} ${dateFormat.format(new Date(course.updatedAt))}`,
                    ].join(' · ')}
                  </p>
                  <ReviewCommentCallout course={course} compact />
                  <div className="mt-auto flex flex-wrap gap-2">
                    <Link href={`/teach/courses/${course.id}`} className={outlineLinkClass}>
                      <PencilSimpleIcon className="h-4 w-4" aria-hidden="true" />
                      {t.open}
                    </Link>
                    {course.status === 'draft' && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leftIcon={<TrashIcon className="h-4 w-4" />}
                        onClick={() => {
                          remove.reset();
                          setToDelete(course);
                        }}
                      >
                        {t.delete}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={toDelete !== null}
        title={t.deleteTitle}
        description={t.deleteBody}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        busy={remove.isPending}
        error={remove.isError ? builderErrorMessage(remove.error, locale) : null}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
