import { and, eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { courseAccessGrants } from '../../db/schema';
import type { CourseAccessContext } from '../../domain/course-access';

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type Executor = typeof db | Transaction;

/**
 * Loads what `getCourseAccess` needs beyond the viewer and the course: whether
 * the user wrote the course and whether an admin granted them access to it
 * (spec §7 Paid courses, D-27). Skips the grant lookup for the author.
 */
export async function loadCourseAccessContext(
  executor: Executor,
  userId: string,
  course: { id: string; authorId: string },
): Promise<CourseAccessContext> {
  if (course.authorId === userId) return { isAuthor: true, hasGrant: false };
  const [grant] = await executor
    .select({ courseId: courseAccessGrants.courseId })
    .from(courseAccessGrants)
    .where(and(eq(courseAccessGrants.userId, userId), eq(courseAccessGrants.courseId, course.id)))
    .limit(1);
  return { isAuthor: false, hasGrant: grant !== undefined };
}
