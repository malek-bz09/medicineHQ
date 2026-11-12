import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { beforeAll, describe, expect, it } from 'vitest';
import { db } from '../db/client';
import { courses, fields, user as userTable } from '../db/schema';
import { SYSTEM_TEACHER_ID } from '../db/system-teacher';
import { runSeed } from '../db/seed';
import { app } from '../index';
import { hasTestDatabase } from '../test/db';
import { ageSessions, createTestUser, TEST_ORIGIN, TEST_PASSWORD } from '../test/users';
import type { AppEnv, SessionUser } from '../types';
import { assertFreshAdminSession } from './access';
import { requireAuth } from './require-auth';
import { requireOnboarded } from './require-onboarded';
import { requirePermission } from './require-permission';
import { requireRole } from './require-role';
import { requireValidated } from './require-validated';

// Probe routes mounted on the real app, so the real originCheck, session
// middleware and onError handler run in front of them.
const probe = new Hono<AppEnv>()
  .get('/me', requireAuth, (c) => c.json(c.get('user')))
  .get('/onboarded', requireOnboarded, (c) => c.json({ ok: true }))
  .get('/validated', requireValidated, (c) => c.json({ ok: true }))
  .get('/teacher', requireRole('teacher'), (c) => c.json({ ok: true }))
  .get('/super', requireRole('super_admin'), (c) => c.json({ ok: true }))
  .get('/any-admin', requirePermission(), (c) => c.json({ ok: true }))
  .get('/accounts', requirePermission('review_accounts'), (c) => c.json({ ok: true }))
  .post('/write', (c) => c.json({ ok: true }));
app.route('/api/__access-probe', probe);

const HOUR = 60 * 60 * 1000;

function call(path: string, cookie?: string, init: RequestInit = {}) {
  return app.request(`/api/__access-probe${path}`, {
    ...init,
    headers: { ...(cookie ? { cookie } : {}), ...(init.headers as Record<string, string>) },
  });
}

async function codeOf(response: Response): Promise<string> {
  return ((await response.json()) as { code: string }).code;
}

describe('assertFreshAdminSession', () => {
  const base = { sessionCreatedAt: new Date('2026-11-11T00:00:00Z') } as SessionUser;
  it('accepts a session up to 12 hours old and rejects an older one', () => {
    expect(() => assertFreshAdminSession(base, new Date('2026-11-11T12:00:00Z'))).not.toThrow();
    expect(() => assertFreshAdminSession(base, new Date('2026-11-11T12:00:01Z'))).toThrow();
  });
});

describe('originCheck', () => {
  it('rejects a POST from another origin with 403 FORBIDDEN', async () => {
    const response = await call('/write', undefined, {
      method: 'POST',
      headers: { origin: 'https://evil.example' },
    });
    expect(response.status).toBe(403);
    expect(await codeOf(response)).toBe('FORBIDDEN');
  });

  it('rejects a POST without Origin', async () => {
    expect((await call('/write', undefined, { method: 'POST' })).status).toBe(403);
  });

  it('accepts a POST from WEB_URL and any GET', async () => {
    const post = await call('/write', undefined, {
      method: 'POST',
      headers: { origin: TEST_ORIGIN },
    });
    expect(post.status).toBe(200);
    expect((await app.request('/health')).status).toBe(200);
  });
});

describe.skipIf(!hasTestDatabase)('session and access middleware (spec §4)', () => {
  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
  });

  it('loads role, status, permissions and academic year from the database', async () => {
    const student = await createTestUser({ role: 'student', status: 'pending', academicYear: 3 });
    const response = await call('/me', student.cookie);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      id: student.id,
      role: 'student',
      status: 'pending',
      academicYear: 3,
      permissions: [],
    });
  });

  it('answers 401 UNAUTHENTICATED without a session', async () => {
    const response = await call('/me');
    expect(response.status).toBe(401);
    expect(await codeOf(response)).toBe('UNAUTHENTICATED');
  });

  it('blocks a suspended user with a valid cookie on every route', async () => {
    const user = await createTestUser({ status: 'suspended' });
    for (const path of ['/me', '/write']) {
      const response = await call(path, user.cookie, {
        method: path === '/write' ? 'POST' : 'GET',
        headers: { origin: TEST_ORIGIN },
      });
      expect(response.status).toBe(403);
      expect(await codeOf(response)).toBe('ACCOUNT_SUSPENDED');
    }
    // Public catalogue routes too.
    expect((await app.request('/api/fields', { headers: { cookie: user.cookie } })).status).toBe(
      403,
    );
  });

  it('requires onboarding and validation by status', async () => {
    const incomplete = await createTestUser({ status: 'incomplete' });
    const pending = await createTestUser({ status: 'pending' });
    const refused = await createTestUser({ status: 'refused' });
    const validated = await createTestUser({ status: 'validated' });

    expect(await codeOf(await call('/onboarded', incomplete.cookie))).toBe('ONBOARDING_REQUIRED');
    expect((await call('/onboarded', pending.cookie)).status).toBe(200);
    expect(await codeOf(await call('/validated', pending.cookie))).toBe('ACCOUNT_PENDING');
    expect(await codeOf(await call('/validated', refused.cookie))).toBe('ACCOUNT_REFUSED');
    expect((await call('/validated', validated.cookie)).status).toBe(200);
  });

  it('checks roles', async () => {
    const student = await createTestUser({ role: 'student' });
    const teacher = await createTestUser({ role: 'teacher' });
    expect(await codeOf(await call('/teacher', student.cookie))).toBe('FORBIDDEN');
    expect((await call('/teacher', teacher.cookie)).status).toBe(200);
  });

  it('answers 403 MISSING_PERMISSION to an admin with only review_courses on an accounts route', async () => {
    const admin = await createTestUser({ role: 'admin', permissions: ['review_courses'] });
    const response = await call('/accounts', admin.cookie);
    expect(response.status).toBe(403);
    expect(await codeOf(response)).toBe('MISSING_PERMISSION');
    expect((await call('/any-admin', admin.cookie)).status).toBe(200);
  });

  it('lets an admin with no permissions sign in but reach no queue', async () => {
    const admin = await createTestUser({ role: 'admin' });
    expect((await call('/me', admin.cookie)).status).toBe(200);
    expect(await codeOf(await call('/accounts', admin.cookie))).toBe('MISSING_PERMISSION');
  });

  it('passes the super admin through every permission check', async () => {
    const superAdmin = await createTestUser({ role: 'super_admin' });
    expect((await call('/accounts', superAdmin.cookie)).status).toBe(200);
    expect((await call('/any-admin', superAdmin.cookie)).status).toBe(200);
    expect((await call('/super', superAdmin.cookie)).status).toBe(200);
  });

  it('rejects non-admins on admin routes with 403 FORBIDDEN', async () => {
    const student = await createTestUser({ role: 'student' });
    expect(await codeOf(await call('/accounts', student.cookie))).toBe('FORBIDDEN');
  });

  it('answers 401 to an admin whose session is 13 hours old', async () => {
    const admin = await createTestUser({ role: 'admin', permissions: ['review_accounts'] });
    const superAdmin = await createTestUser({ role: 'super_admin' });
    await ageSessions(admin.id, 13 * HOUR);
    await ageSessions(superAdmin.id, 13 * HOUR);

    const response = await call('/accounts', admin.cookie);
    expect(response.status).toBe(401);
    expect(await codeOf(response)).toBe('UNAUTHENTICATED');
    expect((await call('/super', superAdmin.cookie)).status).toBe(401);
    // Non-admin routes still accept the session.
    expect((await call('/me', admin.cookie)).status).toBe(200);
  });

  it('applies a suspension on the next request', async () => {
    const student = await createTestUser();
    expect((await call('/me', student.cookie)).status).toBe(200);
    await db.update(userTable).set({ status: 'suspended' }).where(eq(userTable.id, student.id));
    expect((await call('/me', student.cookie)).status).toBe(403);
  });
});

describe.skipIf(!hasTestDatabase)('catalogue sees the session user (closes the #11 gap)', () => {
  it('returns YEAR_REQUIRED over HTTP to a Year 2 student on a Year 3 practical course', async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    const slug = `practical-y3-${Date.now()}`;
    await db.insert(courses).values({
      slug,
      title: 'Practical Y3',
      description: '-',
      fieldId: field!.id,
      category: 'practical',
      priceDzd: 1500,
      academicYear: 3,
      format: 'mixed',
      authorId: SYSTEM_TEACHER_ID,
      status: 'published',
      publishedAt: new Date(),
    });

    const year2 = await createTestUser({ academicYear: 2 });
    const year3 = await createTestUser({ academicYear: 3 });
    const detail = async (cookie: string) =>
      (await (await app.request(`/api/courses/${slug}`, { headers: { cookie } })).json()) as {
        canAccess: boolean;
        lockedReason: string | null;
      };

    expect(await detail(year2.cookie)).toMatchObject({
      canAccess: false,
      lockedReason: 'YEAR_REQUIRED',
    });
    // The year rule passes; practical courses are paid, so the paid rule answers (D-27).
    expect(await detail(year3.cookie)).toMatchObject({
      canAccess: false,
      lockedReason: 'PAYMENT_REQUIRED',
    });

    await db.delete(courses).where(eq(courses.slug, slug));
  });
});
