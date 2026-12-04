import { apiErrorSchema, createUploadResponseSchema, type UploadPurpose } from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi, type MockInstance } from 'vitest';
import { db } from '../../db/client';
import { courses, fields, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { AppError } from '../../errors';
import { app } from '../../index';
import { setStorageForTests, type Storage } from '../../services/storage';
import { hasTestDatabase } from '../../test/db';
import { createFakeStorage, FAKE_SIGNATURE } from '../../test/storage';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';
import type { SessionUser } from '../../types';
import { assertUploadedObject } from './service';

const MB = 1024 * 1024;
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const KEY_ID = '[0-9a-f-]{36}';

// Each test signs up users (password hashing): allow 30 s.
describe.skipIf(!hasTestDatabase)('uploads (#24)', { timeout: 30_000 }, () => {
  const fakeStorage = createFakeStorage();
  let previousStorage: Storage;
  let logSpies: MockInstance[] = [];
  const createdUsers: string[] = [];
  const createdCourses: string[] = [];
  let author: TestUser;
  let otherTeacher: TestUser;
  let courseId = '';

  async function newUser(options: Parameters<typeof createTestUser>[0]): Promise<TestUser> {
    const created = await createTestUser(options);
    createdUsers.push(created.id);
    return created;
  }

  async function requestUpload(cookie: string | undefined, body: unknown) {
    const response = await app.request('/api/uploads', {
      method: 'POST',
      headers: {
        ...(cookie ? { cookie } : {}),
        origin: TEST_ORIGIN,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as unknown };
  }

  async function errorOf(cookie: string | undefined, body: unknown) {
    const response = await requestUpload(cookie, body);
    return { status: response.status, code: apiErrorSchema.parse(response.body).code };
  }

  /** Minimal session user for calling the service directly. */
  function sessionUser(id: string): SessionUser {
    return {
      id,
      name: 'x',
      email: 'x@example.com',
      role: 'teacher',
      status: 'validated',
      locale: 'fr',
      permissions: [],
      academicYear: null,
      sessionCreatedAt: new Date(),
    };
  }

  async function invalidUploadOf(promise: Promise<void>) {
    const error = await promise.then(
      () => null,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(AppError);
    return { status: (error as AppError).statusCode, code: (error as AppError).code };
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    previousStorage = setStorageForTests(fakeStorage);
    logSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) =>
      vi.spyOn(console, level),
    );

    author = await newUser({ role: 'teacher', status: 'validated' });
    otherTeacher = await newUser({ role: 'teacher', status: 'validated' });
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    const [course] = await db
      .insert(courses)
      .values({
        slug: `uploads-test-${randomUUID()}`,
        title: 'Uploads test',
        description: '-',
        fieldId: field!.id,
        category: 'theoretical',
        format: 'video',
        authorId: author.id,
      })
      .returning({ id: courses.id });
    courseId = course!.id;
    createdCourses.push(courseId);
  });

  afterAll(async () => {
    setStorageForTests(previousStorage);
    // Never a signed URL in any log line.
    const logged = logSpies.flatMap((spy) => spy.mock.calls.flat().map(String)).join('\n');
    for (const spy of logSpies) spy.mockRestore();
    expect(logged).not.toContain(FAKE_SIGNATURE);
    expect(logged).not.toContain('signed.test');

    await db.delete(courses).where(inArray(courses.id, createdCourses));
    await db.delete(user).where(inArray(user.id, createdUsers));
  });

  it('signs a 10-minute PUT for a server-generated document key', async () => {
    const student = await newUser({ role: 'student', status: 'incomplete' });
    const before = fakeStorage.signedUploads.length;
    const response = await requestUpload(student.cookie, {
      purpose: 'document',
      contentType: 'image/JPEG',
      size: 812_345,
    });
    expect(response.status).toBe(200);
    const upload = createUploadResponseSchema.parse(response.body);
    expect(upload.key).toMatch(new RegExp(`^documents/${student.id}/${KEY_ID}\\.jpg$`));
    expect(upload).toMatchObject({
      method: 'PUT',
      headers: { 'content-type': 'image/jpeg' },
      expiresInSec: 600,
    });
    expect(upload.url).toContain(FAKE_SIGNATURE);
    expect(fakeStorage.signedUploads.slice(before)).toEqual([
      {
        bucket: 'test-private',
        key: upload.key,
        contentType: 'image/jpeg',
        size: 812_345,
        expiresInSec: 600,
      },
    ]);

    // Two requests never share a key.
    const again = createUploadResponseSchema.parse(
      (
        await requestUpload(student.cookie, {
          purpose: 'document',
          contentType: 'application/pdf',
          size: 1,
        })
      ).body,
    );
    expect(again.key).not.toBe(upload.key);
    expect(again.key).toMatch(/\.pdf$/);
  });

  it('lets a refused user upload a document, not a validated or pending one, nor admins', async () => {
    const body = { purpose: 'document', contentType: 'application/pdf', size: 1000 };
    const refused = await newUser({ role: 'teacher', status: 'refused' });
    expect((await requestUpload(refused.cookie, body)).status).toBe(200);

    for (const options of [
      { role: 'student', status: 'validated' },
      { role: 'student', status: 'pending' },
      { role: 'admin', status: 'validated' },
    ] as const) {
      const caller = await newUser(options);
      expect(await errorOf(caller.cookie, body)).toEqual({ status: 403, code: 'FORBIDDEN' });
    }
    expect(await errorOf(undefined, body)).toEqual({ status: 401, code: 'UNAUTHENTICATED' });
  });

  it('answers 400 to types and sizes outside the purpose limits', async () => {
    const student = await newUser({ role: 'student', status: 'incomplete' });
    for (const body of [
      // A 6 MB enrollment card.
      { purpose: 'document', contentType: 'image/jpeg', size: 6 * MB },
      { purpose: 'document', contentType: 'image/webp', size: 1 },
      { purpose: 'document', contentType: 'image/jpeg', size: 1, courseId },
      // Slides are PDF only.
      {
        purpose: 'lesson_file_slides',
        contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        size: 1,
        courseId,
      },
      { purpose: 'lesson_video', contentType: 'video/mp4', size: 500 * MB + 1, courseId },
      { purpose: 'cover', contentType: 'image/png', size: 1 },
      { purpose: 'avatar', contentType: 'image/png', size: 1 },
    ]) {
      expect(await errorOf(student.cookie, body)).toEqual({ status: 400, code: 'VALIDATION' });
    }
  });

  it('signs course files for the author only, under the course prefix', async () => {
    const cases: [UploadPurpose, string, string, number][] = [
      ['lesson_video', 'video/mp4', 'mp4', 400 * MB],
      ['lesson_file_slides', 'application/pdf', 'pdf', 20 * MB],
      [
        'lesson_file',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'pptx',
        30 * MB,
      ],
    ];
    for (const [purpose, contentType, extension, size] of cases) {
      const response = await requestUpload(author.cookie, { purpose, contentType, size, courseId });
      expect(response.status).toBe(200);
      const { key } = createUploadResponseSchema.parse(response.body);
      expect(key).toMatch(new RegExp(`^courses/${courseId}/${KEY_ID}\\.${extension}$`));
      expect(fakeStorage.signedUploads.at(-1)).toMatchObject({ bucket: 'test-private', key });
    }

    // Covers are public: public bucket, `covers/<courseId>/`.
    const cover = await requestUpload(author.cookie, {
      purpose: 'cover',
      contentType: 'image/webp',
      size: MB,
      courseId,
    });
    expect(cover.status).toBe(200);
    const { key: coverKey } = createUploadResponseSchema.parse(cover.body);
    expect(coverKey).toMatch(new RegExp(`^covers/${courseId}/${KEY_ID}\\.webp$`));
    expect(fakeStorage.signedUploads.at(-1)).toMatchObject({
      bucket: 'test-public',
      key: coverKey,
    });

    const body = {
      purpose: 'lesson_file_slides',
      contentType: 'application/pdf',
      size: 1,
      courseId,
    };
    expect(await errorOf(otherTeacher.cookie, body)).toEqual({ status: 403, code: 'FORBIDDEN' });
    expect(await errorOf(author.cookie, { ...body, courseId: UNKNOWN_ID })).toEqual({
      status: 404,
      code: 'NOT_FOUND',
    });
  });

  it('assertUploadedObject checks prefix, existence, size and type (422 INVALID_UPLOAD)', async () => {
    const teacher = sessionUser(author.id);
    const videoKey = `courses/${courseId}/${randomUUID()}.mp4`;
    fakeStorage.put(videoKey, { size: 400 * MB, contentType: 'video/mp4' });
    await expect(
      assertUploadedObject(videoKey, 'lesson_video', teacher, { courseId }),
    ).resolves.toBeUndefined();

    const coverKey = `covers/${courseId}/${randomUUID()}.png`;
    fakeStorage.put(coverKey, { size: MB, contentType: 'image/png' }, 'test-public');
    await expect(
      assertUploadedObject(coverKey, 'cover', teacher, { courseId }),
    ).resolves.toBeUndefined();

    const slidesKey = `courses/${courseId}/${randomUUID()}.pdf`;
    fakeStorage.put(slidesKey, { size: MB, contentType: 'application/pdf; charset=binary' });
    await expect(
      assertUploadedObject(slidesKey, 'lesson_file_slides', teacher, { courseId }),
    ).resolves.toBeUndefined();

    const otherCourse = randomUUID();
    const bigKey = `courses/${courseId}/${randomUUID()}.mp4`;
    fakeStorage.put(bigKey, { size: 500 * MB + 1, contentType: 'video/mp4' });
    // Right extension, wrong stored type.
    const pptxAsSlides = `courses/${courseId}/${randomUUID()}.pdf`;
    fakeStorage.put(pptxAsSlides, {
      size: MB,
      contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    });
    const privateCover = `covers/${courseId}/${randomUUID()}.png`;
    fakeStorage.put(privateCover, { size: MB, contentType: 'image/png' });

    const invalid: [string, UploadPurpose][] = [
      // Another course's prefix.
      [videoKey, 'lesson_video'],
      [bigKey, 'lesson_video'],
      // Never uploaded.
      [`courses/${courseId}/${randomUUID()}.mp4`, 'lesson_video'],
      [pptxAsSlides, 'lesson_file_slides'],
      // Exists only in the private bucket.
      [privateCover, 'cover'],
      // Covers are not lesson files.
      [coverKey, 'lesson_file'],
    ];
    for (const [key, purpose] of invalid) {
      const opts = { courseId: key === videoKey ? otherCourse : courseId };
      expect(await invalidUploadOf(assertUploadedObject(key, purpose, teacher, opts))).toEqual({
        status: 422,
        code: 'INVALID_UPLOAD',
      });
    }
  });
});
