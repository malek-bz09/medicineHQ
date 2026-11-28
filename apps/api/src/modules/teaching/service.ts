import {
  courseCategoryRuleIssues,
  LESSON_CONTENT_FIELDS,
  type CourseOrder,
  type CourseSubmitIssue,
  type CourseReviewSummary,
  type CreateTeacherCourse,
  type CreateTeacherLesson,
  type CreateTeacherModule,
  type LessonType,
  type TeacherCourse,
  type TeacherCourseDetail,
  type TeacherCourseList,
  type TeacherLesson,
  type TeacherLessonDetail,
  type TeacherModule,
  type UpdateTeacherCourse,
  type UpdateTeacherLesson,
  type UpdateTeacherModule,
  type UploadPurpose,
} from '@mhq/contracts';
import { randomBytes } from 'node:crypto';
import { and, asc, count, desc, eq, inArray, like, max, or } from 'drizzle-orm';
import { db } from '../../db/client';
import { courseReviews, courses, fields, lessons, modules, qcmQuestions } from '../../db/schema';
import { AppError, errors } from '../../errors';
import { slugify } from '../../lib/slug';
import type { SessionUser } from '../../types';
import { loadQcmQuestions, toQcmForAuthor } from '../qcm/questions';
import { assertUploadedObject } from '../uploads/service';

/**
 * Teacher course builder (spec §6 Teacher, §7 Course lifecycle, D-27, D-28).
 *
 * Every route checks authorship: unknown course, module or lesson → 404,
 * another author's → 403 `FORBIDDEN`. Imported playlist courses are not
 * editable here (403). Changes run in a transaction that first locks the
 * course row (`FOR UPDATE`), so they serialize with each other and with
 * submit/review status changes:
 * - `pending_review` → 409 `INVALID_STATE` (no edits while under review);
 * - `refused` → back to `draft` (spec §7 lifecycle: "teacher edits");
 * - `published` → the edit goes live immediately (MVP).
 * Uploaded keys are checked with `assertUploadedObject` after the authorship
 * check and before they are saved (C-29).
 */

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = typeof db | Transaction;

/** Course columns of the author's view; shared with the admin review queue (#33). */
export const courseColumns = {
  id: courses.id,
  slug: courses.slug,
  title: courses.title,
  description: courses.description,
  objectives: courses.objectives,
  fieldId: courses.fieldId,
  category: courses.category,
  academicYear: courses.academicYear,
  format: courses.format,
  status: courses.status,
  priceDzd: courses.priceDzd,
  coverKey: courses.coverKey,
  authorId: courses.authorId,
  source: courses.source,
  publishedAt: courses.publishedAt,
  createdAt: courses.createdAt,
  updatedAt: courses.updatedAt,
};

export type CourseRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  objectives: string[];
  fieldId: string;
  category: TeacherCourse['category'];
  academicYear: number | null;
  format: TeacherCourse['format'];
  status: TeacherCourse['status'];
  priceDzd: number;
  coverKey: string | null;
  authorId: string;
  source: 'teacher' | 'youtube_playlist';
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

const moduleColumns = {
  id: modules.id,
  courseId: modules.courseId,
  title: modules.title,
  description: modules.description,
  position: modules.position,
};

const lessonColumns = {
  id: lessons.id,
  moduleId: lessons.moduleId,
  courseId: modules.courseId,
  title: lessons.title,
  description: lessons.description,
  type: lessons.type,
  position: lessons.position,
  durationSec: lessons.durationSec,
  fileKey: lessons.fileKey,
  articleBody: lessons.articleBody,
  externalUrl: lessons.externalUrl,
};

/** Upload purpose of each lesson type that stores a file. */
const FILE_PURPOSE: Partial<Record<LessonType, UploadPurpose>> = {
  video: 'lesson_video',
  slides: 'lesson_file_slides',
  file: 'lesson_file',
};

const SLUG_FALLBACK = 'course';
const SLUG_ATTEMPTS = 5;

function validationError(field: string, message: string): AppError {
  return new AppError('VALIDATION', 400, message, {
    formErrors: [],
    fieldErrors: { [field]: [message] },
  });
}

function isUniqueViolation(error: unknown, constraintPart: string): boolean {
  for (let current: unknown = error; current; current = (current as { cause?: unknown }).cause) {
    const pg = current as { code?: string; constraint_name?: string; constraint?: string };
    if (pg.code === '23505') {
      return (pg.constraint_name ?? pg.constraint ?? '').includes(constraintPart);
    }
  }
  return false;
}

// Authorship and lifecycle.

/** Loads a course its caller authors (404 unknown, 403 another author or an import). */
async function loadOwnedCourse(
  executor: Executor,
  user: SessionUser,
  courseId: string,
  { lock = false } = {},
): Promise<CourseRow> {
  const query = executor.select(courseColumns).from(courses).where(eq(courses.id, courseId));
  const [course] = lock ? await query.for('update') : await query;
  if (!course) throw errors.notFound('Course not found');
  if (course.authorId !== user.id) {
    throw new AppError('FORBIDDEN', 403, 'Only the course author can do this');
  }
  if (course.source !== 'teacher') {
    throw new AppError('FORBIDDEN', 403, 'Imported courses cannot be edited');
  }
  return course;
}

/**
 * Starts an edit inside `tx`: locks the course, refuses it while
 * `pending_review`, moves a `refused` course back to `draft`, and bumps
 * `updated_at`. Returns the course as it was before the edit.
 */
export async function beginEdit(
  tx: Transaction,
  user: SessionUser,
  courseId: string,
): Promise<CourseRow> {
  const course = await loadOwnedCourse(tx, user, courseId, { lock: true });
  if (course.status === 'pending_review') {
    throw errors.invalidState('The course cannot be edited while it is pending review');
  }
  await tx
    .update(courses)
    .set({ updatedAt: new Date(), ...(course.status === 'refused' ? { status: 'draft' } : {}) })
    .where(eq(courses.id, course.id));
  return course;
}

async function assertFieldExists(executor: Executor, fieldId: string): Promise<void> {
  const [field] = await executor
    .select({ id: fields.id })
    .from(fields)
    .where(eq(fields.id, fieldId))
    .limit(1);
  if (!field) throw validationError('fieldId', 'Unknown field');
}

/** Loads a module and checks its course's authorship. */
async function loadOwnedModule(executor: Executor, user: SessionUser, moduleId: string) {
  const [module] = await executor
    .select(moduleColumns)
    .from(modules)
    .where(eq(modules.id, moduleId))
    .limit(1);
  if (!module) throw errors.notFound('Module not found');
  await loadOwnedCourse(executor, user, module.courseId);
  return module;
}

/** Loads a lesson (with its course id) and checks its course's authorship. */
export async function loadOwnedLesson(
  executor: Executor,
  user: SessionUser,
  lessonId: string,
): Promise<TeacherLesson> {
  const [lesson] = await executor
    .select(lessonColumns)
    .from(lessons)
    .innerJoin(modules, eq(modules.id, lessons.moduleId))
    .where(eq(lessons.id, lessonId))
    .limit(1);
  if (!lesson) throw errors.notFound('Lesson not found');
  await loadOwnedCourse(executor, user, lesson.courseId);
  return lesson;
}

// Reading courses.

export async function lessonCounts(
  executor: Executor,
  courseIds: string[],
): Promise<Map<string, number>> {
  if (courseIds.length === 0) return new Map();
  const rows = await executor
    .select({ courseId: modules.courseId, lessons: count(lessons.id) })
    .from(modules)
    .innerJoin(lessons, eq(lessons.moduleId, modules.id))
    .where(inArray(modules.courseId, courseIds))
    .groupBy(modules.courseId);
  return new Map(rows.map((row) => [row.courseId, row.lessons]));
}

/** The latest `course_reviews` row per course. */
export async function latestReviews(
  executor: Executor,
  courseIds: string[],
): Promise<Map<string, CourseReviewSummary>> {
  if (courseIds.length === 0) return new Map();
  const rows = await executor
    .selectDistinctOn([courseReviews.courseId], {
      courseId: courseReviews.courseId,
      decision: courseReviews.decision,
      comment: courseReviews.comment,
      createdAt: courseReviews.createdAt,
    })
    .from(courseReviews)
    .where(inArray(courseReviews.courseId, courseIds))
    .orderBy(courseReviews.courseId, desc(courseReviews.createdAt), desc(courseReviews.id));
  return new Map(
    rows.map((row) => [
      row.courseId,
      { decision: row.decision, comment: row.comment, createdAt: row.createdAt.toISOString() },
    ]),
  );
}

export function toTeacherCourse(
  row: CourseRow,
  lessonCount: number,
  latestReview: CourseReviewSummary | null,
): TeacherCourse {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    objectives: row.objectives ?? [],
    fieldId: row.fieldId,
    category: row.category,
    academicYear: row.academicYear,
    format: row.format,
    status: row.status,
    priceDzd: row.priceDzd,
    coverKey: row.coverKey,
    lessonCount,
    latestReview,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Modules of a course with their lessons, both in display order. */
async function loadModules(executor: Executor, courseId: string): Promise<TeacherModule[]> {
  const moduleRows = await executor
    .select(moduleColumns)
    .from(modules)
    .where(eq(modules.courseId, courseId))
    .orderBy(asc(modules.position), asc(modules.id));
  const lessonRows = await executor
    .select(lessonColumns)
    .from(lessons)
    .innerJoin(modules, eq(modules.id, lessons.moduleId))
    .where(eq(modules.courseId, courseId))
    .orderBy(asc(lessons.position), asc(lessons.id));
  return moduleRows.map((module) => ({
    ...module,
    lessons: lessonRows.filter((lesson) => lesson.moduleId === module.id),
  }));
}

/** The author's view of any course (404 when missing); also the base of the admin detail. */
export async function courseDetail(
  executor: Executor,
  courseId: string,
): Promise<TeacherCourseDetail> {
  const [row] = await executor.select(courseColumns).from(courses).where(eq(courses.id, courseId));
  if (!row) throw errors.notFound('Course not found');
  const moduleList = await loadModules(executor, courseId);
  const reviews = await latestReviews(executor, [courseId]);
  const lessonCount = moduleList.reduce((total, module) => total + module.lessons.length, 0);
  return {
    ...toTeacherCourse(row, lessonCount, reviews.get(courseId) ?? null),
    modules: moduleList,
  };
}

async function moduleWithLessons(executor: Executor, moduleId: string): Promise<TeacherModule> {
  const [module] = await executor
    .select(moduleColumns)
    .from(modules)
    .where(eq(modules.id, moduleId));
  if (!module) throw errors.notFound('Module not found');
  const lessonRows = await executor
    .select(lessonColumns)
    .from(lessons)
    .innerJoin(modules, eq(modules.id, lessons.moduleId))
    .where(eq(lessons.moduleId, moduleId))
    .orderBy(asc(lessons.position), asc(lessons.id));
  return { ...module, lessons: lessonRows };
}

async function lessonById(executor: Executor, lessonId: string): Promise<TeacherLesson> {
  const [lesson] = await executor
    .select(lessonColumns)
    .from(lessons)
    .innerJoin(modules, eq(modules.id, lessons.moduleId))
    .where(eq(lessons.id, lessonId));
  if (!lesson) throw errors.notFound('Lesson not found');
  return lesson;
}

// Courses.

/** GET /teacher/courses: own courses in every status, last updated first, with the latest review. */
export async function listTeacherCourses(user: SessionUser): Promise<TeacherCourseList> {
  const rows = await db
    .select(courseColumns)
    .from(courses)
    .where(and(eq(courses.authorId, user.id), eq(courses.source, 'teacher')))
    .orderBy(desc(courses.updatedAt), desc(courses.id));
  const ids = rows.map((row) => row.id);
  const [counts, reviews] = await Promise.all([lessonCounts(db, ids), latestReviews(db, ids)]);
  return rows.map((row) =>
    toTeacherCourse(row, counts.get(row.id) ?? 0, reviews.get(row.id) ?? null),
  );
}

/** GET /teacher/courses/:id */
export async function getTeacherCourse(
  user: SessionUser,
  courseId: string,
): Promise<TeacherCourseDetail> {
  await loadOwnedCourse(db, user, courseId);
  return courseDetail(db, courseId);
}

/** `semiologie-cardiaque`, then `semiologie-cardiaque-2`, `-3`… for the first free one. */
async function firstFreeSlug(base: string): Promise<string> {
  const rows = await db
    .select({ slug: courses.slug })
    .from(courses)
    // `base` holds only [a-z0-9-], so it has no LIKE wildcards.
    .where(or(eq(courses.slug, base), like(courses.slug, `${base}-%`)));
  const taken = new Set(rows.map((row) => row.slug));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
  }
}

/**
 * POST /teacher/courses: creates a draft with a unique slug from the title
 * (a numeric suffix on collision; a random one if a concurrent create took
 * the same slug).
 */
export async function createTeacherCourse(
  user: SessionUser,
  input: CreateTeacherCourse,
): Promise<TeacherCourseDetail> {
  await assertFieldExists(db, input.fieldId);
  const base = slugify(input.title) || SLUG_FALLBACK;

  for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt++) {
    const slug =
      attempt === 0 ? await firstFreeSlug(base) : `${base}-${randomBytes(3).toString('hex')}`;
    try {
      const [created] = await db
        .insert(courses)
        .values({
          slug,
          title: input.title,
          description: input.description,
          objectives: input.objectives,
          fieldId: input.fieldId,
          category: input.category,
          academicYear: input.academicYear ?? null,
          format: input.format,
          priceDzd: input.priceDzd,
          authorId: user.id,
          source: 'teacher',
          status: 'draft',
        })
        .returning({ id: courses.id });
      return courseDetail(db, created!.id);
    } catch (error) {
      if (!isUniqueViolation(error, 'slug')) throw error;
    }
  }
  throw new Error('createTeacherCourse: no free slug found');
}

/**
 * PATCH /teacher/courses/:id. The category rules are checked on the merged
 * course (400 `VALIDATION`); a new cover key must be an uploaded `cover` for
 * this course (422 `INVALID_UPLOAD`).
 */
export async function updateTeacherCourse(
  user: SessionUser,
  courseId: string,
  input: UpdateTeacherCourse,
): Promise<TeacherCourseDetail> {
  await loadOwnedCourse(db, user, courseId);
  if (input.fieldId !== undefined) await assertFieldExists(db, input.fieldId);
  if (typeof input.coverKey === 'string') {
    await assertUploadedObject(input.coverKey, 'cover', user, { courseId });
  }

  return db.transaction(async (tx) => {
    const current = await beginEdit(tx, user, courseId);
    const merged = {
      category: input.category ?? current.category,
      academicYear: input.academicYear !== undefined ? input.academicYear : current.academicYear,
      priceDzd: input.priceDzd ?? current.priceDzd,
    };
    const [issue] = courseCategoryRuleIssues(merged);
    if (issue) throw validationError(issue.path, issue.message);

    await tx
      .update(courses)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.objectives !== undefined ? { objectives: input.objectives } : {}),
        ...(input.fieldId !== undefined ? { fieldId: input.fieldId } : {}),
        ...(input.format !== undefined ? { format: input.format } : {}),
        ...(input.coverKey !== undefined ? { coverKey: input.coverKey } : {}),
        category: merged.category,
        academicYear: merged.academicYear,
        priceDzd: merged.priceDzd,
      })
      .where(eq(courses.id, courseId));
    return courseDetail(tx, courseId);
  });
}

/** DELETE /teacher/courses/:id: drafts only (409 `INVALID_STATE` otherwise). */
export async function deleteTeacherCourse(user: SessionUser, courseId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const course = await loadOwnedCourse(tx, user, courseId, { lock: true });
    if (course.status !== 'draft') throw errors.invalidState('Only draft courses can be deleted');
    await tx.delete(courses).where(eq(courses.id, courseId));
  });
}

/**
 * PUT /teacher/courses/:id/order: saves the full ordering. The body must list
 * exactly the course's modules and lessons (400 `VALIDATION` otherwise);
 * positions become 0, 1, 2… and lessons may move between modules.
 */
export async function saveCourseOrder(
  user: SessionUser,
  courseId: string,
  order: CourseOrder,
): Promise<TeacherCourseDetail> {
  return db.transaction(async (tx) => {
    await beginEdit(tx, user, courseId);
    const moduleRows = await tx
      .select({ id: modules.id })
      .from(modules)
      .where(eq(modules.courseId, courseId));
    const lessonRows = await tx
      .select({ id: lessons.id })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(eq(modules.courseId, courseId));

    const sameIds = (expected: { id: string }[], given: string[]) => {
      const known = new Set(expected.map((row) => row.id));
      return given.length === known.size && given.every((id) => known.has(id));
    };
    // The contracts schema already rejects repeated ids.
    if (
      !sameIds(
        moduleRows,
        order.modules.map((module) => module.id),
      )
    ) {
      throw validationError('modules', 'List every module of the course exactly once');
    }
    if (
      !sameIds(
        lessonRows,
        order.modules.flatMap((module) => module.lessonIds),
      )
    ) {
      throw validationError('modules', 'List every lesson of the course exactly once');
    }

    for (const [modulePosition, module] of order.modules.entries()) {
      await tx.update(modules).set({ position: modulePosition }).where(eq(modules.id, module.id));
      for (const [lessonPosition, lessonId] of module.lessonIds.entries()) {
        await tx
          .update(lessons)
          .set({ moduleId: module.id, position: lessonPosition })
          .where(eq(lessons.id, lessonId));
      }
    }
    return courseDetail(tx, courseId);
  });
}

// Submitting for review.

/** Statuses a teacher can submit from (spec §7 lifecycle). */
const SUBMITTABLE: readonly TeacherCourse['status'][] = ['draft', 'refused'];

function submitRefused(message: string, issue: CourseSubmitIssue): AppError {
  return new AppError('INVALID_STATE', 409, message, issue);
}

/**
 * Checks the course content is complete, in display order: at least one
 * lesson, a question in every QCM lesson, a file in every video, slides and
 * file lesson, a URL in every link lesson. Article lessons always have a
 * body; teacher courses hold no `youtube` lesson (D-28).
 */
async function assertSubmittable(tx: Transaction, courseId: string): Promise<void> {
  const rows = await tx
    .select({
      id: lessons.id,
      title: lessons.title,
      type: lessons.type,
      fileKey: lessons.fileKey,
      externalUrl: lessons.externalUrl,
    })
    .from(lessons)
    .innerJoin(modules, eq(modules.id, lessons.moduleId))
    .where(eq(modules.courseId, courseId))
    .orderBy(asc(modules.position), asc(modules.id), asc(lessons.position), asc(lessons.id));
  if (rows.length === 0) {
    throw submitRefused('Add at least one lesson before submitting', { reason: 'no_lessons' });
  }

  const qcmIds = rows.filter((row) => row.type === 'qcm').map((row) => row.id);
  const withQuestions = new Set(
    qcmIds.length === 0
      ? []
      : (
          await tx
            .selectDistinct({ lessonId: qcmQuestions.lessonId })
            .from(qcmQuestions)
            .where(inArray(qcmQuestions.lessonId, qcmIds))
        ).map((row) => row.lessonId),
  );

  for (const row of rows) {
    const lesson = { lessonId: row.id, lessonTitle: row.title };
    if (row.type === 'qcm' && !withQuestions.has(row.id)) {
      throw submitRefused(`The QCM lesson "${row.title}" has no question`, {
        reason: 'qcm_without_questions',
        ...lesson,
      });
    }
    if (FILE_PURPOSE[row.type] && !row.fileKey) {
      throw submitRefused(`The lesson "${row.title}" has no uploaded file`, {
        reason: 'missing_file',
        ...lesson,
      });
    }
    if (row.type === 'link' && !row.externalUrl) {
      throw submitRefused(`The link lesson "${row.title}" has no URL`, {
        reason: 'missing_url',
        ...lesson,
      });
    }
  }
}

/**
 * POST /teacher/courses/:id/submit: `draft` or `refused` → `pending_review`
 * (spec §7). Validated teachers only (checked by the route), author only.
 * Locks the course row, so it serializes with every builder edit (which take
 * the same lock in `beginEdit`), then checks the status (409 otherwise) and
 * the content (409 naming the first lesson at fault, `CourseSubmitIssue` in
 * `details`), and moves it with a guarded update (C-23). The course then
 * waits in the admin queue (#33) and edits are refused until a decision.
 */
export async function submitTeacherCourse(
  user: SessionUser,
  courseId: string,
): Promise<TeacherCourseDetail> {
  return db.transaction(async (tx) => {
    const course = await loadOwnedCourse(tx, user, courseId, { lock: true });
    if (!SUBMITTABLE.includes(course.status)) {
      throw errors.invalidState(`A ${course.status} course cannot be submitted`);
    }
    await assertSubmittable(tx, courseId);
    const updated = await tx
      .update(courses)
      .set({ status: 'pending_review', updatedAt: new Date() })
      .where(and(eq(courses.id, courseId), eq(courses.status, course.status)))
      .returning({ id: courses.id });
    if (updated.length === 0) throw errors.invalidState('The course status changed, try again');
    return courseDetail(tx, courseId);
  });
}

// Modules.

/** POST /teacher/courses/:id/modules: adds a module at the end. */
export async function createTeacherModule(
  user: SessionUser,
  courseId: string,
  input: CreateTeacherModule,
): Promise<TeacherModule> {
  return db.transaction(async (tx) => {
    await beginEdit(tx, user, courseId);
    const [last] = await tx
      .select({ position: max(modules.position) })
      .from(modules)
      .where(eq(modules.courseId, courseId));
    const [created] = await tx
      .insert(modules)
      .values({
        courseId,
        title: input.title,
        description: input.description ?? null,
        position: (last?.position ?? -1) + 1,
      })
      .returning(moduleColumns);
    return { ...created!, lessons: [] };
  });
}

/** PATCH /teacher/modules/:id */
export async function updateTeacherModule(
  user: SessionUser,
  moduleId: string,
  input: UpdateTeacherModule,
): Promise<TeacherModule> {
  const module = await loadOwnedModule(db, user, moduleId);
  return db.transaction(async (tx) => {
    await beginEdit(tx, user, module.courseId);
    const updated = await tx
      .update(modules)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
      })
      .where(eq(modules.id, moduleId))
      .returning({ id: modules.id });
    if (updated.length === 0) throw errors.notFound('Module not found');
    return moduleWithLessons(tx, moduleId);
  });
}

/** DELETE /teacher/modules/:id: deletes the module and its lessons. */
export async function deleteTeacherModule(user: SessionUser, moduleId: string): Promise<void> {
  const module = await loadOwnedModule(db, user, moduleId);
  await db.transaction(async (tx) => {
    await beginEdit(tx, user, module.courseId);
    const deleted = await tx
      .delete(modules)
      .where(eq(modules.id, moduleId))
      .returning({ id: modules.id });
    if (deleted.length === 0) throw errors.notFound('Module not found');
  });
}

// Lessons.

async function assertLessonFile(
  user: SessionUser,
  type: LessonType,
  fileKey: string,
  courseId: string,
): Promise<void> {
  const purpose = FILE_PURPOSE[type];
  if (!purpose) throw validationError('fileKey', `A ${type} lesson has no file`);
  await assertUploadedObject(fileKey, purpose, user, { courseId });
}

/** POST /teacher/modules/:id/lessons: adds a lesson at the end of the module. */
export async function createTeacherLesson(
  user: SessionUser,
  moduleId: string,
  input: CreateTeacherLesson,
): Promise<TeacherLesson> {
  const module = await loadOwnedModule(db, user, moduleId);
  const fileKey = 'fileKey' in input ? input.fileKey : undefined;
  if (fileKey !== undefined) await assertLessonFile(user, input.type, fileKey, module.courseId);

  return db.transaction(async (tx) => {
    await beginEdit(tx, user, module.courseId);
    // The module may have been deleted since it was loaded; the course lock prevents it now.
    const stillThere = await tx.$count(modules, eq(modules.id, moduleId));
    if (stillThere === 0) throw errors.notFound('Module not found');
    const [last] = await tx
      .select({ position: max(lessons.position) })
      .from(lessons)
      .where(eq(lessons.moduleId, moduleId));
    const [created] = await tx
      .insert(lessons)
      .values({
        moduleId,
        title: input.title,
        description: input.description ?? null,
        type: input.type,
        position: (last?.position ?? -1) + 1,
        fileKey: fileKey ?? null,
        durationSec: input.type === 'video' ? (input.durationSec ?? null) : null,
        articleBody: input.type === 'article' ? input.articleBody : null,
        externalUrl: input.type === 'link' ? input.externalUrl : null,
      })
      .returning({ id: lessons.id });
    return lessonById(tx, created!.id);
  });
}

/**
 * GET /teacher/lessons/:id: the lesson, plus the full question set with
 * correct answers and explanations for a QCM lesson (`QcmForAuthor`, author
 * only; spec §10). `qcm` is null for other lesson types.
 */
export async function getTeacherLesson(
  user: SessionUser,
  lessonId: string,
): Promise<TeacherLessonDetail> {
  const lesson = await loadOwnedLesson(db, user, lessonId);
  if (lesson.type !== 'qcm') return { ...lesson, qcm: null };
  return { ...lesson, qcm: toQcmForAuthor(await loadQcmQuestions(db, lesson.id)) };
}

/**
 * PATCH /teacher/lessons/:id. Content fields must belong to the lesson's type
 * (400 `VALIDATION`); a new file key must be an upload of the matching
 * purpose for this course (422 `INVALID_UPLOAD`).
 */
export async function updateTeacherLesson(
  user: SessionUser,
  lessonId: string,
  input: UpdateTeacherLesson,
): Promise<TeacherLesson> {
  const lesson = await loadOwnedLesson(db, user, lessonId);
  if (lesson.type === 'youtube') {
    throw new AppError('FORBIDDEN', 403, 'YouTube lessons cannot be edited');
  }
  const allowed: readonly string[] = LESSON_CONTENT_FIELDS[lesson.type];
  for (const field of ['fileKey', 'durationSec', 'articleBody', 'externalUrl'] as const) {
    if (input[field] !== undefined && !allowed.includes(field)) {
      throw validationError(field, `A ${lesson.type} lesson has no ${field}`);
    }
  }
  if (input.fileKey !== undefined) {
    await assertLessonFile(user, lesson.type, input.fileKey, lesson.courseId);
  }

  return db.transaction(async (tx) => {
    await beginEdit(tx, user, lesson.courseId);
    const updated = await tx
      .update(lessons)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.fileKey !== undefined ? { fileKey: input.fileKey } : {}),
        ...(input.durationSec !== undefined ? { durationSec: input.durationSec } : {}),
        ...(input.articleBody !== undefined ? { articleBody: input.articleBody } : {}),
        ...(input.externalUrl !== undefined ? { externalUrl: input.externalUrl } : {}),
      })
      .where(eq(lessons.id, lessonId))
      .returning({ id: lessons.id });
    if (updated.length === 0) throw errors.notFound('Lesson not found');
    return lessonById(tx, lessonId);
  });
}

/** DELETE /teacher/lessons/:id (its progress and QCM attempts go with it). */
export async function deleteTeacherLesson(user: SessionUser, lessonId: string): Promise<void> {
  const lesson = await loadOwnedLesson(db, user, lessonId);
  await db.transaction(async (tx) => {
    await beginEdit(tx, user, lesson.courseId);
    const deleted = await tx
      .delete(lessons)
      .where(eq(lessons.id, lessonId))
      .returning({ id: lessons.id });
    if (deleted.length === 0) throw errors.notFound('Lesson not found');
  });
}
