import {
  apiErrorSchema,
  continueLearningSchema,
  enrollmentListSchema,
  enrollmentResultSchema,
} from '@mhq/contracts';
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import {
  courseAccessGrants,
  courses,
  enrollments,
  fields,
  lessonProgress,
  lessons,
  modules,
  user,
} from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { assertCourseAccess } from '../../domain/course-access';
import { AppError } from '../../errors';
import { app } from '../../index';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';
import { computeProgress, getEnrollableCourse, touchEnrollment } from './service';

describe('assertCourseAccess', () => {
  // Practical courses are always paid (D-27): the year-rule cases pass a grant.
  const practical3 = { category: 'practical' as const, academicYear: 3, priceDzd: 2500 };
  const granted = { isAuthor: false, hasGrant: true };
  const student = (academicYear: number | null) => ({
    role: 'student' as const,
    status: 'validated' as const,
    academicYear,
  });

  function errorOf(fn: () => void): { code: string; statusCode: number } | null {
    try {
      fn();
      return null;
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      return { code: error.code, statusCode: error.statusCode };
    }
  }

  it('maps every locked reason to its error', () => {
    expect(errorOf(() => assertCourseAccess(null, practical3))).toEqual({
      code: 'UNAUTHENTICATED',
      statusCode: 401,
    });
    expect(
      errorOf(() => assertCourseAccess({ ...student(3), status: 'incomplete' }, practical3)),
    ).toEqual({ code: 'ONBOARDING_REQUIRED', statusCode: 403 });
    expect(errorOf(() => assertCourseAccess(student(2), practical3, granted))).toEqual({
      code: 'YEAR_REQUIRED',
      statusCode: 403,
    });
    expect(
      errorOf(() => assertCourseAccess({ ...student(3), status: 'pending' }, practical3)),
    ).toEqual({ code: 'ACCOUNT_PENDING', statusCode: 403 });
    expect(
      errorOf(() => assertCourseAccess({ ...student(3), status: 'refused' }, practical3)),
    ).toEqual({ code: 'ACCOUNT_REFUSED', statusCode: 403 });
    expect(
      errorOf(() => assertCourseAccess({ ...student(3), status: 'suspended' }, practical3)),
    ).toEqual({ code: 'FORBIDDEN', statusCode: 403 });
    expect(errorOf(() => assertCourseAccess(student(3), practical3))).toEqual({
      code: 'PAYMENT_REQUIRED',
      statusCode: 403,
    });
  });

  it('passes allowed viewers', () => {
    expect(errorOf(() => assertCourseAccess(student(3), practical3, granted))).toBeNull();
    expect(
      errorOf(() =>
        assertCourseAccess({ role: 'admin', status: 'validated', academicYear: null }, practical3),
      ),
    ).toBeNull();
    // Validated teachers learn and bypass the year rule (D-26).
    expect(
      errorOf(() =>
        assertCourseAccess(
          { role: 'teacher', status: 'validated', academicYear: null },
          practical3,
          granted,
        ),
      ),
    ).toBeNull();
  });
});

describe('computeProgress', () => {
  it('rounds to an integer percent and is 0 for a course without lessons', () => {
    expect(computeProgress(0, 0)).toEqual({ completedLessons: 0, totalLessons: 0, percent: 0 });
    expect(computeProgress(1, 3)).toEqual({ completedLessons: 1, totalLessons: 3, percent: 33 });
    expect(computeProgress(2, 2).percent).toBe(100);
  });
});

const SLUGS = {
  practical: 'learning-practical-y3',
  theoretical: 'learning-theoretical',
  empty: 'learning-empty',
  draft: 'learning-draft',
};

describe.skipIf(!hasTestDatabase)('learning: enrollment, My learning, Continue learning', () => {
  const ids = { practical: '', theoretical: '', empty: '', draft: '' };
  // Theoretical course lessons in curriculum order: module 0 [l0, l1], module 1 [l2].
  const theoreticalLessons: string[] = [];
  let practicalLesson = '';
  const users: TestUser[] = [];

  async function newUser(options: Parameters<typeof createTestUser>[0]) {
    const created = await createTestUser(options);
    users.push(created);
    return created;
  }

  async function insertCourse(
    slug: string,
    values: { category: 'theoretical' | 'practical'; academicYear: number | null },
    status: 'published' | 'draft' = 'published',
  ) {
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    const [course] = await db
      .insert(courses)
      .values({
        slug,
        title: `Title ${slug}`,
        description: '-',
        fieldId: field!.id,
        ...values,
        // Practical courses must be paid (CHECK courses_practical_requires_price).
        priceDzd: values.category === 'practical' ? 2500 : 0,
        format: 'mixed',
        authorId: SYSTEM_TEACHER_ID,
        status,
        publishedAt: status === 'published' ? new Date() : null,
      })
      .returning({ id: courses.id });
    return course!.id;
  }

  async function insertModule(courseId: string, position: number, lessonTitles: string[]) {
    const [module] = await db
      .insert(modules)
      .values({ courseId, title: `Module ${position}`, position })
      .returning({ id: modules.id });
    const rows = await db
      .insert(lessons)
      .values(
        lessonTitles.map((title, index) => ({
          moduleId: module!.id,
          title,
          type: 'article' as const,
          position: index,
          articleBody: 'Body',
        })),
      )
      .returning({ id: lessons.id, position: lessons.position });
    return rows.sort((a, b) => a.position - b.position).map((row) => row.id);
  }

  async function removeFixtures() {
    // Modules, lessons, enrollments and lesson progress cascade from courses and users.
    await db.delete(courses).where(inArray(courses.slug, Object.values(SLUGS)));
    if (users.length > 0) {
      await db.delete(user).where(
        inArray(
          user.id,
          users.map((u) => u.id),
        ),
      );
    }
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    await removeFixtures();
    ids.practical = await insertCourse(SLUGS.practical, { category: 'practical', academicYear: 3 });
    ids.theoretical = await insertCourse(SLUGS.theoretical, {
      category: 'theoretical',
      academicYear: null,
    });
    ids.empty = await insertCourse(SLUGS.empty, { category: 'theoretical', academicYear: null });
    ids.draft = await insertCourse(
      SLUGS.draft,
      { category: 'theoretical', academicYear: null },
      'draft',
    );
    // Module positions inserted out of order to check the curriculum ordering.
    const second = await insertModule(ids.theoretical, 1, ['Lesson C']);
    const first = await insertModule(ids.theoretical, 0, ['Lesson A', 'Lesson B']);
    theoreticalLessons.push(...first, ...second);
    practicalLesson = (await insertModule(ids.practical, 0, ['Practical lesson']))[0]!;
  });

  afterAll(removeFixtures);

  function send(method: 'GET' | 'POST', path: string, cookie?: string) {
    return app.request(`/api${path}`, {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        ...(method === 'POST' ? { origin: TEST_ORIGIN } : {}),
      },
    });
  }

  const enrollIn = (courseId: string, cookie?: string) =>
    send('POST', `/courses/${courseId}/enroll`, cookie);

  /** An admin grant for the paid practical course (D-27). */
  async function grantAccess(userId: string, courseId: string) {
    await db.insert(courseAccessGrants).values({ userId, courseId }).onConflictDoNothing();
  }

  async function codeOf(response: Response) {
    return apiErrorSchema.parse(await response.json()).code;
  }

  async function enrollmentCount(userId: string, courseId: string) {
    return db.$count(
      enrollments,
      and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId)),
    );
  }

  describe('POST /courses/:id/enroll', () => {
    it('answers 403 YEAR_REQUIRED to a Year 2 student on a Year 3 practical course', async () => {
      const year2 = await newUser({ academicYear: 2 });
      const response = await enrollIn(ids.practical, year2.cookie);
      expect(response.status).toBe(403);
      expect(await codeOf(response)).toBe('YEAR_REQUIRED');
      expect(await enrollmentCount(year2.id, ids.practical)).toBe(0);
    });

    it('enrolls Year 3 and Year 5 students in the Year 3 practical course', async () => {
      for (const academicYear of [3, 5]) {
        const student = await newUser({ academicYear });
        await grantAccess(student.id, ids.practical);
        const response = await enrollIn(ids.practical, student.cookie);
        expect(response.status).toBe(200);
        const body = enrollmentResultSchema.parse(await response.json());
        expect(body.courseId).toBe(ids.practical);
        expect(await enrollmentCount(student.id, ids.practical)).toBe(1);
      }
    });

    it('enrolls a validated student in a theoretical course whatever their year', async () => {
      const student = await newUser({ academicYear: 1 });
      expect((await enrollIn(ids.theoretical, student.cookie)).status).toBe(200);
    });

    it('refuses pending and refused students, even on a theoretical course (D-25)', async () => {
      for (const [status, code] of [
        ['pending', 'ACCOUNT_PENDING'],
        ['refused', 'ACCOUNT_REFUSED'],
      ] as const) {
        const student = await newUser({ academicYear: 7, status });
        const response = await enrollIn(ids.theoretical, student.cookie);
        expect(response.status).toBe(403);
        expect(await codeOf(response)).toBe(code);
        expect(await enrollmentCount(student.id, ids.theoretical)).toBe(0);
      }
    });

    it('lets an admin and the super admin enroll in any course, year rule bypassed', async () => {
      const admin = await newUser({ role: 'admin' });
      const superAdmin = await newUser({ role: 'super_admin' });
      for (const viewer of [admin, superAdmin]) {
        expect((await enrollIn(ids.practical, viewer.cookie)).status).toBe(200);
        expect((await enrollIn(ids.theoretical, viewer.cookie)).status).toBe(200);
      }
    });

    it('keeps exactly one enrollment and the original enrolledAt on a second enroll', async () => {
      const student = await newUser({ academicYear: 4 });
      const first = enrollmentResultSchema.parse(
        await (await enrollIn(ids.theoretical, student.cookie)).json(),
      );
      const second = await enrollIn(ids.theoretical, student.cookie);
      expect(second.status).toBe(200);
      expect(enrollmentResultSchema.parse(await second.json())).toEqual(first);
      expect(await enrollmentCount(student.id, ids.theoretical)).toBe(1);
    });

    it('enrolls a validated teacher in any course, year rule bypassed (D-26)', async () => {
      const teacher = await newUser({ role: 'teacher' });
      await grantAccess(teacher.id, ids.practical);
      expect((await enrollIn(ids.practical, teacher.cookie)).status).toBe(200);
      expect((await enrollIn(ids.theoretical, teacher.cookie)).status).toBe(200);
    });

    it('answers 403 ACCOUNT_PENDING to a pending teacher', async () => {
      const teacher = await newUser({ role: 'teacher', status: 'pending' });
      const response = await enrollIn(ids.theoretical, teacher.cookie);
      expect(response.status).toBe(403);
      expect(await codeOf(response)).toBe('ACCOUNT_PENDING');
    });

    it('answers 401 without a session and 403 ONBOARDING_REQUIRED to an incomplete student', async () => {
      const anonymous = await enrollIn(ids.theoretical);
      expect(anonymous.status).toBe(401);
      expect(await codeOf(anonymous)).toBe('UNAUTHENTICATED');

      const incomplete = await newUser({ status: 'incomplete' });
      const response = await enrollIn(ids.theoretical, incomplete.cookie);
      expect(response.status).toBe(403);
      expect(await codeOf(response)).toBe('ONBOARDING_REQUIRED');
    });

    it('answers 404 for a draft or missing course and 400 for a malformed id', async () => {
      const admin = await newUser({ role: 'admin' });
      const draft = await enrollIn(ids.draft, admin.cookie);
      expect(draft.status).toBe(404);
      expect(await codeOf(draft)).toBe('NOT_FOUND');
      const missing = await enrollIn('00000000-0000-4000-8000-000000000000', admin.cookie);
      expect(missing.status).toBe(404);
      const malformed = await enrollIn('not-a-uuid', admin.cookie);
      expect(malformed.status).toBe(400);
      expect(await codeOf(malformed)).toBe('VALIDATION');
    });
  });

  describe('GET /me/enrollments and GET /me/continue', () => {
    it('are served under /api, not shadowed by the /api/me sub-app, and require onboarding', async () => {
      for (const path of ['/me/enrollments', '/me/continue']) {
        const anonymous = await send('GET', path);
        expect(anonymous.status).toBe(401);
        expect(await codeOf(anonymous)).toBe('UNAUTHENTICATED');
      }
      const incomplete = await newUser({ status: 'incomplete' });
      for (const path of ['/me/enrollments', '/me/continue']) {
        const response = await send('GET', path, incomplete.cookie);
        expect(response.status).toBe(403);
        expect(await codeOf(response)).toBe('ONBOARDING_REQUIRED');
      }
    });

    it('returns an empty list and null for a student with no enrollment', async () => {
      const student = await newUser({ academicYear: 1 });
      const list = await send('GET', '/me/enrollments', student.cookie);
      expect(list.status).toBe(200);
      expect(enrollmentListSchema.parse(await list.json())).toEqual([]);
      const resume = await send('GET', '/me/continue', student.cookie);
      expect(resume.status).toBe(200);
      expect(await resume.json()).toBeNull();
    });

    it('lists courses with computed progress, newest access first, and resumes the right lesson', async () => {
      const student = await newUser({ academicYear: 3 });
      await enrollIn(ids.empty, student.cookie);
      await enrollIn(ids.theoretical, student.cookie);

      // Right after enrolling: 0 %, and continue returns the first lesson in curriculum order.
      let list = enrollmentListSchema.parse(
        await (await send('GET', '/me/enrollments', student.cookie)).json(),
      );
      expect(list.map((e) => e.course.slug)).toEqual([SLUGS.theoretical, SLUGS.empty]);
      expect(list[0]!.progress).toEqual({ completedLessons: 0, totalLessons: 3, percent: 0 });
      expect(list[1]!.progress).toEqual({ completedLessons: 0, totalLessons: 0, percent: 0 });

      let resume = continueLearningSchema.parse(
        await (await send('GET', '/me/continue', student.cookie)).json(),
      );
      expect(resume).toEqual({
        courseSlug: SLUGS.theoretical,
        courseTitle: `Title ${SLUGS.theoretical}`,
        lessonId: theoreticalLessons[0],
        lessonTitle: 'Lesson A',
      });

      // Completed lessons count; an in-progress row (no completed_at) does not.
      await db.insert(lessonProgress).values([
        { userId: student.id, lessonId: theoreticalLessons[0]!, completedAt: new Date() },
        { userId: student.id, lessonId: theoreticalLessons[1]!, positionSec: 30 },
      ]);
      list = enrollmentListSchema.parse(
        await (await send('GET', '/me/enrollments', student.cookie)).json(),
      );
      expect(list[0]!.progress).toEqual({ completedLessons: 1, totalLessons: 3, percent: 33 });

      // No last lesson yet: first unfinished one.
      resume = continueLearningSchema.parse(
        await (await send('GET', '/me/continue', student.cookie)).json(),
      );
      expect(resume?.lessonId).toBe(theoreticalLessons[1]);

      // A progress write elsewhere moves that course to the top and sets the lesson to resume.
      await grantAccess(student.id, ids.practical);
      expect((await enrollIn(ids.practical, student.cookie)).status).toBe(200);
      await db.transaction((tx) => touchEnrollment(tx, student.id, ids.practical, practicalLesson));
      list = enrollmentListSchema.parse(
        await (await send('GET', '/me/enrollments', student.cookie)).json(),
      );
      expect(list[0]!.course.slug).toBe(SLUGS.practical);
      resume = continueLearningSchema.parse(
        await (await send('GET', '/me/continue', student.cookie)).json(),
      );
      expect(resume).toMatchObject({ courseSlug: SLUGS.practical, lessonId: practicalLesson });

      // last_lesson_id wins over the first unfinished lesson.
      await touchEnrollment(db, student.id, ids.theoretical, theoreticalLessons[2]!);
      resume = continueLearningSchema.parse(
        await (await send('GET', '/me/continue', student.cookie)).json(),
      );
      expect(resume).toMatchObject({
        courseSlug: SLUGS.theoretical,
        lessonId: theoreticalLessons[2],
        lessonTitle: 'Lesson C',
      });
    });

    it('returns null when the latest course has every lesson completed and no last lesson', async () => {
      const student = await newUser({ academicYear: 3 });
      await grantAccess(student.id, ids.practical);
      expect((await enrollIn(ids.practical, student.cookie)).status).toBe(200);
      await db
        .insert(lessonProgress)
        .values({ userId: student.id, lessonId: practicalLesson, completedAt: new Date() });
      const list = enrollmentListSchema.parse(
        await (await send('GET', '/me/enrollments', student.cookie)).json(),
      );
      expect(list[0]!.progress.percent).toBe(100);
      expect(await (await send('GET', '/me/continue', student.cookie)).json()).toBeNull();
    });

    it('hides enrollments in courses that are no longer published', async () => {
      const student = await newUser({ academicYear: 3 });
      await enrollIn(ids.empty, student.cookie);
      await db.update(courses).set({ status: 'draft' }).where(eq(courses.id, ids.empty));
      try {
        const list = enrollmentListSchema.parse(
          await (await send('GET', '/me/enrollments', student.cookie)).json(),
        );
        expect(list).toEqual([]);
        expect(await (await send('GET', '/me/continue', student.cookie)).json()).toBeNull();
      } finally {
        await db.update(courses).set({ status: 'published' }).where(eq(courses.id, ids.empty));
      }
    });
  });

  describe('getEnrollableCourse', () => {
    it('returns the access fields of a published course and 404 otherwise', async () => {
      expect(await getEnrollableCourse(ids.practical)).toEqual({
        id: ids.practical,
        category: 'practical',
        academicYear: 3,
        priceDzd: 2500,
        authorId: SYSTEM_TEACHER_ID,
      });
      await expect(getEnrollableCourse(ids.draft)).rejects.toMatchObject({
        code: 'NOT_FOUND',
        statusCode: 404,
      });
    });
  });
});
