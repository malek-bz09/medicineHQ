import {
  apiErrorSchema,
  courseAccessGrantListSchema,
  courseAccessGrantSchema,
  courseDetailSchema,
} from '@mhq/contracts';
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import { courseAccessGrants, courses, enrollments, fields, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { app } from '../../index';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

/**
 * Paid courses (spec §7 Paid courses, D-27): CHECK constraints, admin grant
 * routes and the paid rule on enrollment and the catalogue detail. Lesson
 * routes (#17) reuse the same `assertCourseAccess` + `loadCourseAccessContext`.
 */

const SLUGS = {
  paid: 'grants-paid-practical',
  free: 'grants-free-theoretical',
  checks: 'grants-check',
};

describe.skipIf(!hasTestDatabase)('paid courses and admin access grants', () => {
  const users: TestUser[] = [];
  const ids = { paid: '', free: '', field: '' };
  let author: TestUser;
  let accountsAdmin: TestUser;
  let otherAdmin: TestUser;

  async function newUser(options: Parameters<typeof createTestUser>[0]) {
    const created = await createTestUser(options);
    users.push(created);
    return created;
  }

  async function removeFixtures() {
    // Grants, enrollments and modules cascade from courses and users.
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
    await db.delete(courses).where(inArray(courses.slug, Object.values(SLUGS)));
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    ids.field = field!.id;

    author = await newUser({ role: 'teacher' });
    accountsAdmin = await newUser({ role: 'admin', permissions: ['review_accounts'] });
    otherAdmin = await newUser({ role: 'admin', permissions: ['review_courses'] });

    const common = {
      description: '-',
      fieldId: ids.field,
      format: 'mixed' as const,
      authorId: author.id,
      status: 'published' as const,
      publishedAt: new Date(),
    };
    const [paid, free] = await db
      .insert(courses)
      .values([
        {
          ...common,
          slug: SLUGS.paid,
          title: 'Paid practical',
          category: 'practical',
          academicYear: 3,
          priceDzd: 3000,
        },
        { ...common, slug: SLUGS.free, title: 'Free theoretical', category: 'theoretical' },
      ])
      .returning({ id: courses.id });
    ids.paid = paid!.id;
    ids.free = free!.id;
  });

  afterAll(removeFixtures);

  function send(method: 'GET' | 'POST' | 'DELETE', path: string, cookie?: string, body?: unknown) {
    return app.request(`/api${path}`, {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        ...(method !== 'GET' ? { origin: TEST_ORIGIN } : {}),
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  async function codeOf(response: Response) {
    return apiErrorSchema.parse(await response.json()).code;
  }

  const enrollIn = (courseId: string, cookie: string) =>
    send('POST', `/courses/${courseId}/enroll`, cookie);
  const grant = (accountId: string, body: unknown, cookie = accountsAdmin.cookie) =>
    send('POST', `/admin/accounts/${accountId}/grants`, cookie, body);
  const revoke = (accountId: string, courseId: string, cookie = accountsAdmin.cookie) =>
    send('DELETE', `/admin/accounts/${accountId}/grants/${courseId}`, cookie);
  const listGrants = (accountId: string, cookie = accountsAdmin.cookie) =>
    send('GET', `/admin/accounts/${accountId}/grants`, cookie);

  async function lockedReason(cookie: string) {
    const response = await send('GET', `/courses/${SLUGS.paid}`, cookie);
    return courseDetailSchema.parse(await response.json()).lockedReason;
  }

  describe('CHECK constraints (spec §5)', () => {
    const insert = (values: Partial<typeof courses.$inferInsert>) =>
      db.insert(courses).values({
        slug: SLUGS.checks,
        title: 'Check',
        description: '-',
        fieldId: ids.field,
        category: 'theoretical',
        format: 'mixed',
        authorId: SYSTEM_TEACHER_ID,
        ...values,
      });

    it.each([
      [{ category: 'practical', academicYear: 3, priceDzd: 0 }, 'courses_practical_requires_price'],
      [{ priceDzd: -1 }, 'courses_price_non_negative'],
      [{ source: 'youtube_playlist', priceDzd: 500 }, 'courses_playlist_import_free'],
    ] as const)('rejects %o (%s)', async (values, constraint) => {
      await expect(insert(values)).rejects.toMatchObject({
        cause: expect.objectContaining({ constraint_name: constraint }),
      });
    });

    it('accepts a paid theoretical teacher course and a free import', async () => {
      await insert({ priceDzd: 800 });
      await db.delete(courses).where(eq(courses.slug, SLUGS.checks));
      await insert({ source: 'youtube_playlist', priceDzd: 0 });
      await db.delete(courses).where(eq(courses.slug, SLUGS.checks));
    });
  });

  describe('paid rule on enrollment and the catalogue', () => {
    it('refuses a validated student without a grant, enrolls after a grant, locks again after a revoke', async () => {
      const student = await newUser({ academicYear: 4 });

      const refused = await enrollIn(ids.paid, student.cookie);
      expect(refused.status).toBe(403);
      expect(await codeOf(refused)).toBe('PAYMENT_REQUIRED');
      expect(await lockedReason(student.cookie)).toBe('PAYMENT_REQUIRED');

      const granted = await grant(student.id, { courseId: ids.paid, note: 'Reçu 42' });
      expect(granted.status).toBe(201);
      expect(courseAccessGrantSchema.parse(await granted.json())).toMatchObject({
        course: { id: ids.paid, slug: SLUGS.paid, priceDzd: 3000 },
        note: 'Reçu 42',
        grantedBy: { id: accountsAdmin.id },
      });

      expect((await enrollIn(ids.paid, student.cookie)).status).toBe(200);
      expect(await lockedReason(student.cookie)).toBeNull();

      const revoked = await revoke(student.id, ids.paid);
      expect(revoked.status).toBe(204);
      const again = await enrollIn(ids.paid, student.cookie);
      expect(again.status).toBe(403);
      expect(await codeOf(again)).toBe('PAYMENT_REQUIRED');
      expect(await lockedReason(student.cookie)).toBe('PAYMENT_REQUIRED');
      // Revoking keeps the enrollment row (spec §7).
      expect(
        await db.$count(
          enrollments,
          and(eq(enrollments.userId, student.id), eq(enrollments.courseId, ids.paid)),
        ),
      ).toBe(1);
    });

    it('checks the year rule before the paid rule', async () => {
      const year2 = await newUser({ academicYear: 2 });
      const response = await enrollIn(ids.paid, year2.cookie);
      expect(response.status).toBe(403);
      expect(await codeOf(response)).toBe('YEAR_REQUIRED');
    });

    it('lets the author, admins and the super admin open the paid course without a grant', async () => {
      const superAdmin = await newUser({ role: 'super_admin' });
      for (const viewer of [author, accountsAdmin, superAdmin]) {
        expect((await enrollIn(ids.paid, viewer.cookie)).status).toBe(200);
        expect(await lockedReason(viewer.cookie)).toBeNull();
      }
    });

    it('asks another validated teacher to pay', async () => {
      const teacher = await newUser({ role: 'teacher' });
      const response = await enrollIn(ids.paid, teacher.cookie);
      expect(response.status).toBe(403);
      expect(await codeOf(response)).toBe('PAYMENT_REQUIRED');
    });

    it('lists paid courses with their price', async () => {
      const student = await newUser({ academicYear: 4 });
      const response = await send(
        'GET',
        `/courses?authorId=${author.id}&paid=true`,
        student.cookie,
      );
      const body = (await response.json()) as { items: { slug: string; priceDzd: number }[] };
      expect(body.items.map((c) => [c.slug, c.priceDzd])).toEqual([[SLUGS.paid, 3000]]);
    });
  });

  describe('admin grant routes (review_accounts)', () => {
    it('answers 403 MISSING_PERMISSION to an admin without review_accounts', async () => {
      const student = await newUser({ academicYear: 4 });
      for (const response of [
        await listGrants(student.id, otherAdmin.cookie),
        await grant(student.id, { courseId: ids.paid }, otherAdmin.cookie),
        await revoke(student.id, ids.paid, otherAdmin.cookie),
      ]) {
        expect(response.status).toBe(403);
        expect(await codeOf(response)).toBe('MISSING_PERMISSION');
      }
      expect(await db.$count(courseAccessGrants, eq(courseAccessGrants.userId, student.id))).toBe(
        0,
      );
    });

    it('answers 403 FORBIDDEN to non-admins and 401 to visitors', async () => {
      const student = await newUser({ academicYear: 4 });
      const self = await grant(student.id, { courseId: ids.paid }, student.cookie);
      expect(self.status).toBe(403);
      expect(await codeOf(self)).toBe('FORBIDDEN');
      const anonymous = await send('GET', `/admin/accounts/${student.id}/grants`);
      expect(anonymous.status).toBe(401);
    });

    it('is idempotent: a second grant keeps the first one', async () => {
      const student = await newUser({ academicYear: 4 });
      const first = courseAccessGrantSchema.parse(
        await (await grant(student.id, { courseId: ids.paid, note: 'Reçu 1' })).json(),
      );
      const second = await grant(student.id, { courseId: ids.paid, note: 'Reçu 2' });
      expect(second.status).toBe(200);
      expect(courseAccessGrantSchema.parse(await second.json())).toEqual(first);
      expect(await db.$count(courseAccessGrants, eq(courseAccessGrants.userId, student.id))).toBe(
        1,
      );
    });

    it('answers 409 INVALID_STATE for a free course', async () => {
      const student = await newUser({ academicYear: 4 });
      const response = await grant(student.id, { courseId: ids.free });
      expect(response.status).toBe(409);
      expect(await codeOf(response)).toBe('INVALID_STATE');
    });

    it('answers 404 for a missing account, an admin account, a missing course or grant', async () => {
      const student = await newUser({ academicYear: 4 });
      const missingCourse = '00000000-0000-4000-8000-000000000000';
      for (const response of [
        await listGrants('nobody'),
        await grant('nobody', { courseId: ids.paid }),
        await revoke('nobody', ids.paid),
        await grant(otherAdmin.id, { courseId: ids.paid }),
        await grant(student.id, { courseId: missingCourse }),
        await revoke(student.id, ids.paid),
      ]) {
        expect(response.status).toBe(404);
        expect(await codeOf(response)).toBe('NOT_FOUND');
      }
    });

    it('answers 400 VALIDATION for a malformed course id or note', async () => {
      const student = await newUser({ academicYear: 4 });
      for (const response of [
        await grant(student.id, { courseId: 'not-a-uuid' }),
        await grant(student.id, { courseId: ids.paid, note: '   ' }),
        await revoke(student.id, 'not-a-uuid'),
      ]) {
        expect(response.status).toBe(400);
        expect(await codeOf(response)).toBe('VALIDATION');
      }
    });

    it('lists the grants of an account, and keeps them when the granting admin is deleted', async () => {
      const student = await newUser({ academicYear: 4 });
      const empty = await listGrants(student.id);
      expect(empty.status).toBe(200);
      expect(courseAccessGrantListSchema.parse(await empty.json())).toEqual([]);

      const granter = await newUser({ role: 'admin', permissions: ['review_accounts'] });
      expect((await grant(student.id, { courseId: ids.paid }, granter.cookie)).status).toBe(201);
      let list = courseAccessGrantListSchema.parse(await (await listGrants(student.id)).json());
      expect(list).toEqual([
        expect.objectContaining({
          course: expect.objectContaining({ id: ids.paid }),
          note: null,
          grantedBy: { id: granter.id, name: 'Test user' },
        }),
      ]);

      await db.delete(user).where(eq(user.id, granter.id));
      list = courseAccessGrantListSchema.parse(await (await listGrants(student.id)).json());
      expect(list).toHaveLength(1);
      expect(list[0]!.grantedBy).toBeNull();
      expect((await enrollIn(ids.paid, student.cookie)).status).toBe(200);
    });
  });
});
