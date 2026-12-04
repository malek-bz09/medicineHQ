import type {
  ContinueLearning,
  CourseCategory,
  CourseProgress,
  EnrollmentList,
  EnrollmentResult,
} from '@mhq/contracts';
import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import {
  courses,
  enrollments,
  fields,
  lessonProgress,
  lessons,
  modules,
  user,
} from '../../db/schema';
import { assertCourseAccess } from '../../domain/course-access';
import { errors } from '../../errors';
import type { SessionUser } from '../../types';
import { cardColumns, toCard } from '../catalog/service';
import { loadCourseAccessContext } from './access-context';

/**
 * Enrollment, "My learning" and "Continue learning" (spec §6 Learning, §7).
 * Access goes through `assertCourseAccess` (status, year rule, paid rule) with
 * the author/grant context from `loadCourseAccessContext`.
 * Course progress is computed from `lesson_progress.completed_at` on every
 * read and never stored.
 */

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = typeof db | Transaction;

export type EnrollableCourse = {
  id: string;
  category: CourseCategory;
  academicYear: number | null;
  priceDzd: number;
  authorId: string;
};

const isPublished = eq(courses.status, 'published');

/** A published course's access fields, or 404 `NOT_FOUND` (missing or not published). */
export async function getEnrollableCourse(courseId: string): Promise<EnrollableCourse> {
  const [course] = await db
    .select({
      id: courses.id,
      category: courses.category,
      academicYear: courses.academicYear,
      priceDzd: courses.priceDzd,
      authorId: courses.authorId,
    })
    .from(courses)
    .where(and(eq(courses.id, courseId), isPublished))
    .limit(1);
  if (!course) throw errors.notFound('Course not found');
  return course;
}

/**
 * Records the lesson the user worked on last (spec §7 Progress). Called by
 * every progress write and QCM attempt, inside their transaction.
 */
export async function touchEnrollment(
  tx: Executor,
  userId: string,
  courseId: string,
  lessonId: string,
): Promise<void> {
  await tx
    .update(enrollments)
    .set({ lastLessonId: lessonId, lastAccessedAt: new Date() })
    .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId)));
}

/** Idempotent: a second call returns the original `enrolledAt`. */
export async function enroll(viewer: SessionUser, courseId: string): Promise<EnrollmentResult> {
  const course = await getEnrollableCourse(courseId);
  assertCourseAccess(viewer, course, await loadCourseAccessContext(db, viewer.id, course));

  await db
    .insert(enrollments)
    .values({ userId: viewer.id, courseId: course.id })
    .onConflictDoNothing({ target: [enrollments.userId, enrollments.courseId] });

  const [row] = await db
    .select({ courseId: enrollments.courseId, enrolledAt: enrollments.enrolledAt })
    .from(enrollments)
    .where(and(eq(enrollments.userId, viewer.id), eq(enrollments.courseId, course.id)));
  // The row exists: inserted above or already there (a course delete would cascade, not race here).
  if (!row) throw errors.notFound('Course not found');
  return { courseId: row.courseId, enrolledAt: row.enrolledAt.toISOString() };
}

const completedLessons = sql<number>`(
  select count(*)::int from ${lessonProgress}
  inner join ${lessons} on ${lessons.id} = ${lessonProgress.lessonId}
  inner join ${modules} on ${modules.id} = ${lessons.moduleId}
  where ${modules.courseId} = ${courses.id}
    and ${lessonProgress.userId} = ${enrollments.userId}
    and ${lessonProgress.completedAt} is not null
)`;

export function computeProgress(completed: number, total: number): CourseProgress {
  const percent = total === 0 ? 0 : Math.min(100, Math.round((completed / total) * 100));
  return { completedLessons: completed, totalLessons: total, percent };
}

const mostRecentFirst = [
  desc(enrollments.lastAccessedAt),
  desc(enrollments.enrolledAt),
  asc(enrollments.courseId),
];

/**
 * "My learning": the user's enrollments in published courses with computed
 * progress, most recently accessed first.
 */
export async function listEnrollments(userId: string): Promise<EnrollmentList> {
  const rows = await db
    .select({
      ...cardColumns,
      completedLessons,
      enrolledAt: enrollments.enrolledAt,
      lastAccessedAt: enrollments.lastAccessedAt,
    })
    .from(enrollments)
    .innerJoin(courses, eq(courses.id, enrollments.courseId))
    .innerJoin(fields, eq(fields.id, courses.fieldId))
    .innerJoin(user, eq(user.id, courses.authorId))
    .where(and(eq(enrollments.userId, userId), isPublished))
    .orderBy(...mostRecentFirst);

  return rows.map((row) => ({
    course: toCard(row),
    progress: computeProgress(row.completedLessons, row.lessonCount),
    enrolledAt: row.enrolledAt.toISOString(),
    lastAccessedAt: row.lastAccessedAt.toISOString(),
  }));
}

/**
 * "Continue learning": in the most recently accessed enrollment (published
 * courses only), the last lesson worked on if it still belongs to the course,
 * else the first unfinished lesson by module and lesson position, else null.
 */
export async function getContinueLearning(userId: string): Promise<ContinueLearning> {
  const [enrollment] = await db
    .select({
      courseId: courses.id,
      courseSlug: courses.slug,
      courseTitle: courses.title,
      lastLessonId: enrollments.lastLessonId,
    })
    .from(enrollments)
    .innerJoin(courses, eq(courses.id, enrollments.courseId))
    .where(and(eq(enrollments.userId, userId), isPublished))
    .orderBy(...mostRecentFirst)
    .limit(1);
  if (!enrollment) return null;

  const lessonColumns = { lessonId: lessons.id, lessonTitle: lessons.title };
  const inCourse = eq(modules.courseId, enrollment.courseId);

  let lesson: { lessonId: string; lessonTitle: string } | undefined;
  if (enrollment.lastLessonId) {
    [lesson] = await db
      .select(lessonColumns)
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(and(eq(lessons.id, enrollment.lastLessonId), inCourse))
      .limit(1);
  }

  if (!lesson) {
    [lesson] = await db
      .select(lessonColumns)
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .leftJoin(
        lessonProgress,
        and(eq(lessonProgress.lessonId, lessons.id), eq(lessonProgress.userId, userId)),
      )
      .where(and(inCourse, isNull(lessonProgress.completedAt)))
      .orderBy(asc(modules.position), asc(modules.id), asc(lessons.position), asc(lessons.id))
      .limit(1);
  }

  if (!lesson) return null;
  return {
    courseSlug: enrollment.courseSlug,
    courseTitle: enrollment.courseTitle,
    lessonId: lesson.lessonId,
    lessonTitle: lesson.lessonTitle,
  };
}
