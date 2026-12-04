import {
  adminOpportunityListSchema,
  adminOpportunitySchema,
  apiErrorSchema,
  myOpportunityListSchema,
  myOpportunitySchema,
  opportunityListSchema,
  type AdminOpportunity,
  type MyOpportunity,
} from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import { opportunities, opportunityLabels, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { app } from '../../index';
import { testOutbox, type MailKind } from '../../services/mail';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

const LABEL_SLUG = 'opp-moderation-test';
const WEB_URL = 'http://localhost:3000'; // = WEB_URL in vitest.config.ts

let labelId = '';
const createdUsers: string[] = [];
let moderator: TestUser;
let student: TestUser;

async function newUser(options: Parameters<typeof createTestUser>[0]): Promise<TestUser> {
  const created = await createTestUser(options);
  createdUsers.push(created.id);
  return created;
}

function send(method: string, path: string, cookie?: string, body?: unknown) {
  return app.request(`/api${path}`, {
    method,
    headers: {
      origin: TEST_ORIGIN,
      ...(cookie ? { cookie } : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function errorCode(response: Response): Promise<string> {
  return apiErrorSchema.parse(await response.json()).code;
}

async function submit(author: TestUser, title = 'Stage de cardiologie'): Promise<MyOpportunity> {
  const response = await send('POST', '/opportunities', author.cookie, {
    title,
    description: 'Quatre semaines au CHU, ouvert à tous.',
    labelId,
  });
  expect(response.status).toBe(201);
  return myOpportunitySchema.parse(await response.json());
}

/** Submits from a new validated student (the daily limit is per author). */
async function submitFresh(title: string): Promise<MyOpportunity> {
  return submit(await newUser({ role: 'student' }), title);
}

async function act(
  action: 'publish' | 'refuse' | 'remove',
  id: string,
  body?: unknown,
  cookie = moderator.cookie,
): Promise<Response> {
  return send('POST', `/admin/opportunities/${id}/${action}`, cookie, body);
}

async function actOk(
  action: 'publish' | 'refuse' | 'remove',
  id: string,
  body?: unknown,
): Promise<AdminOpportunity> {
  const response = await act(action, id, body);
  expect(response.status).toBe(200);
  return adminOpportunitySchema.parse(await response.json());
}

async function queue(status?: string, cookie = moderator.cookie) {
  const query = new URLSearchParams({ pageSize: '100', ...(status ? { status } : {}) });
  const response = await send('GET', `/admin/opportunities?${query}`, cookie);
  expect(response.status).toBe(200);
  return adminOpportunityListSchema.parse(await response.json());
}

async function publicIds(): Promise<string[]> {
  const response = await app.request('/api/opportunities?pageSize=100', {
    headers: { cookie: student.cookie },
  });
  expect(response.status).toBe(200);
  return opportunityListSchema.parse(await response.json()).items.map((item) => item.id);
}

async function mine(author: TestUser): Promise<MyOpportunity[]> {
  const response = await send('GET', '/me/opportunities', author.cookie);
  expect(response.status).toBe(200);
  return myOpportunityListSchema.parse(await response.json());
}

async function reviewedBy(id: string): Promise<string | null> {
  const [row] = await db
    .select({ reviewedBy: opportunities.reviewedBy })
    .from(opportunities)
    .where(eq(opportunities.id, id));
  return row?.reviewedBy ?? null;
}

/** Mails to one address, optionally of one kind (sign-up also sends a verification mail). */
function mailsTo(email: string, kind?: MailKind) {
  return testOutbox.filter((message) => message.to === email && (!kind || message.kind === kind));
}

describe.skipIf(!hasTestDatabase)('admin opportunity moderation', () => {
  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    const [label] = await db
      .insert(opportunityLabels)
      .values({ slug: LABEL_SLUG, nameFr: 'Modération', nameAr: 'إشراف' })
      .returning({ id: opportunityLabels.id });
    labelId = label!.id;
    moderator = await newUser({ role: 'admin', permissions: ['review_opportunities'] });
    student = await newUser({ role: 'student' });
  });

  afterAll(async () => {
    // reviewed_by does not cascade: delete the posts before their authors and reviewers.
    if (createdUsers.length) {
      await db.delete(opportunities).where(inArray(opportunities.authorId, createdUsers));
      await db.delete(user).where(inArray(user.id, createdUsers));
    }
    await db.delete(opportunityLabels).where(eq(opportunityLabels.slug, LABEL_SLUG));
  });

  describe('access', () => {
    it('rejects a visitor with 401', async () => {
      const response = await app.request('/api/admin/opportunities');
      expect(response.status).toBe(401);
    });

    it('rejects a student with 403 FORBIDDEN', async () => {
      const response = await send('GET', '/admin/opportunities', student.cookie);
      expect(response.status).toBe(403);
      expect(await errorCode(response)).toBe('FORBIDDEN');
    });

    it('rejects an admin with only review_accounts with 403 MISSING_PERMISSION on every route', async () => {
      const other = await newUser({ role: 'admin', permissions: ['review_accounts'] });
      const post = await submitFresh('Permission check');
      const responses = [
        await send('GET', '/admin/opportunities', other.cookie),
        await send('GET', `/admin/opportunities/${post.id}`, other.cookie),
        await act('publish', post.id, undefined, other.cookie),
        await act('refuse', post.id, { comment: 'no' }, other.cookie),
        await act('remove', post.id, { reason: 'no' }, other.cookie),
      ];
      for (const response of responses) {
        expect(response.status).toBe(403);
        expect(await errorCode(response)).toBe('MISSING_PERMISSION');
      }
      const [row] = await db
        .select({ status: opportunities.status })
        .from(opportunities)
        .where(eq(opportunities.id, post.id));
      expect(row?.status).toBe('pending');
    });

    it('lets the super admin moderate', async () => {
      const cookie = await signIn('super@example.com');

      const list = await send('GET', '/admin/opportunities', cookie);
      expect(list.status).toBe(200);
    });
  });

  describe('queue', () => {
    it('lists pending posts by default, oldest first, with the author for the moderator', async () => {
      const first = await submit(student, 'Queue first');
      const second = await submit(student, 'Queue second');
      // Make the second one older: the queue orders by created_at, not insertion.
      await db
        .update(opportunities)
        .set({ createdAt: new Date(Date.now() - 60 * 60 * 1000) })
        .where(eq(opportunities.id, second.id));

      const list = await queue();
      expect(list.items.every((item) => item.status === 'pending')).toBe(true);
      const ids = list.items.map((item) => item.id);
      expect(ids.indexOf(second.id)).toBeGreaterThanOrEqual(0);
      expect(ids.indexOf(second.id)).toBeLessThan(ids.indexOf(first.id));
      const dates = list.items.map((item) => item.createdAt);
      expect([...dates].sort()).toEqual(dates);

      const item = list.items.find((entry) => entry.id === first.id)!;
      expect(item).toMatchObject({
        title: 'Queue first',
        status: 'pending',
        reviewComment: null,
        publishedAt: null,
        label: { id: labelId, slug: LABEL_SLUG },
        author: { id: student.id, email: student.email, role: 'student', name: 'Test user' },
      });
    });

    it('filters by status and rejects an unknown status with 400', async () => {
      const post = await submitFresh('Filter me');
      await actOk('publish', post.id);
      const published = await queue('published');
      expect(published.items.every((item) => item.status === 'published')).toBe(true);
      expect(published.items.map((item) => item.id)).toContain(post.id);
      expect((await queue()).items.map((item) => item.id)).not.toContain(post.id);

      const bad = await send('GET', '/admin/opportunities?status=archived', moderator.cookie);
      expect(bad.status).toBe(400);
      expect(await errorCode(bad)).toBe('VALIDATION');
    });

    it('returns one post in any status, 404 when missing, 400 on a bad id', async () => {
      const post = await submit(student, 'Single');
      const response = await send('GET', `/admin/opportunities/${post.id}`, moderator.cookie);
      expect(response.status).toBe(200);
      expect(adminOpportunitySchema.parse(await response.json())).toMatchObject({
        id: post.id,
        status: 'pending',
        author: { id: student.id, email: student.email },
      });

      const missing = await send('GET', `/admin/opportunities/${randomUUID()}`, moderator.cookie);
      expect(missing.status).toBe(404);
      expect(await errorCode(missing)).toBe('NOT_FOUND');

      const bad = await send('GET', '/admin/opportunities/not-a-uuid', moderator.cookie);
      expect(bad.status).toBe(400);
    });
  });

  describe('publish', () => {
    it('smoke flow 4: submitted post is not public until published, then the author is emailed', async () => {
      const author = await newUser({ role: 'student' });
      const post = await submit(author, 'Smoke flow four');
      expect(await publicIds()).not.toContain(post.id);

      const before = Date.now();
      const published = await actOk('publish', post.id);
      expect(published).toMatchObject({ id: post.id, status: 'published', reviewComment: null });
      expect(new Date(published.publishedAt!).getTime()).toBeGreaterThanOrEqual(before - 1000);
      expect(await reviewedBy(post.id)).toBe(moderator.id);
      expect(await publicIds()).toContain(post.id);

      const mail = mailsTo(author.email, 'opportunity_published');
      expect(mail).toHaveLength(1);
      expect(mail[0]!.locale).toBe('fr');
      expect(mail[0]!.subject).toContain('Smoke flow four');
      expect(mail[0]!.text).toContain(`${WEB_URL}/fr/opportunities`);
    });

    it('answers 409 INVALID_STATE when publishing twice, without a second email', async () => {
      const author = await newUser({ role: 'student' });
      const post = await submit(author, 'Publish twice');
      await actOk('publish', post.id);
      const again = await act('publish', post.id);
      expect(again.status).toBe(409);
      expect(await errorCode(again)).toBe('INVALID_STATE');
      const mails = mailsTo(author.email, 'opportunity_published');
      expect(mails).toHaveLength(1);
    });

    it('emails an Arabic-locale author in Arabic with the Arabic URL', async () => {
      const arabic = await newUser({ role: 'teacher' });
      await db.update(user).set({ locale: 'ar' }).where(eq(user.id, arabic.id));
      const post = await submit(arabic, 'Arabic author');
      await actOk('publish', post.id);
      const [mail] = mailsTo(arabic.email, 'opportunity_published');
      expect(mail?.locale).toBe('ar');
      expect(mail?.text).toContain(`${WEB_URL}/ar/opportunities`);
    });

    it('answers 404 for a missing post', async () => {
      const response = await act('publish', randomUUID());
      expect(response.status).toBe(404);
    });
  });

  describe('refuse', () => {
    it('requires a non-empty comment', async () => {
      const post = await submitFresh('Needs comment');
      for (const body of [undefined, {}, { comment: '' }, { comment: '   ' }]) {
        const response = await act('refuse', post.id, body);
        expect(response.status).toBe(400);
        expect(await errorCode(response)).toBe('VALIDATION');
      }
    });

    it('refuses with a comment the author sees; editing resubmits it to the queue', async () => {
      const author = await newUser({ role: 'student' });
      const post = await submit(author, 'Refuse me');

      const refused = await actOk('refuse', post.id, { comment: '  Précisez la ville.  ' });
      expect(refused).toMatchObject({
        status: 'refused',
        reviewComment: 'Précisez la ville.',
        publishedAt: null,
      });
      expect(await reviewedBy(post.id)).toBe(moderator.id);
      expect(await publicIds()).not.toContain(post.id);

      const [mail] = mailsTo(author.email, 'opportunity_refused');
      expect(mail?.text).toContain('Précisez la ville.');
      expect(mail?.subject).toContain('Refuse me');

      const own = (await mine(author)).find((item) => item.id === post.id);
      expect(own).toMatchObject({ status: 'refused', reviewComment: 'Précisez la ville.' });
      expect((await queue()).items.map((item) => item.id)).not.toContain(post.id);
      expect((await queue('refused')).items.map((item) => item.id)).toContain(post.id);

      const again = await act('refuse', post.id, { comment: 'Again' });
      expect(again.status).toBe(409);
      expect(await errorCode(again)).toBe('INVALID_STATE');

      const edit = await send('PATCH', `/opportunities/${post.id}`, author.cookie, {
        title: 'Refuse me (Alger)',
      });
      expect(edit.status).toBe(200);
      expect(myOpportunitySchema.parse(await edit.json())).toMatchObject({
        status: 'pending',
        reviewComment: null,
      });
      const back = (await queue()).items.find((item) => item.id === post.id);
      expect(back).toMatchObject({ status: 'pending', title: 'Refuse me (Alger)' });

      expect((await actOk('publish', post.id)).status).toBe('published');
    });

    it('cannot refuse a published post', async () => {
      const post = await submitFresh('Already live');
      await actOk('publish', post.id);
      const response = await act('refuse', post.id, { comment: 'Too late' });
      expect(response.status).toBe(409);
      expect(await errorCode(response)).toBe('INVALID_STATE');
    });
  });

  describe('remove', () => {
    it('requires a non-empty reason', async () => {
      const post = await submitFresh('Needs reason');
      await actOk('publish', post.id);
      for (const body of [undefined, {}, { reason: '' }, { reason: '  ' }]) {
        const response = await act('remove', post.id, body);
        expect(response.status).toBe(400);
        expect(await errorCode(response)).toBe('VALIDATION');
      }
    });

    it('removes a published post: gone from the public list, reason stored, no email', async () => {
      const author = await newUser({ role: 'student' });
      const post = await submit(author, 'Remove me');
      await actOk('publish', post.id);
      expect(await publicIds()).toContain(post.id);
      const mailsBefore = mailsTo(author.email).length;

      const removed = await actOk('remove', post.id, { reason: 'Event cancelled' });
      expect(removed).toMatchObject({ status: 'removed', reviewComment: 'Event cancelled' });
      expect(await reviewedBy(post.id)).toBe(moderator.id);
      expect(await publicIds()).not.toContain(post.id);
      expect(mailsTo(author.email)).toHaveLength(mailsBefore);
      expect((await queue('removed')).items.map((item) => item.id)).toContain(post.id);

      const own = (await mine(author)).find((item) => item.id === post.id);
      expect(own).toMatchObject({ status: 'removed', reviewComment: 'Event cancelled' });

      const again = await act('remove', post.id, { reason: 'Twice' });
      expect(again.status).toBe(409);
    });

    it('cannot remove a pending post', async () => {
      const post = await submitFresh('Still pending');
      const response = await act('remove', post.id, { reason: 'Nope' });
      expect(response.status).toBe(409);
      expect(await errorCode(response)).toBe('INVALID_STATE');
    });
  });
});

/** Signs in an existing user (the seeded super admin) and returns the cookie. */
async function signIn(email: string): Promise<string> {
  const response = await app.request('/api/auth/sign-in/email', {
    method: 'POST',
    headers: {
      origin: TEST_ORIGIN,
      'content-type': 'application/json',
      'x-forwarded-for': `10.39.0.${Math.floor(Math.random() * 250) + 1}`,
    },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  });
  expect(response.status).toBe(200);
  return response.headers.get('set-cookie')!.split(';')[0]!;
}
