import {
  apiErrorSchema,
  courseSubmitIssueSchema,
  qcmFixtures,
  submitTeacherCourseResponseSchema,
  teacherCourseDetailSchema,
  teacherCourseListSchema,
  teacherLessonSchema,
  teacherModuleSchema,
  type TeacherCourseDetail,
} from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import { courseReviews, courses, fields, lessons, modules, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { app } from '../../index';
import { setStorageForTests, type Storage } from '../../services/storage';
import { hasTestDatabase } from '../../test/db';
import { createFakeStorage } from '../../test/storage';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

const MB = 1024 * 1024;
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

// Users sign up through Better Auth (password hashing): allow 30 s per test.
describe.skipIf(!hasTestDatabase)('teacher course builder (#27)', { timeout: 30_000 }, () => {
  const fakeStorage = createFakeStorage();
  let previousStorage: Storage;
  const createdUsers: string[] = [];
  const createdCourses: string[] = [];
  let teacher: TestUser;
  let otherTeacher: TestUser;
  let admin: TestUser;
  let fieldId = '';
  // A unique word per run keeps slug assertions independent of other test files.
  const tag = randomUUID().slice(0, 8);

  async function newUser(options: Parameters<typeof createTestUser>[0]): Promise<TestUser> {
    const created = await createTestUser(options);
    createdUsers.push(created.id);
    return created;
  }

  async function call(method: string, path: string, cookie: string | undefined, body?: unknown) {
    const response = await app.request(`/api/teacher${path}`, {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        origin: TEST_ORIGIN,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    return { status: response.status, body: (text ? JSON.parse(text) : null) as unknown };
  }

  async function errorOf(method: string, path: string, cookie: string | undefined, body?: unknown) {
    const response = await call(method, path, cookie, body);
    return { status: response.status, code: apiErrorSchema.parse(response.body).code };
  }

  function courseInput(overrides: Record<string, unknown> = {}) {
    return {
      title: `Sémiologie cardiaque ${tag}`,
      description: "L'examen clinique du cœur.",
      fieldId,
      format: 'mixed',
      category: 'practical',
      academicYear: 3,
      priceDzd: 2500,
      ...overrides,
    };
  }

  async function createCourse(
    cookie: string,
    overrides: Record<string, unknown> = {},
  ): Promise<TeacherCourseDetail> {
    const response = await call('POST', '/courses', cookie, courseInput(overrides));
    expect(response.status).toBe(201);
    const course = teacherCourseDetailSchema.parse(response.body);
    createdCourses.push(course.id);
    return course;
  }

  async function createModule(cookie: string, courseId: string, title = 'Chapitre') {
    const response = await call('POST', `/courses/${courseId}/modules`, cookie, { title });
    expect(response.status).toBe(201);
    return teacherModuleSchema.parse(response.body);
  }

  async function createLesson(cookie: string, moduleId: string, body: Record<string, unknown>) {
    const response = await call('POST', `/modules/${moduleId}/lessons`, cookie, body);
    expect(response.status).toBe(201);
    return teacherLessonSchema.parse(response.body);
  }

  async function setStatus(courseId: string, status: 'draft' | 'pending_review' | 'published') {
    await db
      .update(courses)
      .set({ status, publishedAt: status === 'published' ? new Date() : null })
      .where(eq(courses.id, courseId));
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    previousStorage = setStorageForTests(fakeStorage);
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    fieldId = field!.id;
    teacher = await newUser({ role: 'teacher', status: 'validated' });
    otherTeacher = await newUser({ role: 'teacher', status: 'validated' });
    admin = await newUser({ role: 'admin', status: 'validated', permissions: ['review_courses'] });
  });

  afterAll(async () => {
    setStorageForTests(previousStorage);
    await db.delete(courses).where(inArray(courses.id, createdCourses));
    await db.delete(courses).where(inArray(courses.authorId, createdUsers));
    await db.delete(user).where(inArray(user.id, createdUsers));
  });

  it('is for onboarded teachers only (pending, refused and validated)', async () => {
    expect(await errorOf('GET', '/courses', undefined)).toEqual({
      status: 401,
      code: 'UNAUTHENTICATED',
    });
    const student = await newUser({ role: 'student', status: 'validated' });
    expect(await errorOf('GET', '/courses', student.cookie)).toEqual({
      status: 403,
      code: 'FORBIDDEN',
    });
    expect(await errorOf('POST', '/courses', admin.cookie, courseInput())).toEqual({
      status: 403,
      code: 'FORBIDDEN',
    });
    const incomplete = await newUser({ role: 'teacher', status: 'incomplete' });
    expect(await errorOf('GET', '/courses', incomplete.cookie)).toEqual({
      status: 403,
      code: 'ONBOARDING_REQUIRED',
    });

    const pending = await newUser({ role: 'teacher', status: 'pending' });
    const course = await createCourse(pending.cookie);
    expect(course.status).toBe('draft');
    const refused = await newUser({ role: 'teacher', status: 'refused' });
    expect((await call('GET', '/courses', refused.cookie)).body).toEqual([]);
  });

  it('creates a draft with a unique slug from the title (201, no envelope)', async () => {
    const title = `Sémiologie générale ${tag}`;
    const objectives = ['Interpréter les signes cliniques', 'Établir une conduite diagnostique'];
    const response = await call(
      'POST',
      '/courses',
      teacher.cookie,
      courseInput({ title, objectives }),
    );
    expect(response.status).toBe(201);
    expect(response.body).not.toHaveProperty('data');
    const first = teacherCourseDetailSchema.parse(response.body);
    createdCourses.push(first.id);
    expect(first).toMatchObject({
      slug: `semiologie-generale-${tag}`,
      status: 'draft',
      category: 'practical',
      academicYear: 3,
      priceDzd: 2500,
      coverKey: null,
      lessonCount: 0,
      latestReview: null,
      objectives,
      modules: [],
      publishedAt: null,
    });

    const second = await createCourse(otherTeacher.cookie, { title });
    expect(second.slug).toBe(`semiologie-generale-${tag}-2`);
    const third = await createCourse(teacher.cookie, { title });
    expect(third.slug).toBe(`semiologie-generale-${tag}-3`);

    // No Latin letters: a fallback base.
    const arabic = await createCourse(teacher.cookie, {
      title: 'علم الأمراض',
      category: 'theoretical',
      academicYear: undefined,
      priceDzd: undefined,
    });
    expect(arabic.slug).toMatch(/^course(-\d+)?$/);
    expect(arabic.priceDzd).toBe(0);
  });

  it('answers 400 to a practical course without year or price, and to bad input', async () => {
    for (const body of [
      courseInput({ academicYear: undefined }),
      courseInput({ academicYear: null }),
      courseInput({ priceDzd: 0 }),
      courseInput({ priceDzd: -5 }),
      courseInput({ academicYear: 8 }),
      courseInput({ fieldId: UNKNOWN_ID }),
      courseInput({ title: '  ' }),
      courseInput({ status: 'published' }),
    ]) {
      expect(await errorOf('POST', '/courses', teacher.cookie, body)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }
  });

  it("never lets a teacher read or change another teacher's course (403), unknown ids 404", async () => {
    const course = await createCourse(teacher.cookie);
    const module = await createModule(teacher.cookie, course.id);
    const lesson = await createLesson(teacher.cookie, module.id, {
      type: 'article',
      title: 'Résumé',
      articleBody: 'Texte',
    });

    const forbidden: [string, string, unknown?][] = [
      ['GET', `/courses/${course.id}`],
      ['PATCH', `/courses/${course.id}`, { title: 'Volé' }],
      ['DELETE', `/courses/${course.id}`],
      ['PUT', `/courses/${course.id}/order`, { modules: [] }],
      ['POST', `/courses/${course.id}/modules`, { title: 'x' }],
      ['PATCH', `/modules/${module.id}`, { title: 'x' }],
      ['DELETE', `/modules/${module.id}`],
      ['POST', `/modules/${module.id}/lessons`, { type: 'qcm', title: 'x' }],
      ['GET', `/lessons/${lesson.id}`],
      ['PATCH', `/lessons/${lesson.id}`, { title: 'x' }],
      ['DELETE', `/lessons/${lesson.id}`],
    ];
    for (const [method, path, body] of forbidden) {
      expect(await errorOf(method, path, otherTeacher.cookie, body)).toEqual({
        status: 403,
        code: 'FORBIDDEN',
      });
    }
    // Nothing changed.
    const after = teacherCourseDetailSchema.parse(
      (await call('GET', `/courses/${course.id}`, teacher.cookie)).body,
    );
    expect(after.title).toBe(course.title);
    expect(after.modules[0]!.lessons).toHaveLength(1);
    // Not listed for the other teacher.
    const theirs = teacherCourseListSchema.parse(
      (await call('GET', '/courses', otherTeacher.cookie)).body,
    );
    expect(theirs.map((item) => item.id)).not.toContain(course.id);

    for (const path of [
      `/courses/${UNKNOWN_ID}`,
      `/modules/${UNKNOWN_ID}`,
      `/lessons/${UNKNOWN_ID}`,
    ]) {
      const method = path.startsWith('/modules') ? 'PATCH' : 'GET';
      expect(
        await errorOf(
          method,
          path,
          teacher.cookie,
          method === 'PATCH' ? { title: 'x' } : undefined,
        ),
      ).toEqual({
        status: 404,
        code: 'NOT_FOUND',
      });
    }
    expect(await errorOf('GET', '/courses/not-a-uuid', teacher.cookie)).toEqual({
      status: 400,
      code: 'VALIDATION',
    });
  });

  it('does not let anyone edit imported playlist courses here', async () => {
    const [imported] = await db
      .insert(courses)
      .values({
        slug: `import-${tag}`,
        title: 'Imported',
        description: '-',
        fieldId,
        category: 'theoretical',
        format: 'video',
        authorId: SYSTEM_TEACHER_ID,
        source: 'youtube_playlist',
        status: 'published',
      })
      .returning({ id: courses.id });
    createdCourses.push(imported!.id);
    expect(
      await errorOf('PATCH', `/courses/${imported!.id}`, teacher.cookie, { title: 'x' }),
    ).toEqual({
      status: 403,
      code: 'FORBIDDEN',
    });
  });

  it('adds modules and every teacher lesson type; rejects youtube and non-http links', async () => {
    const course = await createCourse(teacher.cookie);
    const module = await createModule(teacher.cookie, course.id, 'Chapitre 1');
    expect(module).toMatchObject({ position: 0, description: null, lessons: [] });
    const withDescription = (
      await call('POST', `/courses/${course.id}/modules`, teacher.cookie, {
        title: 'Chapitre 2',
        description: 'Suite',
      })
    ).body;
    expect(withDescription).toMatchObject({ position: 1, description: 'Suite' });

    const videoKey = `courses/${course.id}/${randomUUID()}.mp4`;
    fakeStorage.put(videoKey, { size: 120 * MB, contentType: 'video/mp4' });
    const slidesKey = `courses/${course.id}/${randomUUID()}.pdf`;
    fakeStorage.put(slidesKey, { size: MB, contentType: 'application/pdf' });
    const fileKey = `courses/${course.id}/${randomUUID()}.docx`;
    fakeStorage.put(fileKey, {
      size: MB,
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    const video = await createLesson(teacher.cookie, module.id, {
      type: 'video',
      title: 'Auscultation',
      description: 'Les foyers',
      fileKey: videoKey,
      durationSec: 840,
    });
    expect(video).toMatchObject({
      type: 'video',
      position: 0,
      fileKey: videoKey,
      durationSec: 840,
      description: 'Les foyers',
      courseId: course.id,
    });
    const slides = await createLesson(teacher.cookie, module.id, {
      type: 'slides',
      title: 'Diapos',
      fileKey: slidesKey,
    });
    const file = await createLesson(teacher.cookie, module.id, {
      type: 'file',
      title: 'Fiche',
      fileKey,
    });
    const article = await createLesson(teacher.cookie, module.id, {
      type: 'article',
      title: 'Résumé',
      articleBody: '# Titre',
    });
    const link = await createLesson(teacher.cookie, module.id, {
      type: 'link',
      title: 'ESC',
      externalUrl: 'https://www.escardio.org/Guidelines',
    });
    const qcm = await createLesson(teacher.cookie, module.id, { type: 'qcm', title: 'QCM' });
    // A video without its file yet: the key can come later with PATCH.
    const pendingVideo = await createLesson(teacher.cookie, module.id, {
      type: 'video',
      title: 'Bientôt',
    });
    expect([slides, file, article, link, qcm, pendingVideo].map((l) => l.position)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
    expect(link.externalUrl).toBe('https://www.escardio.org/Guidelines');
    expect(qcm).toMatchObject({ fileKey: null, articleBody: null, externalUrl: null });
    expect(pendingVideo.fileKey).toBeNull();
    expect(fakeStorage.heads.map((head) => head.key)).toEqual(
      expect.arrayContaining([videoKey, slidesKey, fileKey]),
    );

    for (const body of [
      { type: 'youtube', title: 'YT', youtubeVideoId: 'dQw4w9WgXcQ' },
      { type: 'link', title: 'x', externalUrl: 'javascript:alert(1)' },
      { type: 'link', title: 'x', externalUrl: 'ftp://example.com/file' },
      { type: 'article', title: 'x' },
      { type: 'qcm', title: 'x', fileKey: videoKey },
    ]) {
      expect(await errorOf('POST', `/modules/${module.id}/lessons`, teacher.cookie, body)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }

    // Keys must be uploaded objects of the right purpose for this course.
    const otherCourse = await createCourse(teacher.cookie);
    const foreignKey = `courses/${otherCourse.id}/${randomUUID()}.pdf`;
    fakeStorage.put(foreignKey, { size: MB, contentType: 'application/pdf' });
    for (const body of [
      { type: 'video', title: 'x', fileKey: `courses/${course.id}/${randomUUID()}.mp4` },
      { type: 'slides', title: 'x', fileKey: videoKey },
      { type: 'slides', title: 'x', fileKey: foreignKey },
      { type: 'file', title: 'x', fileKey: '../../etc/passwd' },
    ]) {
      expect(await errorOf('POST', `/modules/${module.id}/lessons`, teacher.cookie, body)).toEqual({
        status: 422,
        code: 'INVALID_UPLOAD',
      });
    }

    const detail = teacherCourseDetailSchema.parse(
      (await call('GET', `/courses/${course.id}`, teacher.cookie)).body,
    );
    expect(detail.lessonCount).toBe(7);
    expect(detail.modules.map((m) => m.title)).toEqual(['Chapitre 1', 'Chapitre 2']);
    expect(detail.modules[0]!.lessons.map((l) => l.type)).toEqual([
      'video',
      'slides',
      'file',
      'article',
      'link',
      'qcm',
      'video',
    ]);

    const fetched = teacherLessonSchema.parse(
      (await call('GET', `/lessons/${video.id}`, teacher.cookie)).body,
    );
    expect(fetched).toEqual(video);
  });

  it('edits modules and lessons; content fields must match the lesson type', async () => {
    const course = await createCourse(teacher.cookie);
    const module = await createModule(teacher.cookie, course.id);
    const video = await createLesson(teacher.cookie, module.id, { type: 'video', title: 'V' });
    const link = await createLesson(teacher.cookie, module.id, {
      type: 'link',
      title: 'L',
      externalUrl: 'http://example.com',
    });

    const patchedModule = await call('PATCH', `/modules/${module.id}`, teacher.cookie, {
      title: 'Chapitre renommé',
      description: 'Desc',
    });
    expect(patchedModule.status).toBe(200);
    expect(teacherModuleSchema.parse(patchedModule.body)).toMatchObject({
      title: 'Chapitre renommé',
      description: 'Desc',
    });
    expect(teacherModuleSchema.parse(patchedModule.body).lessons).toHaveLength(2);

    const videoKey = `courses/${course.id}/${randomUUID()}.mp4`;
    fakeStorage.put(videoKey, { size: MB, contentType: 'video/mp4' });
    const patchedVideo = await call('PATCH', `/lessons/${video.id}`, teacher.cookie, {
      fileKey: videoKey,
      durationSec: 600,
      description: 'Nouvelle',
    });
    expect(patchedVideo.status).toBe(200);
    expect(patchedVideo.body).toMatchObject({ fileKey: videoKey, durationSec: 600 });

    const patchedLink = await call('PATCH', `/lessons/${link.id}`, teacher.cookie, {
      externalUrl: 'https://example.org/b',
      description: null,
    });
    expect(patchedLink.body).toMatchObject({
      externalUrl: 'https://example.org/b',
      description: null,
    });

    for (const [id, body] of [
      [link.id, { fileKey: videoKey }],
      [video.id, { externalUrl: 'https://example.org' }],
      [video.id, { articleBody: 'x' }],
      [link.id, { externalUrl: 'javascript:alert(1)' }],
      [link.id, { type: 'video' }],
      [link.id, {}],
    ] as const) {
      expect(await errorOf('PATCH', `/lessons/${id}`, teacher.cookie, body)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }
    expect(
      await errorOf('PATCH', `/lessons/${video.id}`, teacher.cookie, {
        fileKey: `courses/${course.id}/${randomUUID()}.mp4`,
      }),
    ).toEqual({ status: 422, code: 'INVALID_UPLOAD' });

    expect((await call('DELETE', `/lessons/${link.id}`, teacher.cookie)).status).toBe(204);
    expect(await errorOf('GET', `/lessons/${link.id}`, teacher.cookie)).toEqual({
      status: 404,
      code: 'NOT_FOUND',
    });
    expect((await call('DELETE', `/modules/${module.id}`, teacher.cookie)).status).toBe(204);
    expect(await db.$count(lessons, eq(lessons.id, video.id))).toBe(0);
  });

  it('saves a full ordering and returns modules and lessons in that order', async () => {
    const course = await createCourse(teacher.cookie);
    const first = await createModule(teacher.cookie, course.id, 'A');
    const second = await createModule(teacher.cookie, course.id, 'B');
    const a1 = await createLesson(teacher.cookie, first.id, { type: 'qcm', title: 'a1' });
    const a2 = await createLesson(teacher.cookie, first.id, { type: 'qcm', title: 'a2' });
    const b1 = await createLesson(teacher.cookie, second.id, { type: 'qcm', title: 'b1' });

    const order = {
      modules: [
        { id: second.id, lessonIds: [b1.id, a2.id] },
        { id: first.id, lessonIds: [a1.id] },
      ],
    };
    const saved = await call('PUT', `/courses/${course.id}/order`, teacher.cookie, order);
    expect(saved.status).toBe(200);
    const shape = (detail: TeacherCourseDetail) =>
      detail.modules.map((module) => ({
        id: module.id,
        position: module.position,
        lessons: module.lessons.map((lesson) => [lesson.id, lesson.position, lesson.moduleId]),
      }));
    const expected = [
      {
        id: second.id,
        position: 0,
        lessons: [
          [b1.id, 0, second.id],
          [a2.id, 1, second.id],
        ],
      },
      { id: first.id, position: 1, lessons: [[a1.id, 0, first.id]] },
    ];
    expect(shape(teacherCourseDetailSchema.parse(saved.body))).toEqual(expected);
    const reread = teacherCourseDetailSchema.parse(
      (await call('GET', `/courses/${course.id}`, teacher.cookie)).body,
    );
    expect(shape(reread)).toEqual(expected);

    // Ids that do not belong to the course, missing or repeated ids: 400.
    const other = await createCourse(teacher.cookie);
    const foreignModule = await createModule(teacher.cookie, other.id);
    const foreignLesson = await createLesson(teacher.cookie, foreignModule.id, {
      type: 'qcm',
      title: 'f',
    });
    for (const body of [
      { modules: [{ id: second.id, lessonIds: [b1.id, a2.id, a1.id] }] },
      {
        modules: [
          { id: second.id, lessonIds: [b1.id, a2.id] },
          { id: first.id, lessonIds: [a1.id, foreignLesson.id] },
        ],
      },
      {
        modules: [
          { id: second.id, lessonIds: [b1.id, a2.id] },
          { id: foreignModule.id, lessonIds: [a1.id] },
        ],
      },
      {
        modules: [
          { id: second.id, lessonIds: [b1.id] },
          { id: first.id, lessonIds: [a1.id] },
        ],
      },
      {
        modules: [
          { id: second.id, lessonIds: [b1.id, a2.id] },
          { id: first.id, lessonIds: [a1.id, a1.id] },
        ],
      },
    ]) {
      expect(await errorOf('PUT', `/courses/${course.id}/order`, teacher.cookie, body)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }
    // The foreign lesson stayed in its own course.
    const [stillForeign] = await db
      .select({ moduleId: lessons.moduleId })
      .from(lessons)
      .where(eq(lessons.id, foreignLesson.id));
    expect(stillForeign!.moduleId).toBe(foreignModule.id);
  });

  it('blocks edits while pending review (409); only drafts can be deleted', async () => {
    const course = await createCourse(teacher.cookie);
    const module = await createModule(teacher.cookie, course.id);
    const lesson = await createLesson(teacher.cookie, module.id, { type: 'qcm', title: 'q' });
    await setStatus(course.id, 'pending_review');

    const blocked: [string, string, unknown?][] = [
      ['PATCH', `/courses/${course.id}`, { title: 'Nouveau' }],
      ['DELETE', `/courses/${course.id}`],
      [
        'PUT',
        `/courses/${course.id}/order`,
        { modules: [{ id: module.id, lessonIds: [lesson.id] }] },
      ],
      ['POST', `/courses/${course.id}/modules`, { title: 'x' }],
      ['PATCH', `/modules/${module.id}`, { title: 'x' }],
      ['DELETE', `/modules/${module.id}`],
      ['POST', `/modules/${module.id}/lessons`, { type: 'qcm', title: 'x' }],
      ['PATCH', `/lessons/${lesson.id}`, { title: 'x' }],
      ['DELETE', `/lessons/${lesson.id}`],
    ];
    for (const [method, path, body] of blocked) {
      expect(await errorOf(method, path, teacher.cookie, body)).toEqual({
        status: 409,
        code: 'INVALID_STATE',
      });
    }
    // Reading stays possible.
    const detail = teacherCourseDetailSchema.parse(
      (await call('GET', `/courses/${course.id}`, teacher.cookie)).body,
    );
    expect(detail).toMatchObject({ status: 'pending_review', title: course.title });
    expect((await call('GET', `/lessons/${lesson.id}`, teacher.cookie)).status).toBe(200);

    // Published: edits go live immediately, deleting is refused.
    await setStatus(course.id, 'published');
    const live = await call('PATCH', `/courses/${course.id}`, teacher.cookie, {
      title: 'En ligne',
    });
    expect(live.status).toBe(200);
    expect(live.body).toMatchObject({ status: 'published', title: 'En ligne', slug: course.slug });
    expect(await errorOf('DELETE', `/courses/${course.id}`, teacher.cookie)).toEqual({
      status: 409,
      code: 'INVALID_STATE',
    });

    // Draft: deleted with its modules and lessons.
    await setStatus(course.id, 'draft');
    expect((await call('DELETE', `/courses/${course.id}`, teacher.cookie)).status).toBe(204);
    expect(await db.$count(courses, eq(courses.id, course.id))).toBe(0);
    expect(await db.$count(modules, eq(modules.id, module.id))).toBe(0);
    expect(await errorOf('GET', `/courses/${course.id}`, teacher.cookie)).toEqual({
      status: 404,
      code: 'NOT_FOUND',
    });
  });

  it('checks the category rules on the patched course and sets or clears the cover', async () => {
    const course = await createCourse(teacher.cookie, {
      category: 'theoretical',
      academicYear: undefined,
      priceDzd: 0,
    });
    for (const body of [
      { category: 'practical' },
      { category: 'practical', academicYear: 2 },
      { category: 'practical', priceDzd: 1000 },
    ]) {
      expect(await errorOf('PATCH', `/courses/${course.id}`, teacher.cookie, body)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }
    const practical = await call('PATCH', `/courses/${course.id}`, teacher.cookie, {
      category: 'practical',
      academicYear: 2,
      priceDzd: 1000,
    });
    expect(practical.body).toMatchObject({
      category: 'practical',
      academicYear: 2,
      priceDzd: 1000,
    });
    expect(
      await errorOf('PATCH', `/courses/${course.id}`, teacher.cookie, { academicYear: null }),
    ).toEqual({ status: 400, code: 'VALIDATION' });
    expect(
      await errorOf('PATCH', `/courses/${course.id}`, teacher.cookie, { priceDzd: 0 }),
    ).toEqual({ status: 400, code: 'VALIDATION' });

    const coverKey = `covers/${course.id}/${randomUUID()}.webp`;
    fakeStorage.put(coverKey, { size: MB, contentType: 'image/webp' }, 'test-public');
    const withCover = await call('PATCH', `/courses/${course.id}`, teacher.cookie, { coverKey });
    expect(withCover.body).toMatchObject({ coverKey });
    // Only in the private bucket, or another course's prefix: 422.
    const privateCover = `covers/${course.id}/${randomUUID()}.png`;
    fakeStorage.put(privateCover, { size: MB, contentType: 'image/png' });
    for (const key of [privateCover, `covers/${UNKNOWN_ID}/${randomUUID()}.png`]) {
      expect(
        await errorOf('PATCH', `/courses/${course.id}`, teacher.cookie, { coverKey: key }),
      ).toEqual({ status: 422, code: 'INVALID_UPLOAD' });
    }
    const cleared = await call('PATCH', `/courses/${course.id}`, teacher.cookie, {
      coverKey: null,
    });
    expect(cleared.body).toMatchObject({ coverKey: null });
  });

  it('lists own courses in every status with the latest review comment; a refused course returns to draft on edit', async () => {
    const author = await newUser({ role: 'teacher', status: 'validated' });
    const draft = await createCourse(author.cookie, { title: `Brouillon ${tag}` });
    const refused = await createCourse(author.cookie, { title: `Refusé ${tag}` });
    const published = await createCourse(author.cookie, { title: `Publié ${tag}` });
    await setStatus(published.id, 'published');
    await db.update(courses).set({ status: 'refused' }).where(eq(courses.id, refused.id));
    await db.insert(courseReviews).values([
      {
        courseId: refused.id,
        decision: 'refused',
        comment: 'Première remarque',
        reviewedBy: admin.id,
        createdAt: new Date(Date.now() - 60_000),
      },
      {
        courseId: refused.id,
        decision: 'refused',
        comment: 'Ajoutez une vidéo',
        reviewedBy: admin.id,
        createdAt: new Date(),
      },
    ]);

    const list = teacherCourseListSchema.parse((await call('GET', '/courses', author.cookie)).body);
    expect(list.map((course) => course.id).sort()).toEqual(
      [draft.id, refused.id, published.id].sort(),
    );
    const byId = new Map(list.map((course) => [course.id, course]));
    expect(byId.get(refused.id)).toMatchObject({
      status: 'refused',
      latestReview: { decision: 'refused', comment: 'Ajoutez une vidéo' },
    });
    expect(byId.get(published.id)?.status).toBe('published');
    expect(byId.get(draft.id)?.latestReview).toBeNull();

    // Editing a refused course moves it back to draft (spec §7 lifecycle); the comment stays visible.
    const edited = await call('PATCH', `/courses/${refused.id}`, author.cookie, {
      description: 'Corrigé',
    });
    expect(edited.body).toMatchObject({
      status: 'draft',
      latestReview: { comment: 'Ajoutez une vidéo' },
    });
    const relisted = teacherCourseListSchema.parse(
      (await call('GET', '/courses', author.cookie)).body,
    );
    // Last updated first.
    expect(relisted[0]!.id).toBe(refused.id);
  });

  describe('submit for review (#31)', () => {
    async function submitError(courseId: string, cookie: string) {
      const response = await call('POST', `/courses/${courseId}/submit`, cookie);
      const error = apiErrorSchema.parse(response.body);
      return {
        status: response.status,
        code: error.code,
        message: error.message,
        details:
          error.details === undefined ? undefined : courseSubmitIssueSchema.parse(error.details),
      };
    }

    async function saveQcm(cookie: string, lessonId: string) {
      const response = await call(
        'PUT',
        `/lessons/${lessonId}/qcm`,
        cookie,
        qcmFixtures.builderInput,
      );
      expect(response.status).toBe(200);
    }

    /** A course with one complete article lesson. */
    async function readyCourse(cookie: string) {
      const course = await createCourse(cookie);
      const module = await createModule(cookie, course.id);
      await createLesson(cookie, module.id, {
        type: 'article',
        title: 'Résumé',
        articleBody: 'Texte',
      });
      return { course, module };
    }

    async function statusOf(courseId: string) {
      const [row] = await db
        .select({ status: courses.status })
        .from(courses)
        .where(eq(courses.id, courseId));
      return row?.status;
    }

    it('needs a validated teacher who authors the course', async () => {
      const pending = await newUser({ role: 'teacher', status: 'pending' });
      const { course: pendingCourse } = await readyCourse(pending.cookie);
      expect(await errorOf('POST', `/courses/${pendingCourse.id}/submit`, pending.cookie)).toEqual({
        status: 403,
        code: 'ACCOUNT_PENDING',
      });
      const refused = await newUser({ role: 'teacher', status: 'refused' });
      const { course: refusedCourse } = await readyCourse(refused.cookie);
      expect(await errorOf('POST', `/courses/${refusedCourse.id}/submit`, refused.cookie)).toEqual({
        status: 403,
        code: 'ACCOUNT_REFUSED',
      });

      const { course } = await readyCourse(teacher.cookie);
      for (const cookie of [otherTeacher.cookie, admin.cookie]) {
        expect(await errorOf('POST', `/courses/${course.id}/submit`, cookie)).toEqual({
          status: 403,
          code: 'FORBIDDEN',
        });
      }
      expect(await errorOf('POST', `/courses/${course.id}/submit`, undefined)).toEqual({
        status: 401,
        code: 'UNAUTHENTICATED',
      });
      expect(await errorOf('POST', `/courses/${UNKNOWN_ID}/submit`, teacher.cookie)).toEqual({
        status: 404,
        code: 'NOT_FOUND',
      });
      expect(await errorOf('POST', '/courses/not-a-uuid/submit', teacher.cookie)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });

      for (const id of [pendingCourse.id, refusedCourse.id, course.id]) {
        expect(await statusOf(id)).toBe('draft');
      }
    });

    it('refuses incomplete content (409 naming the lesson), then submits and locks the course', async () => {
      const course = await createCourse(teacher.cookie);
      expect(await submitError(course.id, teacher.cookie)).toMatchObject({
        status: 409,
        code: 'INVALID_STATE',
        details: { reason: 'no_lessons' },
      });
      // A module without lessons is still no lesson.
      const module = await createModule(teacher.cookie, course.id);
      expect((await submitError(course.id, teacher.cookie)).details).toEqual({
        reason: 'no_lessons',
      });

      const qcm = await createLesson(teacher.cookie, module.id, {
        type: 'qcm',
        title: 'QCM : bruits du cœur',
      });
      expect(await submitError(course.id, teacher.cookie)).toEqual({
        status: 409,
        code: 'INVALID_STATE',
        message: expect.stringContaining('QCM : bruits du cœur'),
        details: {
          reason: 'qcm_without_questions',
          lessonId: qcm.id,
          lessonTitle: 'QCM : bruits du cœur',
        },
      });
      await saveQcm(teacher.cookie, qcm.id);

      const fileLessons = [
        { title: 'Vidéo ECG', type: 'video', ext: 'mp4', contentType: 'video/mp4' },
        { title: 'Diapositives ECG', type: 'slides', ext: 'pdf', contentType: 'application/pdf' },
        { title: 'Polycopié ECG', type: 'file', ext: 'pdf', contentType: 'application/pdf' },
      ];
      for (const { title, type, ext, contentType } of fileLessons) {
        const lesson = await createLesson(teacher.cookie, module.id, { type, title });
        expect(await submitError(course.id, teacher.cookie)).toMatchObject({
          status: 409,
          code: 'INVALID_STATE',
          message: expect.stringContaining(title),
          details: { reason: 'missing_file', lessonId: lesson.id, lessonTitle: title },
        });
        const fileKey = `courses/${course.id}/${randomUUID()}.${ext}`;
        fakeStorage.put(fileKey, { size: MB, contentType });
        const patched = await call('PATCH', `/lessons/${lesson.id}`, teacher.cookie, { fileKey });
        expect(patched.status).toBe(200);
      }

      // The API never stores a link lesson without a URL; guard against such rows anyway.
      const link = await createLesson(teacher.cookie, module.id, {
        type: 'link',
        title: 'Recommandations ESC',
        externalUrl: 'https://www.escardio.org/Guidelines',
      });
      await db.update(lessons).set({ externalUrl: null }).where(eq(lessons.id, link.id));
      expect((await submitError(course.id, teacher.cookie)).details).toEqual({
        reason: 'missing_url',
        lessonId: link.id,
        lessonTitle: 'Recommandations ESC',
      });
      const fixed = await call('PATCH', `/lessons/${link.id}`, teacher.cookie, {
        externalUrl: 'https://www.escardio.org/Guidelines',
      });
      expect(fixed.status).toBe(200);
      expect(await statusOf(course.id)).toBe('draft');

      const response = await call('POST', `/courses/${course.id}/submit`, teacher.cookie);
      expect(response.status).toBe(200);
      expect(response.body).not.toHaveProperty('data');
      const submitted = submitTeacherCourseResponseSchema.parse(response.body);
      expect(submitted).toMatchObject({ id: course.id, status: 'pending_review', lessonCount: 5 });
      expect(await statusOf(course.id)).toBe('pending_review');

      // Locked while pending review: edits and a second submit are refused.
      expect(
        await errorOf('PATCH', `/courses/${course.id}`, teacher.cookie, { title: 'Nouveau' }),
      ).toEqual({ status: 409, code: 'INVALID_STATE' });
      expect(
        await errorOf('PUT', `/lessons/${qcm.id}/qcm`, teacher.cookie, qcmFixtures.builderInput),
      ).toEqual({ status: 409, code: 'INVALID_STATE' });
      const again = await submitError(course.id, teacher.cookie);
      expect(again).toMatchObject({ status: 409, code: 'INVALID_STATE' });
      expect(again.details).toBeUndefined();

      // Published courses cannot be submitted either.
      await setStatus(course.id, 'published');
      expect(await errorOf('POST', `/courses/${course.id}/submit`, teacher.cookie)).toEqual({
        status: 409,
        code: 'INVALID_STATE',
      });
      expect(await statusOf(course.id)).toBe('published');
    });

    it('submits a refused course again, after edits or as it is', async () => {
      const { course, module } = await readyCourse(teacher.cookie);
      await db.update(courses).set({ status: 'refused' }).where(eq(courses.id, course.id));
      await db.insert(courseReviews).values({
        courseId: course.id,
        decision: 'refused',
        comment: 'Ajoutez un QCM',
        reviewedBy: admin.id,
      });

      // The edit moves it back to draft; it must still be complete to submit.
      const qcm = await createLesson(teacher.cookie, module.id, {
        type: 'qcm',
        title: 'QCM final',
      });
      expect(await statusOf(course.id)).toBe('draft');
      expect((await submitError(course.id, teacher.cookie)).details).toMatchObject({
        reason: 'qcm_without_questions',
        lessonId: qcm.id,
      });
      await saveQcm(teacher.cookie, qcm.id);
      const response = await call('POST', `/courses/${course.id}/submit`, teacher.cookie);
      expect(response.status).toBe(200);
      expect(submitTeacherCourseResponseSchema.parse(response.body)).toMatchObject({
        status: 'pending_review',
        latestReview: { decision: 'refused', comment: 'Ajoutez un QCM' },
      });

      // A refused course can also be submitted again without changes.
      const { course: unchanged } = await readyCourse(teacher.cookie);
      await db.update(courses).set({ status: 'refused' }).where(eq(courses.id, unchanged.id));
      const direct = await call('POST', `/courses/${unchanged.id}/submit`, teacher.cookie);
      expect(direct.status).toBe(200);
      expect(direct.body).toMatchObject({ status: 'pending_review' });
    });
  });
});
