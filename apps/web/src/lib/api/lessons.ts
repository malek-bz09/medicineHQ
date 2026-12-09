import type { LessonContent, LessonProgress, LessonProgressInput } from '@mhq/contracts';
import { api } from '@/lib/api';
import { apiRequest, USE_MOCKS } from '@/services/apiClient';
import { API_ENDPOINTS } from '@/services/endpoints';

/**
 * GET /lessons/:id. Used by the player to get a fresh signed `fileUrl` (valid
 * 5 minutes) when the previous one has expired.
 */
export async function getLessonContent(lessonId: string): Promise<LessonContent> {
  return apiRequest<LessonContent>(API_ENDPOINTS.LEARNING.LESSON_CONTENT(lessonId));
}

/**
 * PUT /lessons/:id/progress with `{ positionSec }` or `{ completed: true }`
 * (D-32). The API never un-completes a lesson. Returns null in mock mode,
 * where nothing is saved.
 */
export async function saveLessonProgress(
  lessonId: string,
  input: LessonProgressInput
): Promise<LessonProgress | null> {
  if (USE_MOCKS) return null;
  return apiRequest<LessonProgress>(API_ENDPOINTS.LEARNING.LESSON_PROGRESS(lessonId), {
    method: 'PUT',
    body: input,
  });
}

/**
 * GET /lessons/:id through the `api` wrapper (C-40), so the player can switch
 * on `NOT_ENROLLED`, `YEAR_REQUIRED`, `PAYMENT_REQUIRED`… (`ApiClientError`).
 */
export async function getLesson(lessonId: string): Promise<LessonContent> {
  return api<LessonContent>(`/lessons/${encodeURIComponent(lessonId)}`);
}

/** PUT /lessons/:id/progress `{ completed: true }` ("Mark as complete", D-32). */
export async function completeLesson(lessonId: string): Promise<LessonProgress> {
  return api<LessonProgress>(`/lessons/${encodeURIComponent(lessonId)}/progress`, {
    method: 'PUT',
    body: JSON.stringify({ completed: true }),
  });
}
