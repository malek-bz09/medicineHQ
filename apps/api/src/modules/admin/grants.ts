import type {
  CourseAccessGrant,
  CourseAccessGrantList,
  CreateCourseAccessGrantBody,
} from '@mhq/contracts';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../../db/client';
import { courseAccessGrants, courses, user } from '../../db/schema';
import { errors } from '../../errors';
import type { SessionUser } from '../../types';

/**
 * Paid course access grants (spec §6 Admin, §7 Paid courses, D-27). An admin
 * with `review_accounts` opens a paid course for one student or teacher after
 * an offline payment. The grant row records the granting admin
 * (`granted_by`). Granting is idempotent: a repeated grant keeps the first
 * row (admin, note, date). Revoking deletes the row; enrollment and progress
 * rows are kept.
 */

/** Same reviewable accounts as the account queue: any other id is a 404. */
const GRANTABLE_ROLES = ['student', 'teacher'] as const;

const granter = alias(user, 'grant_granter');

const grantColumns = {
  courseId: courses.id,
  courseSlug: courses.slug,
  courseTitle: courses.title,
  coursePriceDzd: courses.priceDzd,
  note: courseAccessGrants.note,
  granterId: granter.id,
  granterName: granter.name,
  createdAt: courseAccessGrants.createdAt,
};

function selectGrants() {
  return db
    .select(grantColumns)
    .from(courseAccessGrants)
    .innerJoin(courses, eq(courses.id, courseAccessGrants.courseId))
    .leftJoin(granter, eq(granter.id, courseAccessGrants.grantedBy));
}

type GrantRow = Awaited<ReturnType<typeof selectGrants>>[number];

function toGrant(row: GrantRow): CourseAccessGrant {
  return {
    course: {
      id: row.courseId,
      slug: row.courseSlug,
      title: row.courseTitle,
      priceDzd: row.coursePriceDzd,
    },
    note: row.note,
    grantedBy:
      row.granterId !== null && row.granterName !== null
        ? { id: row.granterId, name: row.granterName }
        : null,
    createdAt: row.createdAt.toISOString(),
  };
}

async function assertGrantableAccount(userId: string): Promise<void> {
  const [account] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, userId), inArray(user.role, [...GRANTABLE_ROLES])))
    .limit(1);
  if (!account) throw errors.notFound('Account not found');
}

/** GET /admin/accounts/:id/grants: newest first. */
export async function listGrants(userId: string): Promise<CourseAccessGrantList> {
  await assertGrantableAccount(userId);
  const rows = await selectGrants()
    .where(eq(courseAccessGrants.userId, userId))
    .orderBy(desc(courseAccessGrants.createdAt), desc(courses.id));
  return rows.map(toGrant);
}

/**
 * POST /admin/accounts/:id/grants. 404 when the account or the course is
 * missing, 409 INVALID_STATE when the course is free. Returns the grant and
 * whether it was created now (201) or already existed (200).
 */
export async function grantCourseAccess(
  admin: SessionUser,
  userId: string,
  body: CreateCourseAccessGrantBody,
): Promise<{ grant: CourseAccessGrant; created: boolean }> {
  await assertGrantableAccount(userId);

  const [course] = await db
    .select({ id: courses.id, priceDzd: courses.priceDzd })
    .from(courses)
    .where(eq(courses.id, body.courseId))
    .limit(1);
  if (!course) throw errors.notFound('Course not found');
  if (course.priceDzd <= 0) throw errors.invalidState('This course is free: no grant needed');

  const inserted = await db
    .insert(courseAccessGrants)
    .values({ userId, courseId: course.id, grantedBy: admin.id, note: body.note ?? null })
    .onConflictDoNothing({ target: [courseAccessGrants.userId, courseAccessGrants.courseId] })
    .returning({ courseId: courseAccessGrants.courseId });

  const [row] = await selectGrants()
    .where(and(eq(courseAccessGrants.userId, userId), eq(courseAccessGrants.courseId, course.id)))
    .limit(1);
  // Only a concurrent revoke between the insert and this read can remove it.
  if (!row) throw errors.notFound('Grant not found');
  return { grant: toGrant(row), created: inserted.length > 0 };
}

/** DELETE /admin/accounts/:id/grants/:courseId. 404 when there is no such grant. */
export async function revokeCourseAccess(userId: string, courseId: string): Promise<void> {
  await assertGrantableAccount(userId);
  const deleted = await db
    .delete(courseAccessGrants)
    .where(and(eq(courseAccessGrants.userId, userId), eq(courseAccessGrants.courseId, courseId)))
    .returning({ courseId: courseAccessGrants.courseId });
  if (deleted.length === 0) throw errors.notFound('Grant not found');
}
