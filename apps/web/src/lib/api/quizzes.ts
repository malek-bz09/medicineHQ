import type {
  EnrollmentList,
  EnrollmentResult,
  FieldList,
  LessonContent,
  QcmAttemptInput,
  QcmAttemptList,
  QcmAttemptResult,
  QcmBankList,
  QcmBankQuery,
} from '@mhq/contracts';
import { api } from '@/lib/api';

/**
 * QCM bank and standalone QCM player (spec §7 QCM bank, §6 Learning).
 * Real API only. Uses the `api` wrapper so callers get an `ApiClientError`
 * with the `ErrorCode` (`YEAR_REQUIRED`, `PAYMENT_REQUIRED`, `NOT_ENROLLED`…)
 * and can show the parent course's locked reason.
 */

/** A QCM lesson as GET /lessons/:id returns it. */
export type QcmLessonContent = Extract<LessonContent, { type: 'qcm' }>;

/** Bank filters the API supports (`GET /qcms`); `page`/`pageSize` default server-side. */
export type QcmBankFilters = Partial<QcmBankQuery>;

const POST_JSON = (body: unknown): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
});

/** GET /qcms: QCM lessons of published courses (never their questions). */
export async function getQcmBank(filters: QcmBankFilters = {}): Promise<QcmBankList> {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  if (filters.fieldId) params.set('fieldId', filters.fieldId);
  if (filters.category) params.set('category', filters.category);
  if (filters.academicYear) params.set('academicYear', String(filters.academicYear));
  if (filters.page) params.set('page', String(filters.page));
  if (filters.pageSize) params.set('pageSize', String(filters.pageSize));
  const search = params.toString();
  return api<QcmBankList>(`/qcms${search ? `?${search}` : ''}`);
}

/** GET /fields: the field filter of the bank. */
export async function getQcmFields(): Promise<FieldList> {
  return api<FieldList>('/fields');
}

/**
 * GET /lessons/:id for a QCM lesson: questions and options without answers,
 * plus the viewer's best score. Throws when the lesson is not a QCM.
 */
export async function getQcmLesson(lessonId: string): Promise<QcmLessonContent> {
  const lesson = await api<LessonContent>(`/lessons/${encodeURIComponent(lessonId)}`);
  if (lesson.type !== 'qcm') {
    throw new Error('This lesson is not a QCM');
  }
  return lesson;
}

/** POST /courses/:id/enroll (course id, D-23). Idempotent. */
export async function enrollForQcm(courseId: string): Promise<EnrollmentResult> {
  return api<EnrollmentResult>(`/courses/${encodeURIComponent(courseId)}/enroll`, POST_JSON({}));
}

/** POST /lessons/:id/qcm/attempts: graded on the server. */
export async function submitQcmAttempt(
  lessonId: string,
  input: QcmAttemptInput
): Promise<QcmAttemptResult> {
  return api<QcmAttemptResult>(
    `/lessons/${encodeURIComponent(lessonId)}/qcm/attempts`,
    POST_JSON(input)
  );
}

/** GET /lessons/:id/qcm/attempts: the viewer's attempts, newest first. */
export async function getQcmAttempts(lessonId: string): Promise<QcmAttemptList> {
  return api<QcmAttemptList>(`/lessons/${encodeURIComponent(lessonId)}/qcm/attempts`);
}

/**
 * The parent course's slug and title, for the "Go to course" link. Read from
 * GET /me/enrollments (lesson content carries only the course id); null when
 * the viewer opens the lesson without an enrollment (author, admin).
 */
export async function getQcmCourseLink(
  courseId: string
): Promise<{ slug: string; title: string } | null> {
  const enrollments = await api<EnrollmentList>('/me/enrollments');
  const match = enrollments.find((item) => item.course.id === courseId);
  return match ? { slug: match.course.slug, title: match.course.title } : null;
}
