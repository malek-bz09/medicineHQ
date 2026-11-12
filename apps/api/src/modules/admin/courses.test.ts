import {
  adminCourseDetailSchema,
  adminCourseListSchema,
  apiErrorSchema,
  courseListSchema,
  qcmFixtures,
  teacherCourseDetailSchema,
  teacherLessonSchema,
  teacherModuleSchema,
  type AdminCourseDetail,
  type TeacherCourseDetail,
} from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import { courseReviews, courses, fields, lessons, modules, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SYSTEM_TEACHER_EMAIL, SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { app } from '../../index';
import { testOutbox, type MailKind } from '../../services/mail';
import { setStorageForTests, type Storage } from '../../services/storage';
import { hasTestDatabase } from '../../test/db';
import { createFakeStorage, FAKE_SIGNATURE } from '../../test/storage';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

const MB = 1024 * 1024;
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const WEB_URL = 'http://localhost:3000'; // = WEB_URL in vitest.config.ts

type Action = 'publish' | 'refuse' | 'unpublish';

// Users sign up through Better Auth (password hashing): allow 30 s per test.
describe.skipIf(!hasTestDatabase)('admin course review queue (#33)', { timeout: 30_000 }, () => {
  const fakeStorage = createFakeStorage();
  let previousStorage: Storage;
  const createdUsers: string[] = [];
  const createdCourses: string[] = [];
  let teacher: TestUser;
  let reviewer: TestUser;
  let student: TestUser;
  let fieldId = '';
  // A unique word per run finds this file's courses in the catalogue.
  const tag = randomUUID().slice(0, 8);

  async function newUser(options: Parameters<typeof createTestUser>[0]): Promise<TestUser> {
    const created = await createTestUser(options);
    createdUsers.push(created.id);
    return created;
  }

  async function call(method: string, path: string, cookie: string | undefined, body?: unknown) {
    const response = await app.request(`/api${path}`, {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        origin: TEST_ORIGIN,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    return { status: response.status, text, body: (text ? JSON.parse(text) : null) as unknown };
  }

  async function errorOf(method: string, path: string, cookie: string | undefined, body?: unknown) {
    const response = await call(method, path, cookie, body);
    return { status: response.status, code: apiErrorSchema.parse(response.body).code };
  }

  async function act(action: Action, courseId: string, body?: unknown, cookie = reviewer.cookie) {
    return call('POST', `/admin/courses/${courseId}/${action}`, cookie, body);
  }

  async function actOk(action: Action, courseId: string, body?: unknown) {
    const response = await act(action, courseId, body);
    expect(response.status).toBe(200);
    expect(response.body).not.toHaveProperty('data');
    return adminCourseDetailSchema.parse(response.body);
  }

  async function detail(courseId: string): Promise<AdminCourseDetail> {
    const response = await call('GET', `/admin/courses/${courseId}`, reviewer.cookie);
    expect(response.status).toBe(200);
    return adminCourseDetailSchema.parse(response.body);
  }

  async function queue(status?: string) {
    const query = new URLSearchParams({ pageSize: '100', ...(status ? { status } : {}) });
    const response = await call('GET', `/admin/courses?${query}`, reviewer.cookie);
    expect(response.status).toBe(200);
    return adminCourseListSchema.parse(response.body);
  }

  async function catalogueIds(): Promise<string[]> {
    const response = await call('GET', `/courses?pageSize=100&q=${tag}`, student.cookie);
    expect(response.status).toBe(200);
    return courseListSchema.parse(response.body).items.map((item) => item.id);
  }

  async function teacherView(courseId: string): Promise<TeacherCourseDetail> {
    const response = await call('GET', `/teacher/courses/${courseId}`, teacher.cookie);
    expect(response.status).toBe(200);
    return teacherCourseDetailSchema.parse(response.body);
  }

  function mailsTo(email: string, kind: MailKind) {
    return testOutbox.filter((message) => message.to === email && message.kind === kind);
  }

  /** A complete course built through the teacher API: article, uploaded video and QCM. */
  async function buildCourse(title: string): Promise<TeacherCourseDetail> {
    const created = await call('POST', '/teacher/courses', teacher.cookie, {
      title: `${title} ${tag}`,
      description: 'Un cours complet.',
      fieldId,
      format: 'mixed',
      category: 'theoretical',
    });
    expect(created.status).toBe(201);
    const course = teacherCourseDetailSchema.parse(created.body);
    createdCourses.push(course.id);

    const module = teacherModuleSchema.parse(
      (
        await call('POST', `/teacher/courses/${course.id}/modules`, teacher.cookie, {
          title: 'Chapitre 1',
        })
      ).body,
    );
    const addLesson = async (body: Record<string, unknown>) => {
      const response = await call(
        'POST',
        `/teacher/modules/${module.id}/lessons`,
        teacher.cookie,
        body,
      );
      expect(response.status).toBe(201);
      return teacherLessonSchema.parse(response.body);
    };
    await addLesson({ type: 'article', title: 'Résumé', articleBody: 'Le cœur a 4 cavités.' });
    const videoKey = `courses/${course.id}/${randomUUID()}.mp4`;
    fakeStorage.put(videoKey, { size: 10 * MB, contentType: 'video/mp4' });
    await addLesson({ type: 'video', title: 'Auscultation', fileKey: videoKey, durationSec: 600 });
    const qcm = await addLesson({ type: 'qcm', title: 'QCM' });
    const saved = await call(
      'PUT',
      `/teacher/lessons/${qcm.id}/qcm`,
      teacher.cookie,
      qcmFixtures.builderInput,
    );
    expect(saved.status).toBe(200);
    return course;
  }

  async function submit(courseId: string): Promise<void> {
    const response = await call('POST', `/teacher/courses/${courseId}/submit`, teacher.cookie);
    expect(response.status).toBe(200);
  }

  async function submittedCourse(title: string): Promise<TeacherCourseDetail> {
    const course = await buildCourse(title);
    await submit(course.id);
    return course;
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    previousStorage = setStorageForTests(fakeStorage);
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    fieldId = field!.id;
    teacher = await newUser({ role: 'teacher', status: 'validated' });
    reviewer = await newUser({
      role: 'admin',
      status: 'validated',
      permissions: ['review_courses'],
    });
    student = await newUser({ role: 'student', status: 'validated', academicYear: 2 });
  });

  afterAll(async () => {
    setStorageForTests(previousStorage);
    // course_reviews cascade with their course; delete courses before their reviewers.
    if (createdCourses.length) await db.delete(courses).where(inArray(courses.id, createdCourses));
    await db.delete(courses).where(inArray(courses.authorId, createdUsers));
    await db.delete(user).where(inArray(user.id, createdUsers));
  });

  it('needs review_courses (403 MISSING_PERMISSION) and an admin', async () => {
    const accountsOnly = await newUser({
      role: 'admin',
      status: 'validated',
      permissions: ['review_accounts'],
    });
    const course = await buildCourse('Permissions');
    for (const [method, path, body] of [
      ['GET', '/admin/courses', undefined],
      ['GET', `/admin/courses/${course.id}`, undefined],
      ['POST', `/admin/courses/${course.id}/publish`, undefined],
      ['POST', `/admin/courses/${course.id}/refuse`, { comment: 'Non' }],
      ['POST', `/admin/courses/${course.id}/unpublish`, { comment: 'Non' }],
    ] as const) {
      expect(await errorOf(method, path, accountsOnly.cookie, body)).toEqual({
        status: 403,
        code: 'MISSING_PERMISSION',
      });
      expect(await errorOf(method, path, teacher.cookie, body)).toEqual({
        status: 403,
        code: 'FORBIDDEN',
      });
      expect(await errorOf(method, path, undefined, body)).toEqual({
        status: 401,
        code: 'UNAUTHENTICATED',
      });
    }
  });

  it('lists pending courses oldest first, paginated, with author and submittedAt', async () => {
    const first = await submittedCourse('Queue A');
    const second = await submittedCourse('Queue B');
    const draft = await buildCourse('Queue draft');

    const pending = await queue();
    expect(pending).toMatchObject({ page: 1, pageSize: 100 });
    expect(pending.total).toBeGreaterThanOrEqual(2);
    const ids = pending.items.map((item) => item.id);
    expect(ids.indexOf(first.id)).toBeGreaterThanOrEqual(0);
    expect(ids.indexOf(first.id)).toBeLessThan(ids.indexOf(second.id));
    expect(ids).not.toContain(draft.id);

    const item = pending.items.find((row) => row.id === first.id)!;
    expect(item).toMatchObject({
      status: 'pending_review',
      source: 'teacher',
      author: { id: teacher.id, email: teacher.email },
      lessonCount: 3,
      latestReview: null,
      publishedAt: null,
    });
    expect(item.submittedAt).toBe(item.updatedAt);

    const drafts = await queue('draft');
    const draftItem = drafts.items.find((row) => row.id === draft.id);
    expect(draftItem?.submittedAt).toBeNull();

    expect(await errorOf('GET', '/admin/courses?status=removed', reviewer.cookie)).toEqual({
      status: 400,
      code: 'VALIDATION',
    });
  });

  it('returns the full course with QCM answers and signed file URLs', async () => {
    const course = await submittedCourse('Detail');
    const view = await detail(course.id);
    expect(view).toMatchObject({
      id: course.id,
      status: 'pending_review',
      source: 'teacher',
      author: { id: teacher.id },
      reviews: [],
    });
    const [article, video, qcm] = view.modules[0]!.lessons;
    expect(article).toMatchObject({ type: 'article', fileUrl: null, qcm: null });
    expect(video).toMatchObject({ type: 'video', qcm: null });
    expect(video!.fileUrl).toContain(FAKE_SIGNATURE);
    expect(video!.fileUrl).toContain(video!.fileKey);
    expect(qcm!.type).toBe('qcm');
    expect(qcm!.fileUrl).toBeNull();
    expect(qcm!.qcm!.questions).toHaveLength(2);
    expect(qcm!.qcm!.questions[0]).toMatchObject({
      text: qcmFixtures.builderInput.questions[0]!.text,
      explanation: qcmFixtures.builderInput.questions[0]!.explanation,
      options: [
        { text: 'Mitrale et tricuspide', isCorrect: true },
        { text: 'Aortique et pulmonaire', isCorrect: false },
      ],
    });

    expect(await errorOf('GET', `/admin/courses/${UNKNOWN_ID}`, reviewer.cookie)).toEqual({
      status: 404,
      code: 'NOT_FOUND',
    });
    expect(await errorOf('GET', '/admin/courses/not-a-uuid', reviewer.cookie)).toEqual({
      status: 400,
      code: 'VALIDATION',
    });
  });

  it('refuses with a comment, records the reviewer, emails the teacher; then publishes after resubmission', async () => {
    const course = await submittedCourse('Refus');

    expect(
      await errorOf('POST', `/admin/courses/${course.id}/refuse`, reviewer.cookie, {}),
    ).toEqual({ status: 400, code: 'VALIDATION' });
    expect(
      await errorOf('POST', `/admin/courses/${course.id}/refuse`, reviewer.cookie, {
        comment: '   ',
      }),
    ).toEqual({ status: 400, code: 'VALIDATION' });

    const comment = 'Ajoutez une vidéo sur les souffles.';
    const refused = await actOk('refuse', course.id, { comment: `  ${comment}  ` });
    expect(refused).toMatchObject({
      status: 'refused',
      submittedAt: null,
      latestReview: { decision: 'refused', comment },
    });
    expect(refused.reviews).toHaveLength(1);
    expect(refused.reviews[0]).toMatchObject({
      decision: 'refused',
      comment,
      reviewedBy: { id: reviewer.id },
    });

    const rows = await db
      .select({
        decision: courseReviews.decision,
        comment: courseReviews.comment,
        reviewedBy: courseReviews.reviewedBy,
      })
      .from(courseReviews)
      .where(eq(courseReviews.courseId, course.id));
    expect(rows).toEqual([{ decision: 'refused', comment, reviewedBy: reviewer.id }]);

    const mails = mailsTo(teacher.email, 'course_refused');
    const mail = mails.find((message) => message.text.includes(`${course.title}`));
    expect(mail).toBeDefined();
    expect(mail!.locale).toBe('fr');
    expect(mail!.text).toContain(comment);

    // The teacher sees the comment.
    expect((await teacherView(course.id)).latestReview).toMatchObject({
      decision: 'refused',
      comment,
    });

    // Only pending courses can be refused or published.
    expect((await act('refuse', course.id, { comment: 'Encore' })).status).toBe(409);
    expect(await errorOf('POST', `/admin/courses/${course.id}/publish`, reviewer.cookie)).toEqual({
      status: 409,
      code: 'INVALID_STATE',
    });

    // Resubmitted unchanged (D-39), then published.
    await submit(course.id);
    expect((await detail(course.id)).status).toBe('pending_review');
    const before = Date.now();
    const published = await actOk('publish', course.id);
    expect(published.status).toBe('published');
    expect(Date.parse(published.publishedAt!)).toBeGreaterThanOrEqual(before - 1000);
    expect(published.latestReview).toMatchObject({ decision: 'published', comment: null });
    expect(published.reviews.map((review) => review.decision)).toEqual(['published', 'refused']);

    const publishedMail = mailsTo(teacher.email, 'course_published').find((message) =>
      message.text.includes(`${WEB_URL}/fr/courses/${course.slug}`),
    );
    expect(publishedMail).toBeDefined();
    expect(await catalogueIds()).toContain(course.id);
  });

  it('unpublishes a published course back to draft with a comment', async () => {
    const course = await submittedCourse('Retrait');
    await actOk('publish', course.id);
    expect(await catalogueIds()).toContain(course.id);

    expect(
      await errorOf('POST', `/admin/courses/${course.id}/unpublish`, reviewer.cookie, {}),
    ).toEqual({ status: 400, code: 'VALIDATION' });

    const comment = 'Contenu obsolète, à mettre à jour.';
    const unpublished = await actOk('unpublish', course.id, { comment });
    expect(unpublished).toMatchObject({
      status: 'draft',
      publishedAt: null,
      latestReview: { decision: 'unpublished', comment },
    });
    expect(unpublished.reviews[0]).toMatchObject({
      decision: 'unpublished',
      reviewedBy: { id: reviewer.id },
    });
    expect(await catalogueIds()).not.toContain(course.id);

    const mail = mailsTo(teacher.email, 'course_unpublished').find((message) =>
      message.text.includes(comment),
    );
    expect(mail).toBeDefined();
    expect(mail!.text).toContain(course.title);

    expect(
      await errorOf('POST', `/admin/courses/${course.id}/unpublish`, reviewer.cookie, {
        comment,
      }),
    ).toEqual({ status: 409, code: 'INVALID_STATE' });
    // The teacher can edit and submit it again.
    await submit(course.id);
  });

  it('answers 409 to publishing a draft and 404 to an unknown course', async () => {
    const draft = await buildCourse('Brouillon');
    expect(await errorOf('POST', `/admin/courses/${draft.id}/publish`, reviewer.cookie)).toEqual({
      status: 409,
      code: 'INVALID_STATE',
    });
    expect(
      await errorOf('POST', `/admin/courses/${draft.id}/unpublish`, reviewer.cookie, {
        comment: 'Non',
      }),
    ).toEqual({ status: 409, code: 'INVALID_STATE' });
    expect((await detail(draft.id)).reviews).toEqual([]);
    expect(await db.$count(courseReviews, eq(courseReviews.courseId, draft.id))).toBe(0);

    for (const [action, body] of [
      ['publish', undefined],
      ['refuse', { comment: 'Non' }],
      ['unpublish', { comment: 'Non' }],
    ] as const) {
      expect(
        await errorOf('POST', `/admin/courses/${UNKNOWN_ID}/${action}`, reviewer.cookie, body),
      ).toEqual({
        status: 404,
        code: 'NOT_FOUND',
      });
    }
  });

  it('unpublishes and republishes an imported playlist course without emailing', async () => {
    const [imported] = await db
      .insert(courses)
      .values({
        slug: `import-${tag}`,
        title: `Import ${tag}`,
        description: 'Playlist importée.',
        fieldId,
        category: 'theoretical',
        format: 'video',
        authorId: SYSTEM_TEACHER_ID,
        source: 'youtube_playlist',
        youtubePlaylistId: `PL${tag}`,
        status: 'published',
        publishedAt: new Date(),
      })
      .returning({ id: courses.id });
    createdCourses.push(imported!.id);
    const [module] = await db
      .insert(modules)
      .values({ courseId: imported!.id, title: 'Playlist', position: 0 })
      .returning({ id: modules.id });
    await db.insert(lessons).values({
      moduleId: module!.id,
      title: 'Vidéo 1',
      type: 'youtube',
      position: 0,
      youtubeVideoId: 'abc123',
    });
    const outboxBefore = testOutbox.length;

    const unpublished = await actOk('unpublish', imported!.id, { comment: 'Vidéos privées' });
    expect(unpublished).toMatchObject({
      status: 'draft',
      source: 'youtube_playlist',
      author: { id: SYSTEM_TEACHER_ID },
    });
    expect(await catalogueIds()).not.toContain(imported!.id);

    const republished = await actOk('publish', imported!.id);
    expect(republished.status).toBe('published');
    expect(await catalogueIds()).toContain(imported!.id);
    expect(republished.reviews.map((review) => review.decision)).toEqual([
      'published',
      'unpublished',
    ]);
    expect(testOutbox.slice(outboxBefore).some((m) => m.to === SYSTEM_TEACHER_EMAIL)).toBe(false);
  });
});
