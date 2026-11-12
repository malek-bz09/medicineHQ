import { adminStatsSchema, apiErrorSchema, type AdminStats } from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import { courses, fields, opportunities, opportunityLabels, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { app } from '../../index';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

// Users sign up through Better Auth (password hashing): allow 30 s per test.
describe.skipIf(!hasTestDatabase)('admin stats (#44)', { timeout: 30_000 }, () => {
  const createdUsers: string[] = [];
  const createdCourses: string[] = [];
  const tag = randomUUID().slice(0, 8);
  let superAdmin: TestUser;
  let teacher: TestUser;

  async function newUser(options: Parameters<typeof createTestUser>[0]): Promise<TestUser> {
    const created = await createTestUser(options);
    createdUsers.push(created.id);
    return created;
  }

  async function getStats(cookie?: string) {
    const response = await app.request('/api/admin/stats', {
      headers: { ...(cookie ? { cookie } : {}), origin: TEST_ORIGIN },
    });
    return { status: response.status, body: (await response.json()) as unknown };
  }

  async function statsOf(cookie: string): Promise<AdminStats> {
    const response = await getStats(cookie);
    expect(response.status).toBe(200);
    expect(response.body).not.toHaveProperty('data');
    return adminStatsSchema.strict().parse(response.body);
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    superAdmin = await newUser({ role: 'super_admin' });
    teacher = await newUser({ role: 'teacher' });
  });

  afterAll(async () => {
    if (createdCourses.length) await db.delete(courses).where(inArray(courses.id, createdCourses));
    if (createdUsers.length) {
      await db.delete(opportunities).where(inArray(opportunities.authorId, createdUsers));
      await db.delete(user).where(inArray(user.id, createdUsers));
    }
  });

  it('rejects a visitor with 401', async () => {
    const response = await getStats();
    expect(response.status).toBe(401);
    expect(apiErrorSchema.parse(response.body).code).toBe('UNAUTHENTICATED');
  });

  it.each(['student', 'teacher'] as const)('rejects a %s with 403 FORBIDDEN', async (role) => {
    const caller = role === 'teacher' ? teacher : await newUser({ role });
    const response = await getStats(caller.cookie);
    expect(response.status).toBe(403);
    expect(apiErrorSchema.parse(response.body).code).toBe('FORBIDDEN');
  });

  it('returns only pendingCourses to an admin with only review_courses', async () => {
    const admin = await newUser({ role: 'admin', permissions: ['review_courses'] });
    const stats = await statsOf(admin.cookie);
    expect(Object.keys(stats)).toEqual(['pendingCourses']);
    expect(stats.pendingCourses).toBeGreaterThanOrEqual(0);
  });

  it('returns only the permitted keys for other permission sets', async () => {
    const accounts = await newUser({ role: 'admin', permissions: ['review_accounts'] });
    expect(Object.keys(await statsOf(accounts.cookie))).toEqual(['pendingAccounts']);

    const two = await newUser({
      role: 'admin',
      permissions: ['review_accounts', 'review_opportunities'],
    });
    expect(Object.keys(await statsOf(two.cookie)).sort()).toEqual([
      'pendingAccounts',
      'pendingOpportunities',
    ]);

    const none = await newUser({ role: 'admin' });
    expect(await statsOf(none.cookie)).toEqual({});
  });

  it('gives the super admin all three counts, matching the queues', async () => {
    const before = await statsOf(superAdmin.cookie);
    expect(Object.keys(before).sort()).toEqual([
      'pendingAccounts',
      'pendingCourses',
      'pendingOpportunities',
    ]);

    // Waiting items: 2 pending accounts, 1 pending course, 2 pending posts.
    // Noise that must not count: a validated student, a pending admin-side
    // account, a draft course, a published post.
    await newUser({ role: 'student', status: 'pending' });
    await newUser({ role: 'teacher', status: 'pending' });
    await newUser({ role: 'student', status: 'validated' });
    await newUser({ role: 'admin', status: 'pending' });

    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    const common = {
      description: '-',
      fieldId: field!.id,
      category: 'theoretical' as const,
      format: 'mixed' as const,
      authorId: teacher.id,
    };
    const inserted = await db
      .insert(courses)
      .values([
        { ...common, slug: `stats-pending-${tag}`, title: 'Pending', status: 'pending_review' },
        { ...common, slug: `stats-draft-${tag}`, title: 'Draft', status: 'draft' },
      ])
      .returning({ id: courses.id });
    createdCourses.push(...inserted.map((row) => row.id));

    const [label] = await db.select({ id: opportunityLabels.id }).from(opportunityLabels).limit(1);
    const post = { authorId: teacher.id, description: '-', labelId: label!.id };
    await db.insert(opportunities).values([
      { ...post, title: 'Pending 1', status: 'pending' },
      { ...post, title: 'Pending 2', status: 'pending' },
      { ...post, title: 'Published', status: 'published', publishedAt: new Date() },
    ]);

    const after = await statsOf(superAdmin.cookie);
    expect(after.pendingAccounts! - before.pendingAccounts!).toBe(2);
    expect(after.pendingCourses! - before.pendingCourses!).toBe(1);
    expect(after.pendingOpportunities! - before.pendingOpportunities!).toBe(2);

    // Each count equals the total of the queue's default listing.
    const totals = await Promise.all(
      ['/admin/accounts', '/admin/courses', '/admin/opportunities'].map(async (path) => {
        const response = await app.request(`/api${path}`, {
          headers: { cookie: superAdmin.cookie, origin: TEST_ORIGIN },
        });
        expect(response.status).toBe(200);
        return ((await response.json()) as { total: number }).total;
      }),
    );
    expect(totals).toEqual([
      after.pendingAccounts,
      after.pendingCourses,
      after.pendingOpportunities,
    ]);
  });
});
