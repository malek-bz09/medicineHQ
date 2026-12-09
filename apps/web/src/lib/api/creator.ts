import {
  UPLOAD_RULES,
  type CourseOrder,
  type CreateTeacherCourseInput,
  type CreateTeacherLesson,
  type CreateTeacherModule,
  type CreateUploadResponse,
  type TeacherCourseDetail,
  type TeacherCourseList,
  type TeacherLesson,
  type TeacherModule,
  type UpdateTeacherCourse,
  type UpdateTeacherLesson,
  type UpdateTeacherModule,
  type UploadPurpose,
} from '@mhq/contracts';
import { api } from '@/lib/api';
import { putWithProgress } from '@/lib/upload';
import { apiRequest, USE_MOCKS } from '@/services/apiClient';
import { API_ENDPOINTS } from '@/services/endpoints';
import { mockDelay, saveStoredQuestionReply } from './mockStore';
import type { CreatorQuestionThread } from './types';

/**
 * Teacher course builder client (spec §6 Teacher, `packages/contracts/src/teaching.ts`).
 * Paths are relative to `/api`. Errors are `ApiClientError` (C-40).
 */

const id = (value: string) => encodeURIComponent(value);
const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) });

/** GET /teacher/courses: own courses, every status, latest review included. */
export function listTeacherCourses(): Promise<TeacherCourseList> {
  return api<TeacherCourseList>('/teacher/courses');
}

/** GET /teacher/courses/:id: the course with its chapters and lessons in display order. */
export function getTeacherCourse(courseId: string): Promise<TeacherCourseDetail> {
  return api<TeacherCourseDetail>(`/teacher/courses/${id(courseId)}`);
}

/** POST /teacher/courses: creates a draft. */
export function createTeacherCourse(body: CreateTeacherCourseInput): Promise<TeacherCourseDetail> {
  return api<TeacherCourseDetail>('/teacher/courses', { method: 'POST', ...json(body) });
}

/** PATCH /teacher/courses/:id (409 `INVALID_STATE` while pending review). */
export function updateTeacherCourse(
  courseId: string,
  body: UpdateTeacherCourse,
): Promise<TeacherCourseDetail> {
  return api<TeacherCourseDetail>(`/teacher/courses/${id(courseId)}`, {
    method: 'PATCH',
    ...json(body),
  });
}

/** DELETE /teacher/courses/:id: drafts only. */
export function deleteTeacherCourse(courseId: string): Promise<void> {
  return api<void>(`/teacher/courses/${id(courseId)}`, { method: 'DELETE' });
}

/**
 * POST /teacher/courses/:id/submit. Content refusals are 409 `INVALID_STATE`
 * with `details: CourseSubmitIssue` (C-33).
 */
export function submitTeacherCourse(courseId: string): Promise<TeacherCourseDetail> {
  return api<TeacherCourseDetail>(`/teacher/courses/${id(courseId)}/submit`, { method: 'POST' });
}

/** PUT /teacher/courses/:id/order: the full ordering of chapters and lessons. */
export function saveTeacherCourseOrder(
  courseId: string,
  order: CourseOrder,
): Promise<TeacherCourseDetail> {
  return api<TeacherCourseDetail>(`/teacher/courses/${id(courseId)}/order`, {
    method: 'PUT',
    ...json(order),
  });
}

/** POST /teacher/courses/:id/modules: adds a chapter at the end. */
export function createTeacherModule(
  courseId: string,
  body: CreateTeacherModule,
): Promise<TeacherModule> {
  return api<TeacherModule>(`/teacher/courses/${id(courseId)}/modules`, {
    method: 'POST',
    ...json(body),
  });
}

export function updateTeacherModule(
  moduleId: string,
  body: UpdateTeacherModule,
): Promise<TeacherModule> {
  return api<TeacherModule>(`/teacher/modules/${id(moduleId)}`, { method: 'PATCH', ...json(body) });
}

export function deleteTeacherModule(moduleId: string): Promise<void> {
  return api<void>(`/teacher/modules/${id(moduleId)}`, { method: 'DELETE' });
}

/** POST /teacher/modules/:id/lessons: adds a lesson at the end of the chapter. */
export function createTeacherLesson(
  moduleId: string,
  body: CreateTeacherLesson,
): Promise<TeacherLesson> {
  return api<TeacherLesson>(`/teacher/modules/${id(moduleId)}/lessons`, {
    method: 'POST',
    ...json(body),
  });
}

export function updateTeacherLesson(
  lessonId: string,
  body: UpdateTeacherLesson,
): Promise<TeacherLesson> {
  return api<TeacherLesson>(`/teacher/lessons/${id(lessonId)}`, { method: 'PATCH', ...json(body) });
}

export function deleteTeacherLesson(lessonId: string): Promise<void> {
  return api<void>(`/teacher/lessons/${id(lessonId)}`, { method: 'DELETE' });
}

/** Upload purposes a course author uses (spec §8). */
export type CourseUploadPurpose = Extract<
  UploadPurpose,
  'cover' | 'lesson_video' | 'lesson_file_slides' | 'lesson_file'
>;

/** Why a file was refused before asking the API (type or size outside `UPLOAD_RULES`). */
export type UploadCheck = 'type' | 'size' | null;

export function checkUploadFile(file: File, purpose: CourseUploadPurpose): UploadCheck {
  const rule = UPLOAD_RULES[purpose];
  if (!Object.hasOwn(rule.contentTypes, file.type)) return 'type';
  if (file.size === 0 || file.size > rule.maxBytes) return 'size';
  return null;
}

/**
 * Uploads a course file straight to storage (spec §8): `POST /uploads` for a
 * presigned PUT, then the PUT with progress. Returns the key to save with
 * the course or lesson. Rejects with an `AbortError` when `signal` aborts.
 */
export async function uploadCourseFile(
  file: File,
  courseId: string,
  purpose: CourseUploadPurpose,
  options: { onProgress?: (percent: number) => void; signal?: AbortSignal } = {},
): Promise<string> {
  const upload = await api<CreateUploadResponse>('/uploads', {
    method: 'POST',
    ...json({ purpose, courseId, contentType: file.type, size: file.size }),
    signal: options.signal,
  });
  // putWithProgress does not settle when the signal is already aborted.
  if (options.signal?.aborted) throw new DOMException('Upload cancelled', 'AbortError');
  await putWithProgress(upload.url, file, {
    contentType: upload.headers['content-type'] ?? file.type,
    onProgress: options.onProgress,
    signal: options.signal,
  });
  return upload.key;
}

/* -------------------------------------------------------------------------- */
/* Student questions (still used by the course page; no API endpoint yet)     */
/* -------------------------------------------------------------------------- */

export interface TeacherIdentity {
  id: string;
  name: string;
  title?: string;
  institution?: string;
  avatarUrl?: string;
  specialty?: string;
}

export async function replyToStudentQuestion(
  questionId: string,
  content: string,
  teacher: TeacherIdentity,
): Promise<NonNullable<CreatorQuestionThread['answer']>> {
  const trimmed = content.trim();
  if (trimmed.length < 4) {
    throw new Error('La réponse doit contenir au moins 4 caractères.');
  }

  if (!USE_MOCKS) {
    return apiRequest<NonNullable<CreatorQuestionThread['answer']>>(
      API_ENDPOINTS.CREATOR.QUESTION_REPLY(questionId),
      { method: 'POST', body: { content: trimmed } },
    );
  }
  await mockDelay(120);

  const answer = {
    responderName: teacher.name,
    responderRole: `Enseignant · ${teacher.specialty || 'Faculté partenaire'}`,
    content: trimmed,
    answeredAt: 'À l’instant',
  };
  saveStoredQuestionReply(questionId, answer);
  return answer;
}
