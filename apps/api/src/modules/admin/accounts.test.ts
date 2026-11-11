import {
  adminAccountDetailSchema,
  adminAccountListSchema,
  apiErrorSchema,
  type AccountStatus,
  type AdminAccountDetail,
} from '@mhq/contracts';
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi, type MockInstance } from 'vitest';
import { db } from '../../db/client';
import { accountReviews, session, studentProfiles, teacherProfiles, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { app } from '../../index';
import { testOutbox } from '../../services/mail';
import { setStorageForTests, type SignDownloadInput, type Storage } from '../../services/storage';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

const FAKE_SIGNATURE = 'fake-signature-never-logged';

// Each test signs up several users (password hashing): allow 30 s.
describe.skipIf(!hasTestDatabase)('admin account review queue', { timeout: 30_000 }, () => {
  let reviewer: TestUser;
  let coursesAdmin: TestUser;
  let superAdmin: TestUser;
  let otherStudent: TestUser;
  const createdUsers: string[] = [];
  const signed: SignDownloadInput[] = [];
  let previousStorage: Storage;
  let logSpies: MockInstance[] = [];

  function request(method: string, path: string, cookie: string, body?: unknown) {
    return app.request(path, {
      method,
      headers: {
        cookie,
        ...(method === 'GET' ? {} : { origin: TEST_ORIGIN }),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  async function errorOf(response: Response) {
    return { status: response.status, code: apiErrorSchema.parse(await response.json()).code };
  }

  async function act(
    id: string,
    action: 'validate' | 'refuse' | 'suspend' | 'unsuspend',
    body?: unknown,
    cookie = reviewer.cookie,
  ) {
    return request('POST', `/api/admin/accounts/${id}/${action}`, cookie, body);
  }

  async function detailOf(response: Response): Promise<AdminAccountDetail> {
    expect(response.status).toBe(200);
    return adminAccountDetailSchema.parse(await response.json());
  }

  async function newUser(options: Parameters<typeof createTestUser>[0]) {
    const created = await createTestUser(options);
    createdUsers.push(created.id);
    return created;
  }

  async function newStudent(status: AccountStatus, documentKey: string | null = null) {
    const student = await newUser({ role: 'student', status, academicYear: 2 });
    if (documentKey) {
      await db
        .update(studentProfiles)
        .set({ enrollmentCardKey: documentKey })
        .where(eq(studentProfiles.userId, student.id));
    }
    return student;
  }

  async function newTeacher(status: AccountStatus) {
    const teacher = await newUser({ role: 'teacher', status });
    await db.insert(teacherProfiles).values({
      userId: teacher.id,
      credentialType: 'professional_number',
      professionalNumber: 'ORD-4242',
      specialty: 'Cardiologie',
    });
    return teacher;
  }

  async function statusOf(id: string) {
    const [row] = await db.select({ status: user.status }).from(user).where(eq(user.id, id));
    return row!.status;
  }

  async function reviewsOf(id: string) {
    return db
      .select({
        decision: accountReviews.decision,
        comment: accountReviews.comment,
        reviewedBy: accountReviews.reviewedBy,
      })
      .from(accountReviews)
      .where(eq(accountReviews.userId, id))
      .orderBy(accountReviews.createdAt);
  }

  function mailsTo(email: string) {
    return testOutbox.filter((mail) => mail.to === email && mail.kind.startsWith('account_'));
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    previousStorage = setStorageForTests({
      signDownload: (input) => {
        signed.push(input);
        return Promise.resolve(
          `https://signed.test/${input.bucket}/${input.key}?ttl=${input.expiresInSec}&sig=${FAKE_SIGNATURE}`,
        );
      },
    });
    logSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) =>
      vi.spyOn(console, level),
    );

    reviewer = await newUser({ role: 'admin', permissions: ['review_accounts'] });
    await db.update(user).set({ name: 'Admin Comptes' }).where(eq(user.id, reviewer.id));
    coursesAdmin = await newUser({ role: 'admin', permissions: ['review_courses'] });
    superAdmin = await newUser({ role: 'super_admin' });
    otherStudent = await newUser({ role: 'student', status: 'validated' });
  });

  afterAll(async () => {
    setStorageForTests(previousStorage);
    // Never a signed URL in any log line.
    const logged = logSpies.flatMap((spy) => spy.mock.calls.flat().map(String)).join('\n');
    for (const spy of logSpies) spy.mockRestore();
    expect(logged).not.toContain(FAKE_SIGNATURE);
    expect(logged).not.toContain('signed.test');

    await db.delete(accountReviews).where(inArray(accountReviews.userId, createdUsers));
    await db.delete(accountReviews).where(inArray(accountReviews.reviewedBy, createdUsers));
    await db.delete(user).where(inArray(user.id, createdUsers));
  });

  it('answers 403 MISSING_PERMISSION without review_accounts, 403/401 for others', async () => {
    const target = await newStudent('pending');
    for (const [method, path, body] of [
      ['GET', '/api/admin/accounts', undefined],
      ['GET', `/api/admin/accounts/${target.id}`, undefined],
      ['POST', `/api/admin/accounts/${target.id}/validate`, undefined],
      ['POST', `/api/admin/accounts/${target.id}/refuse`, {}],
      ['POST', `/api/admin/accounts/${target.id}/suspend`, undefined],
      ['POST', `/api/admin/accounts/${target.id}/unsuspend`, undefined],
    ] as const) {
      expect(await errorOf(await request(method, path, coursesAdmin.cookie, body))).toEqual({
        status: 403,
        code: 'MISSING_PERMISSION',
      });
      expect(await errorOf(await request(method, path, otherStudent.cookie, body))).toEqual({
        status: 403,
        code: 'FORBIDDEN',
      });
      expect((await request(method, path, '', body)).status).toBe(401);
    }
    expect(await statusOf(target.id)).toBe('pending');
    expect(await reviewsOf(target.id)).toEqual([]);
  });

  it('lists pending students and teachers oldest first, filtered by role and status', async () => {
    const newer = await newStudent('pending');
    const older = await newTeacher('pending');
    const oldest = await newStudent('pending');
    const incomplete = await newStudent('incomplete');
    const stamps: [string, string][] = [
      [oldest.id, '2000-01-01T00:00:00Z'],
      [older.id, '2000-01-02T00:00:00Z'],
      [newer.id, '2000-01-03T00:00:00Z'],
    ];
    for (const [id, at] of stamps) {
      await db
        .update(user)
        .set({ updatedAt: new Date(at) })
        .where(eq(user.id, id));
    }
    const ours = [oldest.id, older.id, newer.id, incomplete.id];

    const response = await request('GET', '/api/admin/accounts?pageSize=100', reviewer.cookie);
    expect(response.status).toBe(200);
    const list = adminAccountListSchema.parse(await response.json());
    expect(list).toMatchObject({ page: 1, pageSize: 100 });
    expect(list.items.every((item) => item.status === 'pending')).toBe(true);
    expect(list.items.slice(0, 3).map((item) => item.id)).toEqual([oldest.id, older.id, newer.id]);
    expect(list.items[0]).toEqual({
      id: oldest.id,
      name: 'Test user',
      email: oldest.email,
      role: 'student',
      status: 'pending',
      createdAt: expect.any(String),
      submittedAt: '2000-01-01T00:00:00.000Z',
    });
    expect(list.total).toBeGreaterThanOrEqual(3);

    const teachers = adminAccountListSchema.parse(
      await (
        await request('GET', '/api/admin/accounts?role=teacher&pageSize=100', reviewer.cookie)
      ).json(),
    );
    expect(teachers.items.every((item) => item.role === 'teacher')).toBe(true);
    expect(teachers.items.map((item) => item.id)).toContain(older.id);
    expect(teachers.items.map((item) => item.id)).not.toContain(oldest.id);

    const incompletes = adminAccountListSchema.parse(
      await (
        await request('GET', '/api/admin/accounts?status=incomplete&pageSize=100', reviewer.cookie)
      ).json(),
    );
    expect(incompletes.items.filter((item) => ours.includes(item.id))).toEqual([
      expect.objectContaining({ id: incomplete.id, status: 'incomplete', submittedAt: null }),
    ]);

    // Admins are never in the queue, whatever the status.
    const validated = adminAccountListSchema.parse(
      await (
        await request('GET', '/api/admin/accounts?status=validated&pageSize=100', reviewer.cookie)
      ).json(),
    );
    const ids = validated.items.map((item) => item.id);
    expect(ids).toContain(otherStudent.id);
    expect(ids).not.toContain(reviewer.id);
    expect(ids).not.toContain(superAdmin.id);

    for (const query of ['role=admin', 'status=nope', 'pageSize=0']) {
      expect(
        await errorOf(await request('GET', `/api/admin/accounts?${query}`, reviewer.cookie)),
      ).toEqual({ status: 400, code: 'VALIDATION' });
    }
  });

  it('shows the profile, a 5-minute signed document URL and 404s non-reviewable ids', async () => {
    const key = 'documents/some-user/card.pdf';
    const student = await newStudent('pending', key);
    const before = signed.length;
    const detail = await detailOf(
      await request('GET', `/api/admin/accounts/${student.id}`, reviewer.cookie),
    );
    expect(signed.slice(before)).toEqual([{ bucket: 'test-private', key, expiresInSec: 300 }]);
    expect(detail).toMatchObject({
      id: student.id,
      email: student.email,
      role: 'student',
      status: 'pending',
      locale: 'fr',
      profile: { kind: 'student', academicYear: 2, hasDocument: true },
      documentUrl: `https://signed.test/test-private/${key}?ttl=300&sig=${FAKE_SIGNATURE}`,
      professionalNumber: null,
      reviews: [],
    });

    const teacher = await newTeacher('pending');
    const teacherDetail = await detailOf(
      await request('GET', `/api/admin/accounts/${teacher.id}`, reviewer.cookie),
    );
    expect(teacherDetail).toMatchObject({
      role: 'teacher',
      profile: { kind: 'teacher', specialty: 'Cardiologie', hasDocument: false },
      documentUrl: null,
      professionalNumber: 'ORD-4242',
    });

    const incomplete = await newUser({ role: 'student', status: 'incomplete' });
    expect(
      await detailOf(await request('GET', `/api/admin/accounts/${incomplete.id}`, reviewer.cookie)),
    ).toMatchObject({ profile: null, documentUrl: null, status: 'incomplete' });

    for (const id of [reviewer.id, superAdmin.id, 'no-such-user']) {
      expect(
        await errorOf(await request('GET', `/api/admin/accounts/${id}`, reviewer.cookie)),
      ).toEqual({ status: 404, code: 'NOT_FOUND' });
      // Admins cannot be acted on, including by themselves.
      expect(await errorOf(await act(id, 'suspend'))).toEqual({ status: 404, code: 'NOT_FOUND' });
    }
  });

  it('validates a pending account, records the reviewer and emails the user', async () => {
    const student = await newStudent('pending');
    const detail = await detailOf(await act(student.id, 'validate'));
    expect(detail.status).toBe('validated');
    expect(detail.submittedAt).toBeNull();
    expect(detail.reviews).toEqual([
      {
        decision: 'validated',
        comment: null,
        reviewedBy: { id: reviewer.id, name: 'Admin Comptes' },
        createdAt: expect.any(String),
      },
    ]);
    expect(await reviewsOf(student.id)).toEqual([
      { decision: 'validated', comment: null, reviewedBy: reviewer.id },
    ]);
    expect(mailsTo(student.email)).toEqual([
      expect.objectContaining({ kind: 'account_validated', locale: 'fr' }),
    ]);

    // The user's next request sees `validated`.
    const me = await request('GET', '/api/me', student.cookie);
    expect(((await me.json()) as { status: string }).status).toBe('validated');

    // Validating again or an incomplete account: 409, nothing recorded or sent.
    expect(await errorOf(await act(student.id, 'validate'))).toEqual({
      status: 409,
      code: 'INVALID_STATE',
    });
    const incomplete = await newStudent('incomplete');
    expect(await errorOf(await act(incomplete.id, 'validate'))).toEqual({
      status: 409,
      code: 'INVALID_STATE',
    });
    expect(await statusOf(incomplete.id)).toBe('incomplete');
    expect(await reviewsOf(incomplete.id)).toEqual([]);
    expect(await reviewsOf(student.id)).toHaveLength(1);
    expect(mailsTo(student.email)).toHaveLength(1);
    expect(mailsTo(incomplete.email)).toEqual([]);
  });

  it('refuses with a required comment in the user locale; a resubmission requeues them', async () => {
    const student = await newStudent('pending');
    await db.update(user).set({ locale: 'ar' }).where(eq(user.id, student.id));

    for (const body of [undefined, {}, { comment: '   ' }]) {
      expect(await errorOf(await act(student.id, 'refuse', body))).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }
    expect(await statusOf(student.id)).toBe('pending');

    const comment = 'البطاقة غير واضحة، يرجى إرسال صورة أوضح.';
    const detail = await detailOf(await act(student.id, 'refuse', { comment: `  ${comment} ` }));
    expect(detail.status).toBe('refused');
    expect(detail.reviews[0]).toMatchObject({ decision: 'refused', comment });
    expect(await reviewsOf(student.id)).toEqual([
      { decision: 'refused', comment, reviewedBy: reviewer.id },
    ]);
    const mails = mailsTo(student.email);
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({ kind: 'account_refused', locale: 'ar' });
    expect(mails[0]!.text).toContain(comment);

    // Refuse is only from pending.
    expect(await errorOf(await act(student.id, 'refuse', { comment: 'x' }))).toEqual({
      status: 409,
      code: 'INVALID_STATE',
    });

    // The refused user sends a new document: back to the pending queue.
    const resubmitted = await request('POST', '/api/me/document', student.cookie, {
      documentKey: `documents/${student.id}/clearer.pdf`,
    });
    expect(resubmitted.status).toBe(200);
    const queue = adminAccountListSchema.parse(
      await (await request('GET', '/api/admin/accounts?pageSize=100', reviewer.cookie)).json(),
    );
    expect(queue.items.map((item) => item.id)).toContain(student.id);

    // The super admin passes the permission check; refused → validated is also allowed.
    const again = await detailOf(await act(student.id, 'refuse', { comment: 'Encore' }));
    expect(again.reviews.map((review) => review.decision)).toEqual(['refused', 'refused']);
    expect(again.reviews[0]!.comment).toBe('Encore');
    const validated = await detailOf(
      await act(student.id, 'validate', undefined, superAdmin.cookie),
    );
    expect(validated.status).toBe('validated');
    expect(validated.reviews[0]!.reviewedBy.id).toBe(superAdmin.id);
  });

  it('suspends: deletes every session in the same step, old cookies stop working', async () => {
    const student = await newStudent('validated');
    // A second device.
    const secondDevice = await app.request('/api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        origin: TEST_ORIGIN,
        'content-type': 'application/json',
        'x-forwarded-for': '10.21.0.1',
      },
      body: JSON.stringify({ email: student.email, password: TEST_PASSWORD }),
    });
    expect(secondDevice.status).toBe(200);
    const sessionsBefore = await db
      .select({ id: session.id })
      .from(session)
      .where(eq(session.userId, student.id));
    expect(sessionsBefore.length).toBeGreaterThanOrEqual(2);
    const before = (await request('GET', '/api/me', student.cookie)).status;
    expect(before).toBe(200);

    const mailsBefore = mailsTo(student.email).length;
    const detail = await detailOf(await act(student.id, 'suspend'));
    expect(detail.status).toBe('suspended');
    expect(
      await db.select({ id: session.id }).from(session).where(eq(session.userId, student.id)),
    ).toEqual([]);

    // No session behind the old cookie any more: signed out.
    expect(await errorOf(await request('GET', '/api/me', student.cookie))).toEqual({
      status: 401,
      code: 'UNAUTHENTICATED',
    });
    // No mail for suspend/unsuspend.
    expect(mailsTo(student.email)).toHaveLength(mailsBefore);

    expect(await errorOf(await act(student.id, 'suspend'))).toEqual({
      status: 409,
      code: 'INVALID_STATE',
    });
    expect(await reviewsOf(student.id)).toEqual([
      { decision: 'suspended', comment: null, reviewedBy: reviewer.id },
    ]);
  });

  it('unsuspends to validated, pending or incomplete from the history', async () => {
    // Validated through the queue, then suspended → validated again.
    const validated = await newStudent('pending');
    await detailOf(await act(validated.id, 'validate'));
    await detailOf(await act(validated.id, 'suspend'));
    expect((await detailOf(await act(validated.id, 'unsuspend'))).status).toBe('validated');

    // Refused, then suspended → pending (re-reviewed).
    const refused = await newTeacher('pending');
    await detailOf(await act(refused.id, 'refuse', { comment: 'Numéro inconnu' }));
    await detailOf(await act(refused.id, 'suspend'));
    expect((await detailOf(await act(refused.id, 'unsuspend'))).status).toBe('pending');

    // Never reviewed, onboarded → pending; not onboarded → incomplete.
    const pending = await newStudent('pending');
    await detailOf(await act(pending.id, 'suspend'));
    expect((await detailOf(await act(pending.id, 'unsuspend'))).status).toBe('pending');
    const incomplete = await newUser({ role: 'teacher', status: 'incomplete' });
    await detailOf(await act(incomplete.id, 'suspend'));
    const restored = await detailOf(await act(incomplete.id, 'unsuspend'));
    expect(restored.status).toBe('incomplete');
    expect(restored.reviews.map((review) => review.decision)).toEqual(['unsuspended', 'suspended']);

    // Only a suspended account can be unsuspended.
    expect(await errorOf(await act(incomplete.id, 'unsuspend'))).toEqual({
      status: 409,
      code: 'INVALID_STATE',
    });
    const decisions = await db
      .select({ decision: accountReviews.decision })
      .from(accountReviews)
      .where(
        and(eq(accountReviews.userId, incomplete.id), eq(accountReviews.decision, 'unsuspended')),
      );
    expect(decisions).toHaveLength(1);
  });
});
