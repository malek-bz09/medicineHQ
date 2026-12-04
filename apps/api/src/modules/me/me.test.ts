import {
  apiErrorSchema,
  courseDetailSchema,
  majorListSchema,
  meSchema,
  meStatusResponseSchema,
  universityListSchema,
  UPLOAD_RULES,
  type Me,
} from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import {
  accountReviews,
  courses,
  fields,
  majors,
  studentProfiles,
  teacherProfiles,
  universities,
  user,
} from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { app } from '../../index';
import { setStorageForTests, type Storage } from '../../services/storage';
import { hasTestDatabase } from '../../test/db';
import { createFakeStorage } from '../../test/storage';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const COURSE_SLUGS = ['me-test-practical-y3', 'me-test-practical-y4'];

const createdUserIds: string[] = [];
let universityId = '';
let majorId = '';
let fieldId = '';
let superAdmin: TestUser;
const fakeStorage = createFakeStorage();
let previousStorage: Storage;

/** Pretends the user uploaded a document through POST /uploads; returns its key. */
function uploaded(
  userId: string,
  object: { size: number; contentType: string } = { size: 200_000, contentType: 'application/pdf' },
): string {
  const extension = UPLOAD_RULES.document.contentTypes[object.contentType] ?? 'pdf';
  const key = `documents/${userId}/${randomUUID()}.${extension}`;
  fakeStorage.put(key, object);
  return key;
}

async function newUser(options: Parameters<typeof createTestUser>[0]): Promise<TestUser> {
  const created = await createTestUser(options);
  createdUserIds.push(created.id);
  return created;
}

async function send(method: string, path: string, cookie?: string, body?: unknown) {
  const response = await app.request(path, {
    method,
    headers: {
      ...(cookie ? { cookie } : {}),
      ...(method === 'GET' ? {} : { origin: TEST_ORIGIN, 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return { status: response.status, text, body: JSON.parse(text) as unknown };
}

async function errorCode(method: string, path: string, cookie?: string, body?: unknown) {
  const response = await send(method, path, cookie, body);
  return { status: response.status, code: apiErrorSchema.parse(response.body).code };
}

async function getMe(cookie: string): Promise<Me> {
  const response = await send('GET', '/api/me', cookie);
  expect(response.status).toBe(200);
  return meSchema.parse(response.body);
}

function studentOnboarding(overrides: Record<string, unknown> = {}) {
  return { role: 'student', universityId, majorId, academicYear: 3, ...overrides };
}

const teacherOnboarding = {
  role: 'teacher',
  specialty: 'Cardiologie',
  bio: 'Cardiologue au CHU',
  credential: { type: 'professional_number', professionalNumber: 'ORD-9' },
};

describe.skipIf(!hasTestDatabase)('/me and onboarding (#9)', () => {
  beforeAll(async () => {
    previousStorage = setStorageForTests(fakeStorage);
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    const [university] = await db.select({ id: universities.id }).from(universities).limit(1);
    const [major] = await db.select({ id: majors.id }).from(majors).limit(1);
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    universityId = university!.id;
    majorId = major!.id;
    fieldId = field!.id;
    superAdmin = await newUser({ role: 'super_admin' });

    const base = {
      description: '-',
      fieldId,
      category: 'practical' as const,
      priceDzd: 1500,
      format: 'video' as const,
      authorId: SYSTEM_TEACHER_ID,
      status: 'published' as const,
      publishedAt: new Date(),
    };
    await db.insert(courses).values([
      { ...base, slug: COURSE_SLUGS[0]!, title: 'Practical Y3', academicYear: 3 },
      { ...base, slug: COURSE_SLUGS[1]!, title: 'Practical Y4', academicYear: 4 },
    ]);
  });

  afterAll(async () => {
    setStorageForTests(previousStorage);
    await db.delete(courses).where(inArray(courses.slug, COURSE_SLUGS));
    // account_reviews.reviewed_by does not cascade: remove reviews first.
    await db.delete(accountReviews).where(inArray(accountReviews.userId, createdUserIds));
    await db.delete(user).where(inArray(user.id, createdUserIds));
  });

  it('lists universities and majors publicly as bare arrays', async () => {
    const universitiesResponse = await send('GET', '/api/universities');
    const majorsResponse = await send('GET', '/api/majors');
    expect(universitiesResponse.status).toBe(200);
    expect(majorsResponse.status).toBe(200);
    const universityList = universityListSchema.parse(universitiesResponse.body);
    const majorList = majorListSchema.parse(majorsResponse.body);
    expect(universityList.some((item) => item.id === universityId)).toBe(true);
    expect(majorList.some((item) => item.id === majorId)).toBe(true);
  });

  it('answers 401 to visitors on every /me route', async () => {
    expect(await errorCode('GET', '/api/me')).toEqual({ status: 401, code: 'UNAUTHENTICATED' });
    expect(await errorCode('PATCH', '/api/me', undefined, { name: 'X' })).toMatchObject({
      status: 401,
    });
    expect(
      await errorCode('POST', '/api/me/onboarding', undefined, studentOnboarding()),
    ).toMatchObject({ status: 401 });
    expect(
      await errorCode('POST', '/api/me/document', undefined, { documentKey: 'k' }),
    ).toMatchObject({ status: 401 });
  });

  it('onboards an incomplete student to pending, once', async () => {
    const student = await newUser({ role: 'student', status: 'incomplete' });

    const before = await getMe(student.cookie);
    expect(before).toMatchObject({ status: 'incomplete', profile: null, latestReview: null });

    // Not refused yet: no document resubmission.
    expect(
      await errorCode('POST', '/api/me/document', student.cookie, { documentKey: 'k' }),
    ).toEqual({ status: 409, code: 'INVALID_STATE' });

    // Role mismatch, unknown references and bad years are 400 and change nothing.
    for (const body of [
      teacherOnboarding,
      studentOnboarding({ universityId: UNKNOWN_ID }),
      studentOnboarding({ majorId: UNKNOWN_ID }),
      studentOnboarding({ academicYear: 8 }),
      studentOnboarding({ status: 'validated' }),
    ]) {
      expect(await errorCode('POST', '/api/me/onboarding', student.cookie, body)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }
    expect((await getMe(student.cookie)).status).toBe('incomplete');

    const documentKey = uploaded(student.id);
    const submitted = await send(
      'POST',
      '/api/me/onboarding',
      student.cookie,
      studentOnboarding({ documentKey }),
    );
    expect(submitted.status).toBe(200);
    expect(meStatusResponseSchema.parse(submitted.body)).toEqual({ status: 'pending' });

    const me = await send('GET', '/api/me', student.cookie);
    expect(me.text).not.toContain(documentKey);
    expect(meSchema.parse(me.body)).toMatchObject({
      status: 'pending',
      profile: {
        kind: 'student',
        university: { id: universityId },
        major: { id: majorId },
        academicYear: 3,
        hasDocument: true,
      },
    });

    expect(
      await errorCode(
        'POST',
        '/api/me/onboarding',
        student.cookie,
        studentOnboarding({ documentKey }),
      ),
    ).toEqual({ status: 409, code: 'INVALID_STATE' });
  });

  it('applies the declared year to practical courses once the account is validated', async () => {
    const student = await newUser({ role: 'student', status: 'incomplete' });
    // Incomplete users cannot browse the catalogue (spec v3, D-24).
    expect(await errorCode('GET', `/api/courses/${COURSE_SLUGS[0]}`, student.cookie)).toEqual({
      status: 403,
      code: 'ONBOARDING_REQUIRED',
    });

    const submitted = await send(
      'POST',
      '/api/me/onboarding',
      student.cookie,
      studentOnboarding({ documentKey: uploaded(student.id) }),
    );
    expect(submitted.status).toBe(200);

    // Pending users browse but cannot learn (D-25).
    const pending = courseDetailSchema.parse(
      (await send('GET', `/api/courses/${COURSE_SLUGS[0]}`, student.cookie)).body,
    );
    expect(pending).toMatchObject({ canAccess: false, lockedReason: 'ACCOUNT_PENDING' });

    await db.update(user).set({ status: 'validated' }).where(eq(user.id, student.id));

    const year3 = courseDetailSchema.parse(
      (await send('GET', `/api/courses/${COURSE_SLUGS[0]}`, student.cookie)).body,
    );
    // The year rule passes; practical courses are paid, so the paid rule answers (D-27).
    expect(year3).toMatchObject({ canAccess: false, lockedReason: 'PAYMENT_REQUIRED' });
    const year4 = courseDetailSchema.parse(
      (await send('GET', `/api/courses/${COURSE_SLUGS[1]}`, student.cookie)).body,
    );
    expect(year4).toMatchObject({ canAccess: false, lockedReason: 'YEAR_REQUIRED' });
  });

  it('onboards a teacher with a professional number or a diploma', async () => {
    const teacher = await newUser({ role: 'teacher', status: 'incomplete' });

    for (const body of [
      { ...teacherOnboarding, credential: undefined },
      { ...teacherOnboarding, credential: { type: 'professional_number' } },
      { ...teacherOnboarding, specialty: '' },
      { ...teacherOnboarding, credential: { type: 'diploma' } },
      { ...teacherOnboarding, credential: { type: 'diploma', diplomaKey: null } },
      studentOnboarding({ documentKey: uploaded(teacher.id) }),
    ]) {
      expect(await errorCode('POST', '/api/me/onboarding', teacher.cookie, body)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }

    const submitted = await send('POST', '/api/me/onboarding', teacher.cookie, teacherOnboarding);
    expect(submitted.status).toBe(200);
    expect(await getMe(teacher.cookie)).toMatchObject({
      status: 'pending',
      profile: {
        kind: 'teacher',
        specialty: 'Cardiologie',
        bio: 'Cardiologue au CHU',
        credentialType: 'professional_number',
        professionalNumber: 'ORD-9',
        hasDocument: false,
      },
    });

    const diplomaTeacher = await newUser({ role: 'teacher', status: 'incomplete' });
    const diplomaKey = uploaded(diplomaTeacher.id, { size: 90_000, contentType: 'image/png' });
    const diploma = await send('POST', '/api/me/onboarding', diplomaTeacher.cookie, {
      role: 'teacher',
      specialty: 'Pédiatrie',
      credential: { type: 'diploma', diplomaKey },
    });
    expect(diploma.status).toBe(200);
    expect((await getMe(diplomaTeacher.cookie)).profile).toMatchObject({
      kind: 'teacher',
      credentialType: 'diploma',
      bio: null,
      professionalNumber: null,
      hasDocument: true,
    });
    const [stored] = await db
      .select({ key: teacherProfiles.diplomaKey })
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, diplomaTeacher.id));
    expect(stored!.key).toBe(diplomaKey);
  });

  it('refuses onboarding to admins', async () => {
    const admin = await newUser({ role: 'admin', status: 'incomplete' });
    expect(
      await errorCode(
        'POST',
        '/api/me/onboarding',
        admin.cookie,
        studentOnboarding({ documentKey: uploaded(admin.id) }),
      ),
    ).toEqual({ status: 403, code: 'FORBIDDEN' });
    expect(
      await errorCode('POST', '/api/me/onboarding', superAdmin.cookie, teacherOnboarding),
    ).toEqual({ status: 403, code: 'FORBIDDEN' });
  });

  it('returns permissions: granted ones for an admin, all for the super admin', async () => {
    const admin = await newUser({ role: 'admin', permissions: ['review_courses'] });
    expect(await getMe(admin.cookie)).toMatchObject({
      role: 'admin',
      permissions: ['review_courses'],
      profile: null,
    });
    expect((await getMe(superAdmin.cookie)).permissions.sort()).toEqual([
      'review_accounts',
      'review_courses',
      'review_opportunities',
    ]);
  });

  it('PATCH /me changes name and locale only', async () => {
    const student = await newUser({ role: 'student', status: 'pending', academicYear: 3 });

    for (const body of [
      { academicYear: 7 },
      { name: 'Amina', academicYear: 7 },
      { role: 'admin' },
      { status: 'validated' },
      { locale: 'en' },
      {},
    ]) {
      expect(await errorCode('PATCH', '/api/me', student.cookie, body)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }

    const patched = await send('PATCH', '/api/me', student.cookie, {
      name: '  Amina Benali ',
      locale: 'ar',
    });
    expect(patched.status).toBe(200);
    expect(meSchema.parse(patched.body)).toMatchObject({
      name: 'Amina Benali',
      locale: 'ar',
      role: 'student',
      status: 'pending',
      profile: { academicYear: 3 },
    });
  });

  it('lets a refused student resubmit a document and go back to pending', async () => {
    const student = await newUser({ role: 'student', status: 'refused', academicYear: 2 });
    await db.insert(accountReviews).values([
      {
        userId: student.id,
        decision: 'refused',
        comment: 'Old comment',
        reviewedBy: superAdmin.id,
        createdAt: new Date('2026-11-01T10:00:00Z'),
      },
      {
        userId: student.id,
        decision: 'refused',
        comment: 'Carte illisible',
        reviewedBy: superAdmin.id,
        createdAt: new Date('2026-11-02T10:00:00Z'),
      },
    ]);

    expect((await getMe(student.cookie)).latestReview).toEqual({
      decision: 'refused',
      comment: 'Carte illisible',
      createdAt: '2026-11-02T10:00:00.000Z',
    });

    expect(
      await errorCode('POST', '/api/me/document', student.cookie, { professionalNumber: 'X' }),
    ).toEqual({ status: 400, code: 'VALIDATION' });
    expect(await errorCode('POST', '/api/me/document', student.cookie, {})).toEqual({
      status: 400,
      code: 'VALIDATION',
    });

    const key = uploaded(student.id, { size: 300_000, contentType: 'image/jpeg' });
    const resubmitted = await send('POST', '/api/me/document', student.cookie, {
      documentKey: key,
    });
    expect(resubmitted.status).toBe(200);
    expect(meStatusResponseSchema.parse(resubmitted.body)).toEqual({ status: 'pending' });

    const me = await send('GET', '/api/me', student.cookie);
    expect(me.text).not.toContain(key);
    expect(meSchema.parse(me.body)).toMatchObject({
      status: 'pending',
      profile: { kind: 'student', hasDocument: true, academicYear: 2 },
    });
    const [profile] = await db
      .select({ key: studentProfiles.enrollmentCardKey })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, student.id));
    expect(profile!.key).toBe(key);

    // Only admins write reviews (#21): the resubmission adds none.
    const reviews = await db
      .select({ id: accountReviews.id })
      .from(accountReviews)
      .where(eq(accountReviews.userId, student.id));
    expect(reviews).toHaveLength(2);

    // Pending now: a second resubmission is refused.
    expect(
      await errorCode('POST', '/api/me/document', student.cookie, { documentKey: key }),
    ).toEqual({ status: 409, code: 'INVALID_STATE' });
  });

  it('lets a refused teacher switch to a diploma and go back to pending', async () => {
    const teacher = await newUser({ role: 'teacher', status: 'refused' });
    await db.insert(teacherProfiles).values({
      userId: teacher.id,
      credentialType: 'professional_number',
      professionalNumber: 'ORD-OLD',
      specialty: 'Chirurgie',
    });

    expect(
      await errorCode('POST', '/api/me/document', teacher.cookie, { documentKey: 'k' }),
    ).toEqual({ status: 400, code: 'VALIDATION' });

    const diplomaKey = uploaded(teacher.id);
    const resubmitted = await send('POST', '/api/me/document', teacher.cookie, { diplomaKey });
    expect(resubmitted.status).toBe(200);
    const me = await send('GET', '/api/me', teacher.cookie);
    expect(me.text).not.toContain(diplomaKey);
    expect(meSchema.parse(me.body)).toMatchObject({
      status: 'pending',
      profile: {
        kind: 'teacher',
        credentialType: 'diploma',
        professionalNumber: null,
        hasDocument: true,
      },
    });
  });

  it('refuses /me/document to a validated user and to admins', async () => {
    const validated = await newUser({ role: 'student', status: 'validated', academicYear: 1 });
    expect(
      await errorCode('POST', '/api/me/document', validated.cookie, { documentKey: 'k' }),
    ).toEqual({ status: 409, code: 'INVALID_STATE' });
    expect(
      await errorCode('POST', '/api/me/document', superAdmin.cookie, { documentKey: 'k' }),
    ).toEqual({ status: 403, code: 'FORBIDDEN' });
  });

  it('verifies document keys with HeadObject: 422 INVALID_UPLOAD changes nothing (#24)', async () => {
    const student = await newUser({ role: 'student', status: 'incomplete' });
    const other = await newUser({ role: 'student', status: 'incomplete' });
    const MB = 1024 * 1024;

    const missingKey = `documents/${student.id}/${randomUUID()}.pdf`;
    for (const documentKey of [
      // Under another user's prefix, even though the object exists.
      uploaded(other.id),
      // Never uploaded.
      missingKey,
      // Too big or the wrong type (the browser lied to POST /uploads).
      uploaded(student.id, { size: 6 * MB, contentType: 'application/pdf' }),
      uploaded(student.id, { size: 0, contentType: 'application/pdf' }),
      uploaded(student.id, { size: 1000, contentType: 'text/html' }),
      // Not a key POST /uploads would generate.
      `documents/${student.id}/card.pdf`,
      `documents/${student.id}/../${other.id}/${randomUUID()}.pdf`,
      `courses/${randomUUID()}/${randomUUID()}.pdf`,
    ]) {
      expect(
        await errorCode(
          'POST',
          '/api/me/onboarding',
          student.cookie,
          studentOnboarding({ documentKey }),
        ),
      ).toEqual({ status: 422, code: 'INVALID_UPLOAD' });
    }

    const teacher = await newUser({ role: 'teacher', status: 'incomplete' });
    expect(
      await errorCode('POST', '/api/me/onboarding', teacher.cookie, {
        ...teacherOnboarding,
        credential: { type: 'diploma', diplomaKey: uploaded(other.id) },
      }),
    ).toEqual({ status: 422, code: 'INVALID_UPLOAD' });

    for (const id of [student.id, teacher.id]) {
      const [row] = await db.select({ status: user.status }).from(user).where(eq(user.id, id));
      expect(row!.status).toBe('incomplete');
    }
    const profiles = await db
      .select({ userId: studentProfiles.userId })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, student.id));
    expect(profiles).toEqual([]);

    // HeadObject ran on the private bucket for the well-formed key.
    expect(fakeStorage.heads).toContainEqual({ bucket: 'test-private', key: missingKey });

    // Resubmission checks the key too.
    const refused = await newUser({ role: 'student', status: 'refused', academicYear: 2 });
    expect(
      await errorCode('POST', '/api/me/document', refused.cookie, {
        documentKey: uploaded(other.id),
      }),
    ).toEqual({ status: 422, code: 'INVALID_UPLOAD' });
    const [refusedRow] = await db
      .select({ status: user.status })
      .from(user)
      .where(eq(user.id, refused.id));
    expect(refusedRow!.status).toBe('refused');
  });
});
