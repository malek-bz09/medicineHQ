import { adminMemberListSchema, adminMemberSchema, type Permission } from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import {
  accountReviews,
  adminPermissions,
  session as sessionTable,
  user as userTable,
} from '../../db/schema';
import { runSeed } from '../../db/seed';
import { app } from '../../index';
import { testOutbox, type MailMessage } from '../../services/mail';
import { hasTestDatabase } from '../../test/db';
import {
  ageSessions,
  createTestUser,
  TEST_ORIGIN,
  TEST_PASSWORD,
  type TestUser,
} from '../../test/users';

const HOUR = 60 * 60 * 1000;

// Better Auth rate-limits per client IP (in memory): each auth request uses its own address.
let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `10.42.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`;
}

function request(
  path: string,
  init: { method?: string; body?: unknown; cookie?: string } = {},
): Promise<Response> | Response {
  const headers: Record<string, string> = { origin: TEST_ORIGIN, 'x-forwarded-for': nextIp() };
  if (init.body !== undefined) headers['content-type'] = 'application/json';
  if (init.cookie) headers.cookie = init.cookie;
  return app.request(path.startsWith('http') ? path : `${TEST_ORIGIN}${path}`, {
    method: init.method ?? 'GET',
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

async function codeOf(response: Response): Promise<string> {
  return ((await response.json()) as { code: string }).code;
}

function uniqueEmail(prefix: string): string {
  return `${prefix}-${randomUUID()}@example.com`;
}

function mailsTo(email: string, kind?: MailMessage['kind']): MailMessage[] {
  return testOutbox.filter((m) => m.to === email && (kind === undefined || m.kind === kind));
}

function inviteLink(email: string): URL {
  const [message, ...rest] = mailsTo(email, 'admin_invite');
  if (!message || rest.length > 0) throw new Error(`expected one admin_invite for ${email}`);
  const match = /https?:\/\/\S+/.exec(message.text);
  if (!match) throw new Error('no link in the invite');
  return new URL(match[0]);
}

function signIn(email: string, password: string) {
  return request('/api/auth/sign-in/email', { method: 'POST', body: { email, password } });
}

function sessionCookie(response: Response): string {
  const cookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith('better-auth.session_token='));
  if (!cookie) throw new Error('no session cookie');
  return cookie.split(';')[0]!;
}

/** requirePermission('review_courses') runs before body validation: 403 or 400 tells which. */
function importProbe(cookie: string) {
  return request('/api/admin/courses/import-playlist', { method: 'POST', body: {}, cookie });
}

describe.skipIf(!hasTestDatabase)('super admin: admins and permissions (issue #42)', () => {
  let superAdmin: TestUser;
  const createdEmails: string[] = [];
  const fixtureIds: string[] = [];

  async function createAdmin(permissions: Permission[], email = uniqueEmail('admin')) {
    createdEmails.push(email);
    return request('/api/super/admins', {
      method: 'POST',
      cookie: superAdmin.cookie,
      body: { email, name: 'Nadia K.', permissions },
    });
  }

  async function fixture(options: Parameters<typeof createTestUser>[0]): Promise<TestUser> {
    const created = await createTestUser(options);
    fixtureIds.push(created.id);
    return created;
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    superAdmin = await fixture({ role: 'super_admin' });
  });

  afterAll(async () => {
    // Admins first: their permissions and reviews reference the super admin.
    if (createdEmails.length > 0) {
      await db.delete(userTable).where(inArray(userTable.email, createdEmails));
    }
    await db.delete(userTable).where(inArray(userTable.id, fixtureIds.slice(1)));
    await db.delete(accountReviews).where(eq(accountReviews.reviewedBy, superAdmin.id));
    await db.delete(adminPermissions).where(eq(adminPermissions.grantedBy, superAdmin.id));
    await db.delete(userTable).where(eq(userTable.id, superAdmin.id));
  });

  describe('access', () => {
    it('answers 401 without a session and 403 FORBIDDEN to anyone but the super admin', async () => {
      expect((await request('/api/super/admins')).status).toBe(401);

      const admin = await fixture({
        role: 'admin',
        permissions: ['review_accounts', 'review_courses', 'review_opportunities'],
      });
      const student = await fixture({ role: 'student' });
      const teacher = await fixture({ role: 'teacher' });
      for (const viewer of [admin, student, teacher]) {
        const list = await request('/api/super/admins', { cookie: viewer.cookie });
        expect(list.status).toBe(403);
        expect(await codeOf(list)).toBe('FORBIDDEN');
        const create = await request('/api/super/admins', {
          method: 'POST',
          cookie: viewer.cookie,
          body: { email: uniqueEmail('nope'), name: 'Nope', permissions: [] },
        });
        expect(create.status).toBe(403);
      }
    });

    it('answers 401 to a super admin whose session is older than 12 hours', async () => {
      const oldSuper = await fixture({ role: 'super_admin' });
      await ageSessions(oldSuper.id, 13 * HOUR);
      const response = await request('/api/super/admins', { cookie: oldSuper.cookie });
      expect(response.status).toBe(401);
      expect(await codeOf(response)).toBe('UNAUTHENTICATED');
    });
  });

  describe('create and invite (spec smoke flow 5)', () => {
    it('creates an admin with only review_opportunities who sets a password from the invite and gets 403 elsewhere', async () => {
      const email = uniqueEmail('nadia');
      const response = await createAdmin(['review_opportunities'], email);
      expect(response.status).toBe(201);
      const raw = await response.text();
      expect(raw).not.toMatch(/password|token/i);
      const admin = adminMemberSchema.parse(JSON.parse(raw));
      expect(admin).toMatchObject({
        email,
        name: 'Nadia K.',
        status: 'validated',
        permissions: ['review_opportunities'],
      });

      const [row] = await db
        .select({
          role: userTable.role,
          status: userTable.status,
          emailVerified: userTable.emailVerified,
        })
        .from(userTable)
        .where(eq(userTable.id, admin.id));
      expect(row).toEqual({ role: 'admin', status: 'validated', emailVerified: true });
      const grants = await db
        .select({ permission: adminPermissions.permission, grantedBy: adminPermissions.grantedBy })
        .from(adminPermissions)
        .where(eq(adminPermissions.userId, admin.id));
      expect(grants).toEqual([{ permission: 'review_opportunities', grantedBy: superAdmin.id }]);

      // Only the invite: no verification email, no generic reset email.
      expect(mailsTo(email).map((m) => m.kind)).toEqual(['admin_invite']);
      const [invite] = mailsTo(email, 'admin_invite');
      expect(invite!.locale).toBe('fr');

      // The invite link is a standard Better Auth reset link.
      const link = inviteLink(email);
      const token = link.pathname.split('/').at(-1)!;
      expect(link.origin).toBe(TEST_ORIGIN);
      expect(link.pathname).toBe(`/api/auth/reset-password/${token}`);

      const callback = await request(link.href);
      expect(callback.status).toBe(302);
      expect(new URL(callback.headers.get('location')!, TEST_ORIGIN).pathname).toBe(
        '/fr/reset-password',
      );

      // No password works before the reset.
      expect((await signIn(email, TEST_PASSWORD)).status).toBe(401);

      const newPassword = 'fake-admin-password-1';
      const reset = await request('/api/auth/reset-password', {
        method: 'POST',
        body: { token, newPassword },
      });
      expect(reset.status).toBe(200);

      const signedIn = await signIn(email, newPassword);
      expect(signedIn.status).toBe(200);
      const cookie = sessionCookie(signedIn);

      const me = await request('/api/me', { cookie });
      expect(me.status).toBe(200);
      expect(await me.json()).toMatchObject({
        role: 'admin',
        permissions: ['review_opportunities'],
      });

      const probe = await importProbe(cookie);
      expect(probe.status).toBe(403);
      expect(await codeOf(probe)).toBe('MISSING_PERMISSION');
      expect((await request('/api/super/admins', { cookie })).status).toBe(403);
    });

    it('creates an admin with no permissions who can sign in but reach no queue', async () => {
      const email = uniqueEmail('empty');
      const response = await createAdmin([], email);
      expect(response.status).toBe(201);
      expect(adminMemberSchema.parse(await response.json()).permissions).toEqual([]);

      const token = inviteLink(email).pathname.split('/').at(-1)!;
      const newPassword = 'fake-admin-password-2';
      await request('/api/auth/reset-password', { method: 'POST', body: { token, newPassword } });
      const cookie = sessionCookie(await signIn(email, newPassword));

      expect((await request('/api/me', { cookie })).status).toBe(200);
      expect(await codeOf(await importProbe(cookie))).toBe('MISSING_PERMISSION');
    });

    it('answers 409 INVALID_STATE when the email is already used, whatever its case', async () => {
      const student = await fixture({ role: 'student' });
      const before = testOutbox.length;
      for (const email of [student.email, student.email.toUpperCase()]) {
        const response = await request('/api/super/admins', {
          method: 'POST',
          cookie: superAdmin.cookie,
          body: { email, name: 'Dup', permissions: ['review_accounts'] },
        });
        expect(response.status).toBe(409);
        expect(await codeOf(response)).toBe('INVALID_STATE');
      }
      expect(testOutbox.length).toBe(before);
      const [row] = await db
        .select({ role: userTable.role })
        .from(userTable)
        .where(eq(userTable.id, student.id));
      expect(row!.role).toBe('student');
    });

    it('answers 400 VALIDATION to an unknown permission or a bad email', async () => {
      for (const body of [
        { email: uniqueEmail('bad'), name: 'Bad', permissions: ['manage_admins'] },
        { email: 'not-an-email', name: 'Bad', permissions: [] },
        { email: uniqueEmail('bad'), name: '', permissions: [] },
      ]) {
        const response = await request('/api/super/admins', {
          method: 'POST',
          cookie: superAdmin.cookie,
          body,
        });
        expect(response.status).toBe(400);
        expect(await codeOf(response)).toBe('VALIDATION');
      }
    });
  });

  describe('list', () => {
    it('lists admins only, newest first, with their permissions', async () => {
      const first = adminMemberSchema.parse(await (await createAdmin(['review_courses'])).json());
      const second = adminMemberSchema.parse(
        await (await createAdmin(['review_accounts', 'review_opportunities'])).json(),
      );

      const response = await request('/api/super/admins', { cookie: superAdmin.cookie });
      expect(response.status).toBe(200);
      const list = adminMemberListSchema.parse(await response.json());

      const ids = list.map((a) => a.id);
      expect(ids.indexOf(second.id)).toBeLessThan(ids.indexOf(first.id));
      expect(ids.indexOf(first.id)).toBeGreaterThanOrEqual(0);
      expect(ids).not.toContain(superAdmin.id);
      expect(list.find((a) => a.id === second.id)!.permissions).toEqual([
        'review_accounts',
        'review_opportunities',
      ]);

      const roles = await db
        .select({ role: userTable.role })
        .from(userTable)
        .where(inArray(userTable.id, ids));
      expect(new Set(roles.map((r) => r.role))).toEqual(new Set(['admin']));
    });
  });

  describe('replace permissions', () => {
    it('replaces the set, records granted_by and applies on the next request', async () => {
      const admin = await fixture({ role: 'admin', permissions: ['review_courses'] });
      // review_courses passes the permission check, then the empty body fails validation.
      expect(await codeOf(await importProbe(admin.cookie))).toBe('VALIDATION');

      const response = await request(`/api/super/admins/${admin.id}/permissions`, {
        method: 'PUT',
        cookie: superAdmin.cookie,
        body: { permissions: ['review_opportunities', 'review_accounts'] },
      });
      expect(response.status).toBe(200);
      expect(adminMemberSchema.parse(await response.json()).permissions).toEqual([
        'review_accounts',
        'review_opportunities',
      ]);

      const grants = await db
        .select({ permission: adminPermissions.permission, grantedBy: adminPermissions.grantedBy })
        .from(adminPermissions)
        .where(eq(adminPermissions.userId, admin.id));
      expect(grants).toHaveLength(2);
      expect(grants.every((g) => g.grantedBy === superAdmin.id)).toBe(true);

      expect(await codeOf(await importProbe(admin.cookie))).toBe('MISSING_PERMISSION');
      const me = await request('/api/me', { cookie: admin.cookie });
      expect(((await me.json()) as { permissions: Permission[] }).permissions.sort()).toEqual([
        'review_accounts',
        'review_opportunities',
      ]);

      const cleared = await request(`/api/super/admins/${admin.id}/permissions`, {
        method: 'PUT',
        cookie: superAdmin.cookie,
        body: { permissions: [] },
      });
      expect(cleared.status).toBe(200);
      expect(adminMemberSchema.parse(await cleared.json()).permissions).toEqual([]);
    });
  });

  describe('deactivate', () => {
    it('suspends the admin, deletes their sessions and records the decision', async () => {
      const admin = await fixture({ role: 'admin', permissions: ['review_courses'] });
      expect((await request('/api/me', { cookie: admin.cookie })).status).toBe(200);

      const response = await request(`/api/super/admins/${admin.id}/deactivate`, {
        method: 'POST',
        cookie: superAdmin.cookie,
      });
      expect(response.status).toBe(200);
      expect(adminMemberSchema.parse(await response.json()).status).toBe('suspended');

      const sessions = await db
        .select({ id: sessionTable.id })
        .from(sessionTable)
        .where(eq(sessionTable.userId, admin.id));
      expect(sessions).toEqual([]);
      const reviews = await db
        .select({ decision: accountReviews.decision })
        .from(accountReviews)
        .where(
          and(eq(accountReviews.userId, admin.id), eq(accountReviews.reviewedBy, superAdmin.id)),
        );
      expect(reviews).toEqual([{ decision: 'suspended' }]);

      // The old cookie no longer has a session: admin routes answer 401.
      const old = await importProbe(admin.cookie);
      expect(old.status).toBe(401);
      expect(await codeOf(old)).toBe('UNAUTHENTICATED');

      // Signing in again gives a session that every route refuses with 403.
      const again = await signIn(admin.email, TEST_PASSWORD);
      expect(again.status).toBe(200);
      for (const path of ['/api/me', '/api/fields']) {
        const blocked = await request(path, { cookie: sessionCookie(again) });
        expect(blocked.status).toBe(403);
        expect(await codeOf(blocked)).toBe('ACCOUNT_SUSPENDED');
      }

      const twice = await request(`/api/super/admins/${admin.id}/deactivate`, {
        method: 'POST',
        cookie: superAdmin.cookie,
      });
      expect(twice.status).toBe(409);
      expect(await codeOf(twice)).toBe('INVALID_STATE');
    });
  });

  describe('targets', () => {
    it('answers 404 for the super admin, a student, a teacher or an unknown id', async () => {
      const student = await fixture({ role: 'student' });
      const teacher = await fixture({ role: 'teacher' });
      for (const id of [superAdmin.id, student.id, teacher.id, 'no-such-user']) {
        const put = await request(`/api/super/admins/${id}/permissions`, {
          method: 'PUT',
          cookie: superAdmin.cookie,
          body: { permissions: ['review_accounts'] },
        });
        expect(put.status).toBe(404);
        expect(await codeOf(put)).toBe('NOT_FOUND');
        const deactivate = await request(`/api/super/admins/${id}/deactivate`, {
          method: 'POST',
          cookie: superAdmin.cookie,
        });
        expect(deactivate.status).toBe(404);
      }

      const [row] = await db
        .select({ status: userTable.status })
        .from(userTable)
        .where(eq(userTable.id, student.id));
      expect(row!.status).toBe('validated');
      const grants = await db
        .select({ permission: adminPermissions.permission })
        .from(adminPermissions)
        .where(inArray(adminPermissions.userId, [student.id, teacher.id, superAdmin.id]));
      expect(grants).toEqual([]);
    });
  });
});
