import { z } from 'zod';
import { catalogFixtures, courseCardSchema } from './catalog';

/**
 * Learning contracts (spec §6 Learning, §7 year rule and Progress).
 * Enrollment, "My learning" and "Continue learning". Course progress is
 * computed from lesson progress on every read, never stored.
 */

/** POST /courses/:id/enroll response (200, idempotent). */
export const enrollmentResultSchema = z.object({
  courseId: z.string().uuid(),
  /** When the user first enrolled; unchanged by a repeated enroll. */
  enrolledAt: z.iso.datetime(),
});
export type EnrollmentResult = z.infer<typeof enrollmentResultSchema>;

/** Completed lessons ÷ total lessons; `percent` is 0 for a course without lessons. */
export const courseProgressSchema = z.object({
  completedLessons: z.number().int().min(0),
  totalLessons: z.number().int().min(0),
  percent: z.number().int().min(0).max(100),
});
export type CourseProgress = z.infer<typeof courseProgressSchema>;

export const enrollmentSchema = z.object({
  course: courseCardSchema,
  progress: courseProgressSchema,
  enrolledAt: z.iso.datetime(),
  lastAccessedAt: z.iso.datetime(),
});
export type Enrollment = z.infer<typeof enrollmentSchema>;

/** GET /me/enrollments: a bare array, most recently accessed first. */
export const enrollmentListSchema = z.array(enrollmentSchema);
export type EnrollmentList = z.infer<typeof enrollmentListSchema>;

/** GET /me/continue: the lesson to resume, or null when there is none. */
export const continueLearningSchema = z
  .object({
    courseSlug: z.string(),
    courseTitle: z.string(),
    lessonId: z.string().uuid(),
    lessonTitle: z.string(),
  })
  .nullable();
export type ContinueLearning = z.infer<typeof continueLearningSchema>;

// Typed fixtures so the web app can build screens before the API is live.

const fixtureCourse = catalogFixtures.courseDetail;

export const learningFixtures = {
  enrollmentResult: {
    courseId: fixtureCourse.id,
    enrolledAt: '2026-11-15T10:02:00.000Z',
  } satisfies EnrollmentResult,
  enrollments: [
    {
      course: catalogFixtures.courseList.items[0]!,
      progress: { completedLessons: 0, totalLessons: 1, percent: 0 },
      enrolledAt: '2026-11-15T10:02:00.000Z',
      lastAccessedAt: '2026-11-15T10:02:00.000Z',
    },
    {
      course: catalogFixtures.courseList.items[1]!,
      progress: { completedLessons: 1, totalLessons: 2, percent: 50 },
      enrolledAt: '2026-11-14T08:00:00.000Z',
      lastAccessedAt: '2026-11-14T09:30:00.000Z',
    },
  ] satisfies EnrollmentList,
  continueLearning: {
    courseSlug: fixtureCourse.slug,
    courseTitle: fixtureCourse.title,
    lessonId: fixtureCourse.modules[0]!.lessons[0]!.id,
    lessonTitle: fixtureCourse.modules[0]!.lessons[0]!.title,
  } satisfies ContinueLearning,
};
