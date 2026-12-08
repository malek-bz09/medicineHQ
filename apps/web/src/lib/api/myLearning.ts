import type { ContinueLearning, Enrollment, EnrollmentList } from '@mhq/contracts';
import { apiRequest } from '@/services/apiClient';
import { API_ENDPOINTS } from '@/services/endpoints';

/** GET /api/me/enrollments: the viewer's courses with progress, most recently accessed first. */
export function getMyEnrollments(): Promise<EnrollmentList> {
  return apiRequest<EnrollmentList>(API_ENDPOINTS.LEARNING.ENROLLMENTS);
}

/** GET /api/me/continue: the lesson to resume, or null when there is none. */
export function getMyContinueLearning(): Promise<ContinueLearning> {
  return apiRequest<ContinueLearning>(API_ENDPOINTS.LEARNING.CONTINUE);
}

/** Lesson player link (C-38). */
export function learnLessonPath(courseSlug: string, lessonId: string): string {
  return `/learn/${encodeURIComponent(courseSlug)}/${encodeURIComponent(lessonId)}`;
}

/** A course is finished once every lesson is completed; a course without lessons never is. */
export function isEnrollmentCompleted(enrollment: Enrollment): boolean {
  const { completedLessons, totalLessons } = enrollment.progress;
  return totalLessons > 0 && completedLessons >= totalLessons;
}
