import {
  apiErrorSchema,
  myOpportunityListSchema,
  myOpportunitySchema,
  opportunityLabelListSchema,
  opportunityListSchema,
  type MyOpportunity,
} from '@mhq/contracts';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import { opportunities, opportunityLabels, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { app } from '../../index';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

const LABEL_SLUGS = ['opp-test-a', 'opp-test-b'];
const DAY_MS = 24 * 60 * 60 * 1000;

let labelA = '';
let labelB = '';
const createdUsers: string[] = [];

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

function postBody(labelId: string, title = 'Stage de cardiologie') {
  return { title, description: 'Quatre semaines au CHU, ouvert à tous.', labelId };
}

async function submit(author: TestUser, labelId = labelA, title?: string): Promise<MyOpportunity> {
  const response = await send('POST', '/opportunities', author.cookie, postBody(labelId, title));
  expect(response.status).toBe(201);
  return myOpportunitySchema.parse(await response.json());
}

/** Moderation is #39: tests set the status directly. */
async function setStatus(
  id: string,
  status: 'published' | 'refused' | 'removed',
  extra: { reviewComment?: string; publishedAt?: Date } = {},
) {
  await db
    .update(opportunities)
    .set({
      status,
      reviewComment: extra.reviewComment ?? null,
      publishedAt: status === 'published' ? (extra.publishedAt ?? new Date()) : null,
    })
    .where(eq(opportunities.id, id));
}

describe.skipIf(!hasTestDatabase)('opportunities', () => {
  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    const labels = await db
      .insert(opportunityLabels)
      .values([
        { slug: LABEL_SLUGS[0]!, nameFr: 'Test A', nameAr: 'أ' },
        { slug: LABEL_SLUGS[1]!, nameFr: 'Test B', nameAr: 'ب' },
      ])
      .returning({ id: opportunityLabels.id });
    labelA = labels[0]!.id;
    labelB = labels[1]!.id;
  });

  afterAll(async () => {
    // Posts cascade from their author.
    if (createdUsers.length) await db.delete(user).where(inArray(user.id, createdUsers));
    await db.delete(opportunityLabels).where(inArray(opportunityLabels.slug, LABEL_SLUGS));
  });

  it('lists labels publicly as a bare array', async () => {
    const response = await app.request('/api/opportunity-labels');
    expect(response.status).toBe(200);
    const labels = opportunityLabelListSchema.parse(await response.json());
    expect(labels.map((label) => label.slug)).toEqual(
      expect.arrayContaining(['internship', 'job', ...LABEL_SLUGS]),
    );
  });

  describe('POST /opportunities access', () => {
    it('rejects a visitor with 401', async () => {
      const response = await send('POST', '/opportunities', undefined, postBody(labelA));
      expect(response.status).toBe(401);
    });

    it('rejects a pending student with 403 ACCOUNT_PENDING', async () => {
      const pending = await newUser({ role: 'student', status: 'pending' });
      const response = await send('POST', '/opportunities', pending.cookie, postBody(labelA));
      expect(response.status).toBe(403);
      expect(await errorCode(response)).toBe('ACCOUNT_PENDING');
    });

    it('rejects an admin with 403 FORBIDDEN', async () => {
      const admin = await newUser({ role: 'admin', permissions: ['review_opportunities'] });
      const response = await send('POST', '/opportunities', admin.cookie, postBody(labelA));
      expect(response.status).toBe(403);
      expect(await errorCode(response)).toBe('FORBIDDEN');
    });

    it('lets a validated student and a validated teacher submit a pending post', async () => {
      const student = await newUser({ role: 'student' });
      const teacher = await newUser({ role: 'teacher' });
      const fromStudent = await submit(student);
      const fromTeacher = await submit(teacher);
      expect(fromStudent.status).toBe('pending');
      expect(fromTeacher.status).toBe('pending');
      expect(fromStudent.reviewComment).toBeNull();
      expect(fromStudent.publishedAt).toBeNull();
      expect(fromStudent.label.id).toBe(labelA);
    });
  });

  describe('POST /opportunities validation', () => {
    let student: TestUser;
    beforeAll(async () => {
      student = await newUser({ role: 'student' });
    });

    it('trims title and description', async () => {
      const response = await send('POST', '/opportunities', student.cookie, {
        title: '  Séminaire  ',
        description: '  Une journée de formation.  ',
        labelId: labelA,
      });
      expect(response.status).toBe(201);
      const created = myOpportunitySchema.parse(await response.json());
      expect(created.title).toBe('Séminaire');
      expect(created.description).toBe('Une journée de formation.');
    });

    it('rejects an unknown label with 400 VALIDATION', async () => {
      const response = await send(
        'POST',
        '/opportunities',
        student.cookie,
        postBody('00000000-0000-4000-8000-000000000000'),
      );
      expect(response.status).toBe(400);
      expect(await errorCode(response)).toBe('VALIDATION');
    });

    it('rejects a too-short title or description with 400 VALIDATION', async () => {
      for (const body of [
        { ...postBody(labelA), title: ' ab ' },
        { ...postBody(labelA), description: 'court' },
        { ...postBody(labelA), title: 'x'.repeat(151) },
      ]) {
        const response = await send('POST', '/opportunities', student.cookie, body);
        expect(response.status).toBe(400);
        expect(await errorCode(response)).toBe('VALIDATION');
      }
    });
  });

  it('allows 5 posts per rolling 24 h, answers 429 to the 6th, and ignores older posts', async () => {
    const student = await newUser({ role: 'student' });
    const first = await submit(student);
    for (let i = 0; i < 4; i += 1) await submit(student);

    const sixth = await send('POST', '/opportunities', student.cookie, postBody(labelA));
    expect(sixth.status).toBe(429);
    expect(await errorCode(sixth)).toBe('RATE_LIMITED');

    // Once the oldest post is more than 24 h old, one slot frees up.
    await db
      .update(opportunities)
      .set({ createdAt: new Date(Date.now() - DAY_MS - 60_000) })
      .where(eq(opportunities.id, first.id));
    await submit(student);
    const again = await send('POST', '/opportunities', student.cookie, postBody(labelA));
    expect(again.status).toBe(429);
  });

  it('serialises concurrent submissions so the limit holds', async () => {
    const student = await newUser({ role: 'student' });
    const responses = await Promise.all(
      Array.from({ length: 8 }, () =>
        send('POST', '/opportunities', student.cookie, postBody(labelA)),
      ),
    );
    const statuses = responses.map((response) => response.status).sort();
    expect(statuses.filter((status) => status === 201)).toHaveLength(5);
    expect(statuses.filter((status) => status === 429)).toHaveLength(3);
  });

  describe('GET /opportunities', () => {
    let author: TestUser;
    let older: MyOpportunity;
    let newer: MyOpportunity;
    let onLabelB: MyOpportunity;
    let pendingPost: MyOpportunity;

    beforeAll(async () => {
      author = await newUser({ role: 'teacher' });
      older = await submit(author, labelA, 'Ancienne offre');
      newer = await submit(author, labelA, 'Nouvelle offre');
      onLabelB = await submit(author, labelB, 'Offre B');
      pendingPost = await submit(author, labelA, 'Offre en attente');
      await setStatus(older.id, 'published', {
        publishedAt: new Date('2026-01-01T00:00:00Z'),
        reviewComment: 'secret-review-comment',
      });
      await setStatus(newer.id, 'published', { publishedAt: new Date('2026-02-01T00:00:00Z') });
      await setStatus(onLabelB.id, 'published');
    });

    it('lists published posts only, newest published first, filtered by label', async () => {
      const response = await app.request(`/api/opportunities?labelId=${labelA}`, {
        headers: { cookie: author.cookie },
      });
      expect(response.status).toBe(200);
      const text = await response.text();
      const list = opportunityListSchema.parse(JSON.parse(text));
      expect(list.items.map((item) => item.id)).toEqual([newer.id, older.id]);
      expect(list.total).toBe(2);
      expect(list.items.some((item) => item.id === pendingPost.id)).toBe(false);
      expect(list.items[0]!.author).toEqual({ id: author.id, name: 'Test user' });
      expect(list.items[0]!.label.id).toBe(labelA);
      expect(list.items[0]!.publishedAt).toBe('2026-02-01T00:00:00.000Z');

      // No review comment, reviewer or email ever reaches the public list.
      expect(text).not.toContain('reviewComment');
      expect(text).not.toContain('secret-review-comment');
      expect(text).not.toContain('reviewedBy');
      expect(text).not.toContain(author.email);
    });

    it('never lists a pending, refused or removed post', async () => {
      const response = await app.request('/api/opportunities?pageSize=100', {
        headers: { cookie: author.cookie },
      });
      const list = opportunityListSchema.parse(await response.json());
      expect(list.items.some((item) => item.id === pendingPost.id)).toBe(false);
      expect(list.items.some((item) => item.id === onLabelB.id)).toBe(true);

      await setStatus(onLabelB.id, 'removed', { reviewComment: 'Spam' });
      const afterRemoval = opportunityListSchema.parse(
        await (
          await app.request(`/api/opportunities?labelId=${labelB}`, {
            headers: { cookie: author.cookie },
          })
        ).json(),
      );
      expect(afterRemoval.items).toEqual([]);
    });

    it('paginates', async () => {
      const response = await app.request(`/api/opportunities?labelId=${labelA}&pageSize=1&page=2`, {
        headers: { cookie: author.cookie },
      });
      const list = opportunityListSchema.parse(await response.json());
      expect(list).toMatchObject({ total: 2, page: 2, pageSize: 1 });
      expect(list.items.map((item) => item.id)).toEqual([older.id]);
    });

    it('answers 401 to visitors; the labels list stays public (D-24)', async () => {
      const response = await app.request('/api/opportunities');
      expect(response.status).toBe(401);
      expect(await errorCode(response)).toBe('UNAUTHENTICATED');
      expect((await app.request('/api/opportunity-labels')).status).toBe(200);
    });

    it('rejects an invalid labelId with 400 VALIDATION', async () => {
      const response = await app.request('/api/opportunities?labelId=nope', {
        headers: { cookie: author.cookie },
      });
      expect(response.status).toBe(400);
      expect(await errorCode(response)).toBe('VALIDATION');
    });
  });

  describe('own posts', () => {
    let author: TestUser;
    let other: TestUser;
    // A third author keeps every user under the daily limit.
    let third: TestUser;

    beforeAll(async () => {
      author = await newUser({ role: 'student' });
      other = await newUser({ role: 'student' });
      third = await newUser({ role: 'teacher' });
    });

    it('GET /api/me/opportunities resolves and requires a session', async () => {
      const response = await app.request('/api/me/opportunities');
      expect(response.status).toBe(401);
      expect(await errorCode(response)).toBe('UNAUTHENTICATED');
    });

    it('lists own posts in every status with the review comment, newest first', async () => {
      const a = await submit(author, labelA, 'Premier');
      const b = await submit(author, labelA, 'Deuxième');
      await submit(other, labelA, "Celui d'un autre");
      await setStatus(a.id, 'refused', { reviewComment: 'Ajoutez la ville.' });
      await db
        .update(opportunities)
        .set({ createdAt: new Date(Date.now() - 60_000) })
        .where(eq(opportunities.id, a.id));

      const response = await send('GET', '/me/opportunities', author.cookie);
      expect(response.status).toBe(200);
      const mine = myOpportunityListSchema.parse(await response.json());
      expect(mine.map((post) => post.id)).toEqual([b.id, a.id]);
      expect(mine[1]).toMatchObject({ status: 'refused', reviewComment: 'Ajoutez la ville.' });
    });

    it('lets a pending (not yet validated) user read their posts', async () => {
      const pending = await newUser({ role: 'student', status: 'pending' });
      const response = await send('GET', '/me/opportunities', pending.cookie);
      expect(response.status).toBe(200);
      expect(myOpportunityListSchema.parse(await response.json())).toEqual([]);
    });

    it('edits a pending post and keeps it pending', async () => {
      const post = await submit(author);
      const response = await send('PATCH', `/opportunities/${post.id}`, author.cookie, {
        title: '  Titre corrigé  ',
        labelId: labelB,
      });
      expect(response.status).toBe(200);
      const updated = myOpportunitySchema.parse(await response.json());
      expect(updated).toMatchObject({
        status: 'pending',
        title: 'Titre corrigé',
        description: post.description,
      });
      expect(updated.label.id).toBe(labelB);
    });

    it('saving a refused post sends it back to pending and clears the comment', async () => {
      const post = await submit(author);
      await setStatus(post.id, 'refused', { reviewComment: 'Trop vague.' });
      const response = await send('PATCH', `/opportunities/${post.id}`, author.cookie, {
        description: 'Une description plus précise avec la ville.',
      });
      expect(response.status).toBe(200);
      expect(myOpportunitySchema.parse(await response.json())).toMatchObject({
        status: 'pending',
        reviewComment: null,
        description: 'Une description plus précise avec la ville.',
      });
    });

    it('refuses to edit a published or removed post with 409 INVALID_STATE', async () => {
      for (const status of ['published', 'removed'] as const) {
        const post = await submit(third);
        await setStatus(post.id, status);
        const response = await send('PATCH', `/opportunities/${post.id}`, third.cookie, {
          title: 'Nouveau titre',
        });
        expect(response.status).toBe(409);
        expect(await errorCode(response)).toBe('INVALID_STATE');
      }
    });

    it('rejects an empty or invalid edit with 400 VALIDATION', async () => {
      const post = await submit(third);
      for (const body of [{}, { labelId: '00000000-0000-4000-8000-000000000000' }]) {
        const response = await send('PATCH', `/opportunities/${post.id}`, third.cookie, body);
        expect(response.status).toBe(400);
        expect(await errorCode(response)).toBe('VALIDATION');
      }
    });

    it("answers 404 NOT_FOUND on someone else's post (edit and delete)", async () => {
      const post = await submit(other);
      const patch = await send('PATCH', `/opportunities/${post.id}`, author.cookie, {
        title: 'Piraté',
      });
      expect(patch.status).toBe(404);
      expect(await errorCode(patch)).toBe('NOT_FOUND');
      const del = await send('DELETE', `/opportunities/${post.id}`, author.cookie);
      expect(del.status).toBe(404);
      expect(await errorCode(del)).toBe('NOT_FOUND');

      const [still] = await db
        .select({ title: opportunities.title })
        .from(opportunities)
        .where(eq(opportunities.id, post.id));
      expect(still?.title).toBe(post.title);
    });

    it('deletes own posts in any status with 204', async () => {
      const post = await submit(other);
      await setStatus(post.id, 'published');
      const response = await send('DELETE', `/opportunities/${post.id}`, other.cookie);
      expect(response.status).toBe(204);
      const rows = await db
        .select({ id: opportunities.id })
        .from(opportunities)
        .where(eq(opportunities.id, post.id));
      expect(rows).toEqual([]);

      const again = await send('DELETE', `/opportunities/${post.id}`, other.cookie);
      expect(again.status).toBe(404);
    });

    it('requires a session to edit or delete', async () => {
      const post = await submit(other);
      expect(
        (await send('PATCH', `/opportunities/${post.id}`, undefined, { title: 'abc' })).status,
      ).toBe(401);
      expect((await send('DELETE', `/opportunities/${post.id}`)).status).toBe(401);
    });
  });
});
