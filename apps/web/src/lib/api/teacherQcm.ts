import type {
  QcmBuilder,
  QcmSaveResult,
  TeacherCourseDetail,
  TeacherLessonDetail,
} from '@mhq/contracts';
import { api } from '@/lib/api';

/**
 * QCM builder client (spec §6 Teacher, §9 QCM builder). Real API only; the
 * `api` wrapper throws `ApiClientError` with the `ErrorCode`, so the screen
 * can tell a missing lesson (404), another author's course (403 `FORBIDDEN`)
 * and a course pending review (409 `INVALID_STATE`) apart.
 */

/** GET /teacher/lessons/:id: the lesson, with `qcm` (answers included) for a QCM lesson. */
export async function getTeacherLessonDetail(lessonId: string): Promise<TeacherLessonDetail> {
  return api<TeacherLessonDetail>(`/teacher/lessons/${encodeURIComponent(lessonId)}`);
}

/** GET /teacher/courses/:id: the course title and status (edits are blocked while pending review). */
export async function getTeacherCourseDetail(courseId: string): Promise<TeacherCourseDetail> {
  return api<TeacherCourseDetail>(`/teacher/courses/${encodeURIComponent(courseId)}`);
}

/**
 * PUT /teacher/lessons/:id/qcm: replaces the whole question set (validated
 * with `qcmBuilderSchema` on both sides). Every save gives new question ids (D-37).
 */
export async function saveTeacherLessonQcm(
  lessonId: string,
  input: QcmBuilder
): Promise<QcmSaveResult> {
  return api<QcmSaveResult>(`/teacher/lessons/${encodeURIComponent(lessonId)}/qcm`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}
