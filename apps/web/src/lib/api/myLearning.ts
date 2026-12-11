import { loadStoredCourses, loadStoredEnrollments, mockDelay } from './mockStore';
import { computeCourseProgress } from './progress';
import type {
  Course,
  Enrollment,
  MyLearningCourseEntry,
  MyLearningData,
  MyLearningLessonEntry,
} from './types';

function getLastLesson(
  entry: MyLearningCourseEntry
): MyLearningLessonEntry | null {
  const { course, enrollment } = entry;
  const allLessons = course.modules.flatMap((mod) =>
    mod.lessons.map((lesson) => ({ moduleTitle: mod.title, lesson }))
  );
  const matched =
    allLessons.find((item) => item.lesson.id === enrollment.lastLessonId) ||
    allLessons.find((item) => !enrollment.completedLessonIds.includes(item.lesson.id)) ||
    allLessons[0];

  return matched
    ? { course, lesson: matched.lesson, moduleTitle: matched.moduleTitle, enrollment }
    : null;
}

export async function getMyLearningData(): Promise<MyLearningData> {
  await mockDelay(200);

  const enrollments = loadStoredEnrollments();
  const courses = loadStoredCourses();
  const courseById = new Map<string, Course>(courses.map((c) => [c.id, c]));

  const inProgressCourses: MyLearningCourseEntry[] = [];
  const completedCourses: MyLearningCourseEntry[] = [];
  const pendingCourses: MyLearningCourseEntry[] = [];

  enrollments.forEach((rawEnrollment) => {
    const course = courseById.get(rawEnrollment.courseId);
    if (!course) return;

    const { percentage } = computeCourseProgress(
      rawEnrollment.completedLessonIds,
      course.lessonsCount
    );

    const enrollment: Enrollment = {
      ...rawEnrollment,
      progressPercent: percentage,
    };

    if (enrollment.status === 'pending_admin_approval') {
      pendingCourses.push({ course, enrollment });
      return;
    }

    if (enrollment.status === 'access_granted') {
      if (percentage >= 100) {
        completedCourses.push({ course, enrollment });
      } else {
        inProgressCourses.push({ course, enrollment });
      }
    }
  });

  // Order in-progress courses so the most advanced active course sits first
  inProgressCourses.sort(
    (a, b) => b.enrollment.progressPercent - a.enrollment.progressPercent
  );

  const primaryActive = inProgressCourses[0];
  const lastPlayedEntry = [...inProgressCourses, ...completedCourses].sort(
    (a, b) =>
      (b.enrollment.lastAccessedAt ?? b.enrollment.enrolledAt).localeCompare(
        a.enrollment.lastAccessedAt ?? a.enrollment.enrolledAt
      )
  )[0];

  return {
    continueLearning: primaryActive ? getLastLesson(primaryActive) : null,
    lastPlayed: lastPlayedEntry ? getLastLesson(lastPlayedEntry) : null,
    inProgressCourses,
    completedCourses,
    pendingCourses,
  };
}
