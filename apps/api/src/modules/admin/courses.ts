import type {
  AdminCourseAuthor,
  AdminCourseDetail,
  AdminCourseLesson,
  AdminCourseList,
  AdminCourseListQuery,
  AdminCourseReview,
  CourseDecision,
  CourseStatus,
  TeacherLesson,
} from '@mhq/contracts';
import { and, asc, desc, eq, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '../../db/client';
import { courseReviews, courses, user } from '../../db/schema';
import { env } from '../../env';
import { errors } from '../../errors';
import { notify, type MailRecipient } from '../../services/mail';
import { signedDownloadUrl } from '../../services/storage';
import { loadQcmQuestions, toQcmForAuthor } from '../qcm/questions';
import {
  courseColumns,
  courseDetail,
  lessonCounts,
  latestReviews,
  toTeacherCourse,
} from '../teaching/service';

/**
 * Course review queue (spec §6 Admin courses, §7 Course lifecycle, Review
 * queues), permission `review_courses` (checked by the routes).
 *
 * Transitions, each one transaction (C-23, C-24): lock the course row (404
 * when missing; the teacher builder takes the same lock), a guarded update
 * `where status = <from>` (409 INVALID_STATE otherwise), and a
 * `course_reviews` row naming the admin. The teacher is emailed after the
 * commit (C-21).
 * - publish: `pending_review` → `published`, sets `published_at`;
 * - refuse (comment): `pending_review` → `refused`;
 * - unpublish (comment): `published` → `draft`, clears `published_at`.
 *
 * Imported playlist courses are created `published` and nobody can submit
 * them (the builder refuses imports). They can be unpublished like any course,
 * and a draft import is published again straight from `draft`. The system
 * teacher has no mailbox, so imports send no email.
 */

const reviewer = alias(user, 'course_reviewer');

/** `submittedAt` is meaningful only while the course waits in the queue (D-39). */
function submittedAt(status: CourseStatus, updatedAt: Date): string | null {
  return status === 'pending_review' ? updatedAt.toISOString() : null;
}

const listColumns = {
  ...courseColumns,
  authorName: user.name,
  authorEmail: user.email,
};

type CourseWithAuthor = {
  source: 'teacher' | 'youtube_playlist';
  author: AdminCourseAuthor;
  status: CourseStatus;
  updatedAt: Date;
};

function adminFields(row: CourseWithAuthor) {
  return {
    source: row.source,
    author: row.author,
    submittedAt: submittedAt(row.status, row.updatedAt),
  };
}

/** The course queue filter: one status. Reused by stats (`pending_review`). */
export function courseQueueWhere(status: CourseStatus): SQL {
  return eq(courses.status, status);
}

/** GET /admin/courses: one status (default `pending_review`), oldest `updated_at` first (D-39). */
export async function listCourses(query: AdminCourseListQuery): Promise<AdminCourseList> {
  const where = courseQueueWhere(query.status);
  const [rows, total] = await Promise.all([
    db
      .select(listColumns)
      .from(courses)
      .innerJoin(user, eq(user.id, courses.authorId))
      .where(where)
      .orderBy(asc(courses.updatedAt), asc(courses.id))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.$count(courses, where),
  ]);
  const ids = rows.map((row) => row.id);
  const [counts, reviews] = await Promise.all([lessonCounts(db, ids), latestReviews(db, ids)]);

  return {
    items: rows.map(({ authorName, authorEmail, ...row }) => ({
      ...toTeacherCourse(row, counts.get(row.id) ?? 0, reviews.get(row.id) ?? null),
      ...adminFields({
        ...row,
        author: { id: row.authorId, name: authorName, email: authorEmail },
      }),
    })),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

async function loadReviews(courseId: string): Promise<AdminCourseReview[]> {
  const rows = await db
    .select({
      decision: courseReviews.decision,
      comment: courseReviews.comment,
      reviewerId: reviewer.id,
      reviewerName: reviewer.name,
      createdAt: courseReviews.createdAt,
    })
    .from(courseReviews)
    .innerJoin(reviewer, eq(reviewer.id, courseReviews.reviewedBy))
    .where(eq(courseReviews.courseId, courseId))
    .orderBy(desc(courseReviews.createdAt), desc(courseReviews.id));
  return rows.map((row) => ({
    decision: row.decision,
    comment: row.comment,
    reviewedBy: { id: row.reviewerId, name: row.reviewerName },
    createdAt: row.createdAt.toISOString(),
  }));
}

/**
 * Adds what a reviewer needs to check a lesson: a 5-minute signed URL for its
 * uploaded file (a bearer secret: returned, never logged) and the full QCM
 * with answers (C-31).
 */
async function toReviewLesson(lesson: TeacherLesson): Promise<AdminCourseLesson> {
  const [fileUrl, qcm] = await Promise.all([
    lesson.fileKey ? signedDownloadUrl(lesson.fileKey) : null,
    lesson.type === 'qcm' ? loadQcmQuestions(db, lesson.id).then(toQcmForAuthor) : null,
  ]);
  return { ...lesson, fileUrl, qcm };
}

/** GET /admin/courses/:id: any status; the full course, QCM answers included, and the review history. */
export async function getCourseForReview(courseId: string): Promise<AdminCourseDetail> {
  const [row] = await db
    .select({
      source: courses.source,
      status: courses.status,
      updatedAt: courses.updatedAt,
      authorId: user.id,
      authorName: user.name,
      authorEmail: user.email,
    })
    .from(courses)
    .innerJoin(user, eq(user.id, courses.authorId))
    .where(eq(courses.id, courseId));
  if (!row) throw errors.notFound('Course not found');

  const [detail, reviews] = await Promise.all([courseDetail(db, courseId), loadReviews(courseId)]);
  const modules = await Promise.all(
    detail.modules.map(async (module) => ({
      ...module,
      lessons: await Promise.all(module.lessons.map(toReviewLesson)),
    })),
  );
  return {
    ...detail,
    ...adminFields({
      ...row,
      author: { id: row.authorId, name: row.authorName, email: row.authorEmail },
    }),
    modules,
    reviews,
  };
}

type Decided = {
  course: { slug: string; title: string; source: 'teacher' | 'youtube_playlist' };
  teacher: MailRecipient;
};

/**
 * One review decision in one transaction: locks the course, moves it from
 * `from` to `to` with a guarded update (C-23), and records the decision with
 * the reviewer (C-24). Returns what the email needs.
 */
async function decide(
  reviewerId: string,
  courseId: string,
  decision: CourseDecision,
  comment: string | null,
): Promise<Decided> {
  return db.transaction(async (tx) => {
    const [locked] = await tx
      .select({ source: courses.source, status: courses.status })
      .from(courses)
      .where(eq(courses.id, courseId))
      .for('update');
    if (!locked) throw errors.notFound('Course not found');

    let from: CourseStatus;
    let changes: Partial<typeof courses.$inferInsert>;
    switch (decision) {
      case 'published':
        // Imports cannot be submitted, so an unpublished import is republished from draft.
        from = locked.source === 'youtube_playlist' ? 'draft' : 'pending_review';
        changes = { status: 'published', publishedAt: new Date() };
        break;
      case 'refused':
        from = 'pending_review';
        changes = { status: 'refused' };
        break;
      case 'unpublished':
        from = 'published';
        changes = { status: 'draft', publishedAt: null };
        break;
    }

    const [updated] = await tx
      .update(courses)
      .set(changes)
      .where(and(eq(courses.id, courseId), eq(courses.status, from)))
      .returning({
        slug: courses.slug,
        title: courses.title,
        source: courses.source,
        authorId: courses.authorId,
      });
    if (!updated) {
      throw errors.invalidState(`A ${locked.status} course cannot be ${decision}`);
    }

    await tx.insert(courseReviews).values({ courseId, decision, comment, reviewedBy: reviewerId });

    const [teacher] = await tx
      .select({ email: user.email, name: user.name, locale: user.locale })
      .from(user)
      .where(eq(user.id, updated.authorId));
    return { course: updated, teacher: teacher! };
  });
}

/** POST /admin/courses/:id/publish: `pending_review` → `published`; emails the teacher. */
export async function publishCourse(
  reviewerId: string,
  courseId: string,
): Promise<AdminCourseDetail> {
  const { course, teacher } = await decide(reviewerId, courseId, 'published', null);
  if (course.source === 'teacher') {
    await notify('course_published', teacher, {
      courseTitle: course.title,
      courseUrl: `${env.WEB_URL}/${teacher.locale}/courses/${course.slug}`,
    });
  }
  return getCourseForReview(courseId);
}

/** POST /admin/courses/:id/refuse: `pending_review` → `refused`; emails the teacher the comment. */
export async function refuseCourse(
  reviewerId: string,
  courseId: string,
  comment: string,
): Promise<AdminCourseDetail> {
  const { course, teacher } = await decide(reviewerId, courseId, 'refused', comment);
  await notify('course_refused', teacher, { courseTitle: course.title, comment });
  return getCourseForReview(courseId);
}

/** POST /admin/courses/:id/unpublish: `published` → `draft`; emails the teacher the comment. */
export async function unpublishCourse(
  reviewerId: string,
  courseId: string,
  comment: string,
): Promise<AdminCourseDetail> {
  const { course, teacher } = await decide(reviewerId, courseId, 'unpublished', comment);
  if (course.source === 'teacher') {
    await notify('course_unpublished', teacher, { courseTitle: course.title, comment });
  }
  return getCourseForReview(courseId);
}
