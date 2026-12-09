'use client';

import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  LockSimpleIcon,
} from '@phosphor-icons/react';
import { StudentShell } from '@/components/layout';
import { QcmLessonRunner } from '@/components/qcm/QcmLessonRunner';
import { Alert, Button, Card } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import {
  ApiClientError,
  enrollForQcm,
  getQcmCourseLink,
  getQcmLesson,
} from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

const STRINGS = {
  fr: {
    title: 'QCM',
    loading: 'Chargement du QCM…',
    backToBank: 'Banque QCM',
    goToCourse: 'Aller au cours',
    myAccount: 'Voir mon compte',
    retry: 'Réessayer',
    loadError: 'Impossible de charger ce QCM.',
    locked: {
      ACCOUNT_PENDING: {
        title: 'Compte en cours de validation',
        text: 'Les QCM s’ouvriront dès qu’un administrateur aura validé votre compte.',
      },
      ACCOUNT_REFUSED: {
        title: 'Compte refusé',
        text: 'Pour apprendre, envoyez un nouveau justificatif depuis votre compte.',
      },
      YEAR_REQUIRED: {
        title: 'Pas encore débloquable',
        text: 'Ce QCM fait partie d’un cours pratique réservé à une année d’études supérieure à la vôtre.',
      },
      PAYMENT_REQUIRED: {
        title: 'Cours payant',
        text: 'Contactez l’administration pour débloquer le cours de ce QCM. Pas de paiement en ligne : l’administration ouvre votre accès après règlement.',
      },
      NOT_ENROLLED: {
        title: 'Inscription nécessaire',
        text: 'Ouvrez ce QCM depuis la banque QCM ou depuis son cours pour vous inscrire au cours.',
      },
      NOT_FOUND: {
        title: 'QCM introuvable',
        text: 'Ce QCM n’existe pas ou n’est plus publié.',
      },
    },
  },
  ar: {
    title: 'اختبار',
    loading: 'جارٍ تحميل الاختبار…',
    backToBank: 'بنك الاختبارات',
    goToCourse: 'الذهاب إلى الدورة',
    myAccount: 'عرض حسابي',
    retry: 'إعادة المحاولة',
    loadError: 'تعذر تحميل هذا الاختبار.',
    locked: {
      ACCOUNT_PENDING: {
        title: 'الحساب قيد المراجعة',
        text: 'ستُفتح الاختبارات بمجرد أن يوافق المشرف على حسابك.',
      },
      ACCOUNT_REFUSED: {
        title: 'تم رفض الحساب',
        text: 'للتعلم، أرسل وثيقة جديدة من صفحة حسابك.',
      },
      YEAR_REQUIRED: {
        title: 'غير متاح بعد',
        text: 'هذا الاختبار جزء من دورة تطبيقية مخصصة لسنة دراسية أعلى من سنتك.',
      },
      PAYMENT_REQUIRED: {
        title: 'دورة مدفوعة',
        text: 'تواصل مع الإدارة لفتح دورة هذا الاختبار. لا يوجد دفع عبر الإنترنت: تفتح الإدارة وصولك بعد الدفع.',
      },
      NOT_ENROLLED: {
        title: 'التسجيل مطلوب',
        text: 'افتح هذا الاختبار من بنك الاختبارات أو من دورته للتسجيل في الدورة.',
      },
      NOT_FOUND: {
        title: 'الاختبار غير موجود',
        text: 'هذا الاختبار غير موجود أو لم يعد منشوراً.',
      },
    },
  },
} as const;

type LockedCode = keyof (typeof STRINGS)['fr']['locked'];

/** Maps a lesson/enroll error to the locked reason shown instead of the player. */
function lockedCodeOf(error: unknown): LockedCode | null {
  if (!(error instanceof ApiClientError)) return null;
  switch (error.code) {
    case 'ACCOUNT_PENDING':
    case 'ACCOUNT_REFUSED':
    case 'YEAR_REQUIRED':
    case 'PAYMENT_REQUIRED':
    case 'NOT_ENROLLED':
    case 'NOT_FOUND':
      return error.code;
    // A malformed lesson id in the URL.
    case 'VALIDATION':
      return 'NOT_FOUND';
    default:
      return null;
  }
}

export interface QuizRunnerPageProps {
  /** The QCM lesson id (`/qcm/[id]`, `/qcm/lesson/[lessonId]`). */
  lessonId: string;
  /**
   * Parent course id, passed by the bank (`?course=`). When the viewer is not
   * enrolled yet, the page enrolls in it first (spec §7 QCM bank).
   */
  courseId?: string;
}

/**
 * Standalone QCM page (spec §7 QCM bank, §9 Routes). Loads the QCM lesson;
 * when the API answers `NOT_ENROLLED` and the parent course is known, enrolls
 * (POST /courses/:id/enroll) and loads it again, so attempts count for the
 * course's progress and it shows in My learning. Locked courses show their
 * reason instead of the player.
 */
export const QuizRunnerPage: React.FC<QuizRunnerPageProps> = ({ lessonId, courseId }) => {
  const locale = useLocale();
  const t = STRINGS[locale === 'ar' ? 'ar' : 'fr'];
  const queryClient = useQueryClient();

  const lessonQuery = useQuery({
    queryKey: queryKeys.lesson(lessonId),
    queryFn: async () => {
      try {
        return await getQcmLesson(lessonId);
      } catch (error) {
        if (error instanceof ApiClientError && error.code === 'NOT_ENROLLED' && courseId) {
          await enrollForQcm(courseId);
          void queryClient.invalidateQueries({ queryKey: queryKeys.enrollments });
          void queryClient.invalidateQueries({ queryKey: queryKeys.continueLearning });
          return getQcmLesson(lessonId);
        }
        throw error;
      }
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
  const lesson = lessonQuery.data;

  const courseLinkQuery = useQuery({
    queryKey: queryKeys.qcmCourseLink(lesson?.courseId ?? ''),
    queryFn: () => getQcmCourseLink(lesson?.courseId ?? ''),
    enabled: Boolean(lesson),
  });

  const courseLink = courseLinkQuery.data ?? null;
  const lockedCode = lessonQuery.isError ? lockedCodeOf(lessonQuery.error) : null;

  const headerAction = courseLink ? (
    <Link
      to={`/courses/${courseLink.slug}`}
      className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary px-4 text-sm font-semibold text-brand-navy hover:border-brand-azure"
    >
      {t.goToCourse}
      <ArrowRightIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
    </Link>
  ) : undefined;

  const backLink = (
    <Link
      to="/qcm"
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-azure hover:underline"
    >
      <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      {t.backToBank}
    </Link>
  );

  let body: React.ReactNode;
  if (lessonQuery.isPending) {
    body = (
      <div className="flex flex-col gap-[var(--space-4)]" aria-busy="true" aria-label={t.loading}>
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-[180px] animate-pulse rounded-[var(--radius-md)] border border-line-subtle bg-surface-primary"
          />
        ))}
      </div>
    );
  } else if (lessonQuery.isError) {
    if (lockedCode) {
      const locked = t.locked[lockedCode];
      const toAccount = lockedCode === 'ACCOUNT_PENDING' || lockedCode === 'ACCOUNT_REFUSED';
      body = (
        <Card variant="layered" padding="lg" className="flex flex-col items-center gap-3 text-center">
          <LockSimpleIcon className="h-9 w-9 text-brand-azure" aria-hidden="true" />
          <h2 className="text-lg font-bold text-ink-primary">{locked.title}</h2>
          <p className="max-w-prose text-sm text-ink-secondary">{locked.text}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {toAccount && (
              <Link
                to="/account"
                className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-brand-navy px-4 text-sm font-semibold text-ink-inverse"
              >
                {t.myAccount}
              </Link>
            )}
            {backLink}
          </div>
        </Card>
      );
    } else {
      body = (
        <Alert
          variant="danger"
          title={t.loadError}
          action={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
              onClick={() => void lessonQuery.refetch()}
            >
              {t.retry}
            </Button>
          }
        >
          {lessonQuery.error.message}
        </Alert>
      );
    }
  } else {
    body = <QcmLessonRunner lesson={lessonQuery.data} onReload={() => void lessonQuery.refetch()} />;
  }

  return (
    <StudentShell
      title={lesson?.title ?? t.title}
      subtitle={courseLink?.title}
      headerAction={headerAction}
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-[var(--space-4)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {backLink}
        </div>
        {body}
      </div>
    </StudentShell>
  );
};

export default QuizRunnerPage;
