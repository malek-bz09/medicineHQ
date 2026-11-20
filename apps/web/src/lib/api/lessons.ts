import {
  loadStoredCourseQuestions,
  loadStoredCourses,
  loadStoredEnrollments,
  mockDelay,
  saveStoredEnrollments,
} from './mockStore';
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

export async function getLessonPlayerData(
  courseId: string,
  lessonId?: string,
  isTeacher = false
): Promise<LessonPlayerResponse> {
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
