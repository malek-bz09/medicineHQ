'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { ChatCircleTextIcon } from '@phosphor-icons/react';
import type {
  CourseStatus,
  TeacherCourse,
  TeacherCourseDetail,
  TeacherLessonType,
} from '@mhq/contracts';
import { ApiClientError } from '@/lib/api';

/**
 * Shared pieces of the teacher course builder (spec §6 Teacher, §7 Course
 * lifecycle): FR/AR labels, API error messages and the admin comment callout.
 */

export type CreatorLocale = 'fr' | 'ar';

export function useCreatorLocale(): CreatorLocale {
  return useLocale() === 'ar' ? 'ar' : 'fr';
}

export const COURSE_STATUS_LABELS: Record<CreatorLocale, Record<CourseStatus, string>> = {
  fr: {
    draft: 'Brouillon',
    pending_review: 'En revue',
    published: 'Publié',
    refused: 'Refusé',
  },
  ar: {
    draft: 'مسودة',
    pending_review: 'قيد المراجعة',
    published: 'منشور',
    refused: 'مرفوض',
  },
};

export function courseStatusVariant(
  status: CourseStatus,
): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'published') return 'success';
  if (status === 'pending_review') return 'warning';
  if (status === 'refused') return 'danger';
  return 'neutral';
}

/** Lesson types a teacher creates, in menu order (D-28: never YouTube). */
export const TEACHER_LESSON_TYPES: readonly TeacherLessonType[] = [
  'video',
  'slides',
  'file',
  'article',
  'link',
  'qcm',
];

export const LESSON_TYPE_LABELS: Record<CreatorLocale, Record<TeacherLessonType, string>> = {
  fr: {
    video: 'Vidéo (MP4)',
    slides: 'Diaporama (PDF)',
    file: 'Fichier',
    article: 'Article',
    link: 'Lien externe',
    qcm: 'QCM',
  },
  ar: {
    video: 'فيديو (MP4)',
    slides: 'عرض شرائح (PDF)',
    file: 'ملف',
    article: 'مقال',
    link: 'رابط خارجي',
    qcm: 'اختبار QCM',
  },
};

export function formatPrice(priceDzd: number, locale: CreatorLocale): string {
  if (priceDzd <= 0) return locale === 'ar' ? 'مجاني' : 'Gratuit';
  const amount = new Intl.NumberFormat(locale === 'ar' ? 'ar-DZ' : 'fr-DZ').format(priceDzd);
  return locale === 'ar' ? `${amount} دج` : `${amount} DZD`;
}

/** Route of the QCM builder of a lesson (owned by #30). */
export function qcmBuilderHref(courseId: string, lessonId: string): string {
  return `/teach/courses/${courseId}/lessons/${lessonId}/qcm`;
}

/** Can the teacher change the course? Not while it is under review (spec §7). */
export function isCourseEditable(course: Pick<TeacherCourse, 'status'>): boolean {
  return course.status !== 'pending_review';
}

/**
 * The admin comment to show above the builder: the latest refusal or
 * unpublish decision while the course is back with the teacher (refused, or
 * draft after an edit or an unpublish). Hidden while a new review is pending
 * and once the course is published.
 */
export function teacherReviewNotice(course: TeacherCourse | TeacherCourseDetail) {
  const review = course.latestReview;
  if (!review || review.decision === 'published') return null;
  if (course.status !== 'refused' && course.status !== 'draft') return null;
  return review;
}

const ERROR_STRINGS = {
  fr: {
    network: 'Connexion impossible. Vérifiez votre réseau puis réessayez.',
    VALIDATION: 'Certaines informations sont invalides. Vérifiez le formulaire.',
    INVALID_STATE: 'Ce cours est en revue : il ne peut pas être modifié pour le moment.',
    INVALID_UPLOAD: 'Le fichier envoyé est introuvable ou invalide. Téléversez-le à nouveau.',
    ACCOUNT_PENDING: 'Votre compte doit être validé par un administrateur.',
    ACCOUNT_REFUSED: 'Votre dossier a été refusé : mettez-le à jour depuis votre compte.',
    FORBIDDEN: 'Vous n’avez pas accès à ce cours.',
    NOT_FOUND: 'Ce contenu n’existe plus. Rechargez la page.',
    UNAUTHENTICATED: 'Votre session a expiré. Reconnectez-vous.',
    fallback: 'Une erreur est survenue. Réessayez.',
  },
  ar: {
    network: 'تعذّر الاتصال. تحقّق من الشبكة ثم أعد المحاولة.',
    VALIDATION: 'بعض المعلومات غير صالحة. راجع النموذج.',
    INVALID_STATE: 'هذا الدرس قيد المراجعة: لا يمكن تعديله حاليًا.',
    INVALID_UPLOAD: 'الملف المرسل غير موجود أو غير صالح. أعد رفعه.',
    ACCOUNT_PENDING: 'يجب أن يوافق المشرف على حسابك.',
    ACCOUNT_REFUSED: 'تم رفض ملفك: حدّثه من صفحة حسابك.',
    FORBIDDEN: 'لا يمكنك الوصول إلى هذا الدرس.',
    NOT_FOUND: 'هذا المحتوى لم يعد موجودًا. أعد تحميل الصفحة.',
    UNAUTHENTICATED: 'انتهت جلستك. سجّل الدخول من جديد.',
    fallback: 'حدث خطأ. أعد المحاولة.',
  },
} as const;

/** A readable message for a failed builder request. */
export function builderErrorMessage(error: unknown, locale: CreatorLocale): string {
  const t = ERROR_STRINGS[locale];
  if (error instanceof ApiClientError) {
    switch (error.code) {
      case 'VALIDATION':
      case 'INVALID_STATE':
      case 'INVALID_UPLOAD':
      case 'ACCOUNT_PENDING':
      case 'ACCOUNT_REFUSED':
      case 'FORBIDDEN':
      case 'NOT_FOUND':
      case 'UNAUTHENTICATED':
        return t[error.code];
      default:
        return t.fallback;
    }
  }
  if (error instanceof TypeError) return t.network;
  return t.fallback;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

const CALLOUT_STRINGS = {
  fr: {
    refused: 'Cours refusé par l’administrateur',
    unpublished: 'Cours retiré de la publication par l’administrateur',
    noComment: 'Aucun commentaire.',
    hint: 'Corrigez le cours puis soumettez-le à nouveau.',
  },
  ar: {
    refused: 'رفض المشرف هذا الدرس',
    unpublished: 'سحب المشرف هذا الدرس من النشر',
    noComment: 'لا يوجد تعليق.',
    hint: 'صحّح الدرس ثم أرسله للمراجعة من جديد.',
  },
} as const;

/** The admin's latest refusal/unpublish comment, shown at the top of the builder. */
export function ReviewCommentCallout({
  course,
  compact = false,
}: {
  course: TeacherCourse | TeacherCourseDetail;
  compact?: boolean;
}) {
  const locale = useCreatorLocale();
  const t = CALLOUT_STRINGS[locale];
  const review = teacherReviewNotice(course);
  if (!review) return null;
  const comment = review.comment?.trim();
  const date = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'fr-FR', {
    dateStyle: 'medium',
  }).format(new Date(review.createdAt));

  return (
    <div
      role="note"
      className={[
        'flex gap-3 rounded-[var(--radius-md)] border text-sm bg-[var(--color-semantic-danger-bg)] border-[var(--color-semantic-danger-border)] text-[var(--color-semantic-danger-text)]',
        compact ? 'mt-2 px-3 py-2' : 'px-[var(--space-4)] py-[var(--space-3)]',
      ].join(' ')}
    >
      <ChatCircleTextIcon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold">
          {review.decision === 'unpublished' ? t.unpublished : t.refused}
          <span className="ms-2 text-xs font-normal opacity-80">{date}</span>
        </p>
        <p dir="auto" className="mt-1 whitespace-pre-line break-words">
          {comment || t.noComment}
        </p>
        {!compact && <p className="mt-1 text-xs opacity-80">{t.hint}</p>}
      </div>
    </div>
  );
}
