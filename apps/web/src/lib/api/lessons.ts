import type { LessonContent, LessonProgress, LessonProgressInput } from '@mhq/contracts';
import { apiRequest, USE_MOCKS } from '@/services/apiClient';
import { API_ENDPOINTS } from '@/services/endpoints';
import {
  loadStoredCourseQuestions,
  loadStoredCourses,
  loadStoredEnrollments,
  mockDelay,
  saveStoredEnrollments,
} from './mockStore';
import { getCourseById, getEnrollments } from './courses';
import { computeCourseProgress } from './progress';
import type { Course, Enrollment, Lesson, LessonPlayerResponse, Module } from './types';

function flattenLessons(modules: Module[]): Array<{ module: Module; lesson: Lesson }> {
  const flat: Array<{ module: Module; lesson: Lesson }> = [];
  modules.forEach((mod) => {
    mod.lessons.forEach((les) => {
      flat.push({ module: mod, lesson: les });
    });
  });
  return flat;
}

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

export async function getLessonPlayerData(
  courseId: string,
  lessonId?: string,
  isTeacher = false
): Promise<LessonPlayerResponse> {
  if (!USE_MOCKS) {
    const { course, enrollment: storedEnrollment } = await getCourseById(courseId);
    const ordered = flattenLessons(course.modules);
    if (ordered.length === 0) {
      throw new Error('Aucune leçon disponible dans ce cours.');
    }

    const enrollment: Enrollment = storedEnrollment ?? {
      id: course.id,
      courseId: course.id,
      studentId: '',
      status: 'access_granted',
      enrolledAt: new Date().toISOString(),
      completedLessonIds: [],
      progressPercent: 0,
    };
    const targetId = lessonId || enrollment.lastLessonId || ordered[0].lesson.id;
    const activeIdx = ordered.findIndex((item) => item.lesson.id === targetId);
    if (activeIdx < 0) throw new Error('Cette leçon ne fait pas partie du cours.');
    const activeItem = ordered[activeIdx];
    const content = await apiRequest<LessonContent>(
      API_ENDPOINTS.LEARNING.LESSON_CONTENT(activeItem.lesson.id)
    );
    const previousLessonId = activeIdx > 0 ? ordered[activeIdx - 1].lesson.id : null;
    const nextLessonId =
      activeIdx < ordered.length - 1 ? ordered[activeIdx + 1].lesson.id : null;
    const completedLessonIds = content.completed
      ? Array.from(new Set([...enrollment.completedLessonIds, content.id]))
      : enrollment.completedLessonIds;
    const activeLesson: Lesson = {
      ...activeItem.lesson,
      type: content.type,
      summary: 'description' in content ? content.description ?? '' : activeItem.lesson.summary,
      fileUrl: 'fileUrl' in content ? content.fileUrl ?? undefined : undefined,
      articleBody: 'articleBody' in content ? content.articleBody ?? undefined : undefined,
      externalUrl: 'externalUrl' in content ? content.externalUrl ?? undefined : undefined,
      youtubeVideoId: 'youtubeVideoId' in content ? content.youtubeVideoId : undefined,
      durationSec: 'durationSec' in content ? content.durationSec : null,
      positionSec: content.positionSec,
      completed: content.completed,
      durationMinutes:
        'durationSec' in content && content.durationSec
          ? Math.ceil(content.durationSec / 60)
          : activeItem.lesson.durationMinutes,
    };

    return {
      course,
      enrollment: {
        ...enrollment,
        completedLessonIds,
        lastLessonId: activeLesson.id,
      },
      activeModule: activeItem.module,
      activeLesson,
      previousLessonId,
      nextLessonId,
    };
  }

  await mockDelay(180);

  const storedCourse = loadStoredCourses().find(
    (c) => c.id === courseId || c.slug === courseId
  );
  if (!storedCourse) {
    throw new Error('Cours introuvable.');
  }

  const course: Course = {
    ...storedCourse,
    qna: loadStoredCourseQuestions(storedCourse.id),
  };

  const enrollments = loadStoredEnrollments();
  let enrollment = enrollments.find((e) => e.courseId === course.id);

  if ((!enrollment || enrollment.status !== 'access_granted') && isTeacher && course.courseType === 'practical') {
    const now = new Date().toISOString();
    enrollment = {
      id: enrollment?.id || `enr_tch_${course.id}`,
      courseId: course.id,
      studentId: 'tch_01',
      status: 'access_granted',
      enrolledAt: enrollment?.enrolledAt || now,
      approvedAt: now,
      completedLessonIds: enrollment?.completedLessonIds || [],
      lastLessonId: enrollment?.lastLessonId || course.modules[0]?.lessons[0]?.id,
      progressPercent: enrollment?.progressPercent || 0,
    };
    const nextList = [enrollment, ...enrollments.filter((e) => e.courseId !== course.id)];
    saveStoredEnrollments(nextList);
  }

  if (!enrollment || enrollment.status !== 'access_granted') {
    throw new Error('Vous n’avez pas encore accès aux leçons de ce cours.');
  }

  const ordered = flattenLessons(course.modules);
  if (ordered.length === 0) {
    throw new Error('Aucune leçon disponible dans ce cours.');
  }

  const targetId = lessonId || enrollment.lastLessonId || ordered[0].lesson.id;
  let activeIdx = ordered.findIndex((item) => item.lesson.id === targetId);
  if (activeIdx === -1) activeIdx = 0;

  const activeItem = ordered[activeIdx];
  const previousLessonId = activeIdx > 0 ? ordered[activeIdx - 1].lesson.id : null;
  const nextLessonId = activeIdx < ordered.length - 1 ? ordered[activeIdx + 1].lesson.id : null;

  const syncedProgress = computeCourseProgress(
    enrollment.completedLessonIds,
    ordered.length
  ).percentage;

  if (
    enrollment.lastLessonId !== activeItem.lesson.id ||
    enrollment.progressPercent !== syncedProgress
  ) {
    const updatedEnrollment: Enrollment = {
      ...enrollment,
      lastLessonId: activeItem.lesson.id,
      progressPercent: syncedProgress,
    };
    const nextList = enrollments.map((e) =>
      e.courseId === course.id ? updatedEnrollment : e
    );
    saveStoredEnrollments(nextList);

    return {
      course,
      enrollment: updatedEnrollment,
      activeModule: activeItem.module,
      activeLesson: activeItem.lesson,
      previousLessonId,
      nextLessonId,
    };
  }

  return {
    course,
    enrollment,
    activeModule: activeItem.module,
    activeLesson: activeItem.lesson,
    previousLessonId,
    nextLessonId,
  };
}

export async function markLessonComplete(
  courseId: string,
  lessonId: string,
  completed = true
): Promise<Enrollment> {
  if (!USE_MOCKS) {
    if (!completed) {
      throw new Error('Une leçon terminée ne peut pas être marquée comme non terminée.');
    }
    const progress = await apiRequest<LessonProgress>(
      API_ENDPOINTS.LEARNING.LESSON_PROGRESS(lessonId),
      { method: 'PUT', body: { completed: true } }
    );
    const enrollment = (await getEnrollments()).find(
      (item) => item.courseId === courseId
    );
    if (!enrollment) throw new Error('Inscription introuvable pour ce cours.');
    return {
      ...enrollment,
      completedLessonIds: Array.from(
        new Set([...enrollment.completedLessonIds, ...(progress.completed ? [lessonId] : [])])
      ),
      lastLessonId: lessonId,
    };
  }

  await mockDelay(120);

  const course = loadStoredCourses().find((c) => c.id === courseId);
  if (!course) {
    throw new Error('Cours introuvable.');
  }

  const enrollments = loadStoredEnrollments();
  const enrollment = enrollments.find((e) => e.courseId === course.id);
  if (!enrollment || enrollment.status !== 'access_granted') {
    throw new Error('Inscription introuvable pour ce cours.');
  }

  const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
  const currentSet = new Set(enrollment.completedLessonIds);

  if (completed) {
    currentSet.add(lessonId);
  } else {
    currentSet.delete(lessonId);
  }

  const validCompleted = Array.from(currentSet).filter((id) => allLessonIds.includes(id));
  const { percentage } = computeCourseProgress(validCompleted, allLessonIds.length);

  const updatedEnrollment: Enrollment = {
    ...enrollment,
    completedLessonIds: validCompleted,
    lastLessonId: lessonId,
    progressPercent: percentage,
  };

  const nextList = enrollments.map((e) =>
    e.courseId === course.id ? updatedEnrollment : e
  );
  saveStoredEnrollments(nextList);

  return updatedEnrollment;
}
