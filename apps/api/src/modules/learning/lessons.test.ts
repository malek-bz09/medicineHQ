import {
  apiErrorSchema,
  continueLearningSchema,
  lessonContentSchema,
  lessonProgressSchema,
  type LessonType,
} from '@mhq/contracts';
import { and, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi, type MockInstance } from 'vitest';
import { db } from '../../db/client';
import {
  courseAccessGrants,
  courses,
  enrollments,
  fields,
  lessonProgress,
  lessons,
  modules,
  user,
} from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { app } from '../../index';
import { setStorageForTests, type SignDownloadInput, type Storage } from '../../services/storage';
import { hasTestDatabase } from '../../test/db';
import { createFakeStorage } from '../../test/storage';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';
import { reachesVideoCompletion } from './lessons';

describe('reachesVideoCompletion', () => {
  it('completes at 90 % of a known duration only', () => {
    expect(reachesVideoCompletion(1140, 1260)).toBe(true);
    expect(reachesVideoCompletion(1134, 1260)).toBe(true);
    expect(reachesVideoCompletion(1133, 1260)).toBe(false);
    expect(reachesVideoCompletion(5000, null)).toBe(false);
    expect(reachesVideoCompletion(0, 0)).toBe(false);
  });
});

const SLUGS = {
  theoretical: 'lessons-theoretical',
  practical: 'lessons-practical-y3',
  draft: 'lessons-draft',
  authored: 'lessons-authored-paid',
};
const FAKE_SIGNATURE = 'fake-lesson-signature-0000';
const MISSING_ID = '00000000-0000-4000-8000-000000000000';
const VIDEO_KEY = 'lessons/test/demo-video.mp4';
const EXTERNAL_URL = 'https://guidelines.example.org/cardio?section=2';

type LessonValues = {
  title: string;
  type: LessonType;
  youtubeVideoId?: string;
  durationSec?: number | null;
  fileKey?: string;
  articleBody?: string;
  externalUrl?: string;
  description?: string;
};

describe.skipIf(!hasTestDatabase)('lesson content and progress', () => {
  const courseIds = { theoretical: '', practical: '', draft: '' };
  const lessonIds = {
    youtube: '',
    youtubeNoDuration: '',
    article: '',
    slides: '',
    file: '',
    fileWithoutKey: '',
    qcm: '',
    video: '',
    videoNoDuration: '',
    link: '',
    practical: '',
    draft: '',
  };
  const users: TestUser[] = [];
  const signed: SignDownloadInput[] = [];
  let previousStorage: Storage;
  let logSpies: MockInstance[] = [];

  async function newUser(options: Parameters<typeof createTestUser>[0]) {
    const created = await createTestUser(options);
    users.push(created);
    return created;
  }

  async function insertCourse(
    slug: string,
    values: {
      category: 'theoretical' | 'practical';
      academicYear: number | null;
      priceDzd?: number;
      authorId?: string;
    },
    status: 'published' | 'draft' = 'published',
  ) {
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    const [course] = await db
      .insert(courses)
      .values({
        slug,
        title: `Title ${slug}`,
        description: '-',
        fieldId: field!.id,
        category: values.category,
        academicYear: values.academicYear,
        priceDzd: values.priceDzd ?? 0,
        format: 'mixed',
        authorId: values.authorId ?? SYSTEM_TEACHER_ID,
        status,
        publishedAt: status === 'published' ? new Date() : null,
      })
      .returning({ id: courses.id });
    return course!.id;
  }

  async function insertLessons(courseId: string, values: LessonValues[]) {
    const [module] = await db
      .insert(modules)
      .values({ courseId, title: 'Module', position: 0 })
      .returning({ id: modules.id });
    const rows = await db
      .insert(lessons)
      .values(values.map((lesson, position) => ({ ...lesson, moduleId: module!.id, position })))
      .returning({ id: lessons.id, position: lessons.position });
    return rows.sort((a, b) => a.position - b.position).map((row) => row.id);
  }

  async function removeFixtures() {
    // Modules, lessons, enrollments and progress cascade from courses and users.
    await db.delete(courses).where(inArray(courses.slug, Object.values(SLUGS)));
    if (users.length > 0) {
      await db.delete(user).where(
        inArray(
          user.id,
          users.map((u) => u.id),
        ),
      );
    }
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    await removeFixtures();
    previousStorage = setStorageForTests({
      ...createFakeStorage(),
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

    courseIds.theoretical = await insertCourse(SLUGS.theoretical, {
      category: 'theoretical',
      academicYear: null,
    });
    courseIds.practical = await insertCourse(SLUGS.practical, {
      category: 'practical',
      academicYear: 3,
      priceDzd: 2500,
    });
    courseIds.draft = await insertCourse(
      SLUGS.draft,
      { category: 'theoretical', academicYear: null },
      'draft',
    );
    [
      lessonIds.youtube,
      lessonIds.youtubeNoDuration,
      lessonIds.article,
      lessonIds.slides,
      lessonIds.file,
      lessonIds.fileWithoutKey,
      lessonIds.qcm,
      lessonIds.video,
      lessonIds.videoNoDuration,
      lessonIds.link,
    ] = (await insertLessons(courseIds.theoretical, [
      { title: 'Cardiac cycle', type: 'youtube', youtubeVideoId: 'vid-1260', durationSec: 1260 },
      { title: 'No duration', type: 'youtube', youtubeVideoId: 'vid-unknown', durationSec: null },
      { title: 'Summary', type: 'article', articleBody: 'Article body' },
      { title: 'Slides', type: 'slides', fileKey: 'courses/test/slides.pdf' },
      { title: 'Handout', type: 'file', fileKey: 'courses/test/handout.docx' },
      { title: 'File not uploaded', type: 'file' },
      { title: 'Quiz', type: 'qcm' },
      {
        title: 'Uploaded video',
        type: 'video',
        fileKey: VIDEO_KEY,
        durationSec: 600,
        description: 'Watch the demo',
      },
      { title: 'Video without duration', type: 'video', fileKey: VIDEO_KEY, durationSec: null },
      { title: 'Guidelines', type: 'link', externalUrl: EXTERNAL_URL, description: 'Read §2' },
    ])) as [string, string, string, string, string, string, string, string, string, string];
    [lessonIds.practical] = (await insertLessons(courseIds.practical, [
      { title: 'Practical', type: 'article', articleBody: 'Body' },
    ])) as [string];
    [lessonIds.draft] = (await insertLessons(courseIds.draft, [
      { title: 'Draft', type: 'article', articleBody: 'Body' },
    ])) as [string];
  });

  afterAll(async () => {
    setStorageForTests(previousStorage);
    // Never a signed URL in any log line (C-25).
    const logged = logSpies.flatMap((spy) => spy.mock.calls.flat().map(String)).join('\n');
    for (const spy of logSpies) spy.mockRestore();
    expect(logged).not.toContain(FAKE_SIGNATURE);
    expect(logged).not.toContain('signed.test');
    await removeFixtures();
  });

  const getLesson = (lessonId: string, cookie?: string) =>
    app.request(`/api/lessons/${lessonId}`, { headers: cookie ? { cookie } : {} });

  const putProgress = (lessonId: string, body: unknown, cookie?: string) =>
    app.request(`/api/lessons/${lessonId}/progress`, {
      method: 'PUT',
      headers: {
        ...(cookie ? { cookie } : {}),
        origin: TEST_ORIGIN,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });

  async function codeOf(response: Response) {
    return apiErrorSchema.parse(await response.json()).code;
  }

  async function content(lessonId: string, cookie: string) {
    const response = await getLesson(lessonId, cookie);
    expect(response.status).toBe(200);
    return lessonContentSchema.parse(await response.json());
  }

  async function progress(lessonId: string, body: unknown, cookie: string) {
    const response = await putProgress(lessonId, body, cookie);
    expect(response.status).toBe(200);
    return lessonProgressSchema.parse(await response.json());
  }

  async function enrolledStudent(academicYear = 3, courseId = courseIds.theoretical) {
    const student = await newUser({ academicYear });
    await db.insert(enrollments).values({ userId: student.id, courseId });
    return student;
  }

  async function progressRows(userId: string) {
    return db
      .select({ lessonId: lessonProgress.lessonId })
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, userId));
  }

  describe('access', () => {
    it('answers 403 NOT_ENROLLED to a validated student who is not enrolled', async () => {
      const student = await newUser({ academicYear: 3 });
      const signedBefore = signed.length;
      for (const lessonId of [
        lessonIds.youtube,
        lessonIds.slides,
        lessonIds.video,
        lessonIds.link,
      ]) {
        const response = await getLesson(lessonId, student.cookie);
        expect(response.status).toBe(403);
        expect(await codeOf(response)).toBe('NOT_ENROLLED');
      }
      const write = await putProgress(lessonIds.article, { completed: true }, student.cookie);
      expect(write.status).toBe(403);
      expect(await codeOf(write)).toBe('NOT_ENROLLED');
      expect(signed.length).toBe(signedBefore);
      expect(await progressRows(student.id)).toEqual([]);
    });

    it('re-checks the account status and year rule for enrolled users (D-25)', async () => {
      const cases = [
        { options: { academicYear: 3, status: 'pending' as const }, code: 'ACCOUNT_PENDING' },
        { options: { academicYear: 3, status: 'refused' as const }, code: 'ACCOUNT_REFUSED' },
        {
          options: { role: 'teacher' as const, status: 'pending' as const },
          code: 'ACCOUNT_PENDING',
        },
      ];
      for (const { options, code } of cases) {
        const viewer = await newUser(options);
        await db.insert(enrollments).values({ userId: viewer.id, courseId: courseIds.theoretical });
        const read = await getLesson(lessonIds.article, viewer.cookie);
        expect(read.status).toBe(403);
        expect(await codeOf(read)).toBe(code);
        const write = await putProgress(lessonIds.article, { completed: true }, viewer.cookie);
        expect(write.status).toBe(403);
        expect(await codeOf(write)).toBe(code);
        expect(await progressRows(viewer.id)).toEqual([]);
      }

      // Enrolled earlier, now below the course year (e.g. a corrected profile).
      const year2 = await enrolledStudent(2, courseIds.practical);
      const response = await getLesson(lessonIds.practical, year2.cookie);
      expect(response.status).toBe(403);
      expect(await codeOf(response)).toBe('YEAR_REQUIRED');
    });

    it('answers 401 without a session and 403 ONBOARDING_REQUIRED to an incomplete account', async () => {
      const anonymous = await getLesson(lessonIds.article);
      expect(anonymous.status).toBe(401);
      expect(await codeOf(anonymous)).toBe('UNAUTHENTICATED');
      const anonymousWrite = await putProgress(lessonIds.article, { completed: true });
      expect(anonymousWrite.status).toBe(401);

      const incomplete = await newUser({ status: 'incomplete' });
      const response = await getLesson(lessonIds.article, incomplete.cookie);
      expect(response.status).toBe(403);
      expect(await codeOf(response)).toBe('ONBOARDING_REQUIRED');
    });

    it('lets admins open lessons and save progress without enrolling', async () => {
      for (const role of ['admin', 'super_admin'] as const) {
        const admin = await newUser({ role });
        const lesson = await content(lessonIds.practical, admin.cookie);
        expect(lesson).toMatchObject({ type: 'article', articleBody: 'Body' });
        expect(
          (await progress(lessonIds.practical, { completed: true }, admin.cookie)).completed,
        ).toBe(true);
      }
    });

    it('lets an enrolled validated teacher follow a practical course (D-26)', async () => {
      const teacher = await newUser({ role: 'teacher' });
      await db
        .insert(courseAccessGrants)
        .values({ userId: teacher.id, courseId: courseIds.practical });
      await db.insert(enrollments).values({ userId: teacher.id, courseId: courseIds.practical });
      expect((await content(lessonIds.practical, teacher.cookie)).type).toBe('article');
    });

    it('answers 403 PAYMENT_REQUIRED on a paid lesson once the grant is revoked (D-27)', async () => {
      const student = await enrolledStudent(3, courseIds.practical);
      await db
        .insert(courseAccessGrants)
        .values({ userId: student.id, courseId: courseIds.practical });
      expect((await content(lessonIds.practical, student.cookie)).type).toBe('article');

      await db
        .delete(courseAccessGrants)
        .where(
          and(
            eq(courseAccessGrants.userId, student.id),
            eq(courseAccessGrants.courseId, courseIds.practical),
          ),
        );
      const read = await getLesson(lessonIds.practical, student.cookie);
      expect(read.status).toBe(403);
      expect(await codeOf(read)).toBe('PAYMENT_REQUIRED');
      const write = await putProgress(lessonIds.practical, { completed: true }, student.cookie);
      expect(write.status).toBe(403);
      expect(await codeOf(write)).toBe('PAYMENT_REQUIRED');
    });

    it('lets the author open their own paid lesson without a grant or an enrollment', async () => {
      const author = await newUser({ role: 'teacher' });
      const courseId = await insertCourse(SLUGS.authored, {
        category: 'practical',
        academicYear: 6,
        priceDzd: 1000,
        authorId: author.id,
      });
      const [lessonId] = (await insertLessons(courseId, [
        { title: 'Own lesson', type: 'article', articleBody: 'Mine' },
      ])) as [string];
      expect(await content(lessonId, author.cookie)).toMatchObject({ articleBody: 'Mine' });
    });

    it('answers 404 for a lesson of an unpublished course or a missing lesson, 400 for a bad id', async () => {
      const admin = await newUser({ role: 'admin' });
      for (const lessonId of [lessonIds.draft, MISSING_ID]) {
        const read = await getLesson(lessonId, admin.cookie);
        expect(read.status).toBe(404);
        expect(await codeOf(read)).toBe('NOT_FOUND');
        const write = await putProgress(lessonId, { completed: true }, admin.cookie);
        expect(write.status).toBe(404);
        expect(await codeOf(write)).toBe('NOT_FOUND');
      }
      const malformed = await getLesson('not-a-uuid', admin.cookie);
      expect(malformed.status).toBe(400);
      expect(await codeOf(malformed)).toBe('VALIDATION');
    });
  });

  describe('GET /lessons/:id', () => {
    it('returns the video ID and duration of a YouTube lesson, no envelope', async () => {
      const student = await enrolledStudent();
      const response = await getLesson(lessonIds.youtube, student.cookie);
      const raw = (await response.json()) as Record<string, unknown>;
      expect(raw).not.toHaveProperty('data');
      expect(lessonContentSchema.parse(raw)).toEqual({
        id: lessonIds.youtube,
        courseId: courseIds.theoretical,
        title: 'Cardiac cycle',
        type: 'youtube',
        youtubeVideoId: 'vid-1260',
        durationSec: 1260,
        positionSec: 0,
        completed: false,
      });
    });

    it('returns the article body', async () => {
      const student = await enrolledStudent();
      expect(await content(lessonIds.article, student.cookie)).toMatchObject({
        type: 'article',
        articleBody: 'Article body',
      });
    });

    it('returns a 5-minute signed URL for slides and files, null when no file is stored', async () => {
      const student = await enrolledStudent();
      signed.length = 0;
      const slides = await content(lessonIds.slides, student.cookie);
      expect(slides).toMatchObject({ type: 'slides' });
      expect(slides.type === 'slides' && slides.fileUrl).toContain('courses/test/slides.pdf');
      const file = await content(lessonIds.file, student.cookie);
      expect(file.type === 'file' && file.fileUrl).toContain('courses/test/handout.docx');
      expect(signed.map(({ key, expiresInSec }) => ({ key, expiresInSec }))).toEqual([
        { key: 'courses/test/slides.pdf', expiresInSec: 300 },
        { key: 'courses/test/handout.docx', expiresInSec: 300 },
      ]);
      expect(await content(lessonIds.fileWithoutKey, student.cookie)).toMatchObject({
        type: 'file',
        fileUrl: null,
      });
      expect(signed).toHaveLength(2);
    });

    it('returns a 5-minute signed URL, duration and description for an uploaded video', async () => {
      const student = await enrolledStudent();
      signed.length = 0;
      expect(await content(lessonIds.video, student.cookie)).toEqual({
        id: lessonIds.video,
        courseId: courseIds.theoretical,
        title: 'Uploaded video',
        type: 'video',
        description: 'Watch the demo',
        fileUrl: expect.stringContaining(VIDEO_KEY) as unknown as string,
        durationSec: 600,
        positionSec: 0,
        completed: false,
      });
      expect(signed.map(({ key, expiresInSec }) => ({ key, expiresInSec }))).toEqual([
        { key: VIDEO_KEY, expiresInSec: 300 },
      ]);
      expect(await content(lessonIds.videoNoDuration, student.cookie)).toMatchObject({
        type: 'video',
        description: null,
        durationSec: null,
      });
    });

    it('returns the external URL and description of a link lesson, signing nothing', async () => {
      const student = await enrolledStudent();
      signed.length = 0;
      expect(await content(lessonIds.link, student.cookie)).toEqual({
        id: lessonIds.link,
        courseId: courseIds.theoretical,
        title: 'Guidelines',
        type: 'link',
        description: 'Read §2',
        externalUrl: EXTERNAL_URL,
        positionSec: 0,
        completed: false,
      });
      expect(signed).toEqual([]);
    });

    it('never returns external URLs or file keys from the catalogue course detail', async () => {
      const student = await newUser({ academicYear: 3 });
      const response = await app.request(`/api/courses/${SLUGS.theoretical}`, {
        headers: { cookie: student.cookie },
      });
      expect(response.status).toBe(200);
      const raw = await response.text();
      expect(raw).toContain('Uploaded video');
      for (const secret of [
        VIDEO_KEY,
        EXTERNAL_URL,
        'guidelines.example.org',
        'courses/test/',
        'externalUrl',
        'fileKey',
        'fileUrl',
        'signed.test',
      ]) {
        expect(raw).not.toContain(secret);
      }
    });

    it('returns the basic fields of a QCM lesson (questions are covered in qcm.test.ts)', async () => {
      const student = await enrolledStudent();
      expect(await content(lessonIds.qcm, student.cookie)).toEqual({
        id: lessonIds.qcm,
        courseId: courseIds.theoretical,
        title: 'Quiz',
        type: 'qcm',
        positionSec: 0,
        completed: false,
        questions: [],
        bestScore: null,
      });
    });
  });

  describe('PUT /lessons/:id/progress', () => {
    it('resumes at a saved position of 315 s', async () => {
      const student = await enrolledStudent();
      expect(await progress(lessonIds.youtube, { positionSec: 315 }, student.cookie)).toEqual({
        lessonId: lessonIds.youtube,
        positionSec: 315,
        completed: false,
        completedAt: null,
      });
      expect(await content(lessonIds.youtube, student.cookie)).toMatchObject({
        positionSec: 315,
        completed: false,
      });
    });

    it('completes a 1260 s video at position 1140 (≥ 90 %), not at 1133', async () => {
      const student = await enrolledStudent();
      expect(
        (await progress(lessonIds.youtube, { positionSec: 1133 }, student.cookie)).completed,
      ).toBe(false);
      const saved = await progress(lessonIds.youtube, { positionSec: 1140 }, student.cookie);
      expect(saved).toMatchObject({ positionSec: 1140, completed: true });
      expect(await content(lessonIds.youtube, student.cookie)).toMatchObject({
        positionSec: 1140,
        completed: true,
      });
    });

    it('never completes a video without a known duration from its position', async () => {
      const student = await enrolledStudent();
      const saved = await progress(
        lessonIds.youtubeNoDuration,
        { positionSec: 50_000 },
        student.cookie,
      );
      expect(saved.completed).toBe(false);
      expect(
        (await progress(lessonIds.youtubeNoDuration, { completed: true }, student.cookie))
          .completed,
      ).toBe(true);
    });

    it('marks an article complete and keeps completion and its time on later writes', async () => {
      const student = await enrolledStudent();
      const first = await progress(lessonIds.article, { completed: true }, student.cookie);
      expect(first).toMatchObject({ positionSec: 0, completed: true });
      expect(first.completedAt).not.toBeNull();

      const again = await progress(lessonIds.article, { completed: true }, student.cookie);
      expect(again.completedAt).toBe(first.completedAt);
      const moved = await progress(lessonIds.article, { positionSec: 12 }, student.cookie);
      expect(moved).toEqual({ ...first, positionSec: 12 });
    });

    it('keeps the saved position when only completed is sent', async () => {
      const student = await enrolledStudent();
      await progress(lessonIds.youtube, { positionSec: 600 }, student.cookie);
      expect(await progress(lessonIds.youtube, { completed: true }, student.cookie)).toMatchObject({
        positionSec: 600,
        completed: true,
      });
    });

    it('completes a 600 s uploaded video at position 540 (≥ 90 %), not at 539', async () => {
      const student = await enrolledStudent();
      expect(await progress(lessonIds.video, { positionSec: 539 }, student.cookie)).toMatchObject({
        positionSec: 539,
        completed: false,
      });
      const saved = await progress(lessonIds.video, { positionSec: 540 }, student.cookie);
      expect(saved).toMatchObject({ positionSec: 540, completed: true });
      expect(saved.completedAt).not.toBeNull();

      // Rewinding keeps the completion and its first time.
      const rewound = await progress(lessonIds.video, { positionSec: 10 }, student.cookie);
      expect(rewound).toEqual({ ...saved, positionSec: 10 });
      expect(await content(lessonIds.video, student.cookie)).toMatchObject({
        positionSec: 10,
        completed: true,
      });
    });

    it('completes an uploaded video without a known duration only with completed: true', async () => {
      const student = await enrolledStudent();
      expect(
        (await progress(lessonIds.videoNoDuration, { positionSec: 50_000 }, student.cookie))
          .completed,
      ).toBe(false);
      expect(
        (await progress(lessonIds.videoNoDuration, { completed: true }, student.cookie)).completed,
      ).toBe(true);
    });

    it('completes a link lesson with { completed: true } and keeps the first completion time', async () => {
      const student = await enrolledStudent();
      const first = await progress(lessonIds.link, { completed: true }, student.cookie);
      expect(first).toMatchObject({ lessonId: lessonIds.link, completed: true });
      expect(first.completedAt).not.toBeNull();
      const again = await progress(lessonIds.link, { completed: true }, student.cookie);
      expect(again.completedAt).toBe(first.completedAt);
      expect(await content(lessonIds.link, student.cookie)).toMatchObject({ completed: true });
    });

    it('answers 409 INVALID_STATE for a QCM lesson and saves nothing', async () => {
      const student = await enrolledStudent();
      const response = await putProgress(lessonIds.qcm, { completed: true }, student.cookie);
      expect(response.status).toBe(409);
      expect(await codeOf(response)).toBe('INVALID_STATE');
      expect(await progressRows(student.id)).toEqual([]);
      const [enrollment] = await db
        .select({ lastLessonId: enrollments.lastLessonId })
        .from(enrollments)
        .where(
          and(eq(enrollments.userId, student.id), eq(enrollments.courseId, courseIds.theoretical)),
        );
      expect(enrollment?.lastLessonId).toBeNull();
    });

    it('answers 400 VALIDATION for an empty, negative or un-completing body', async () => {
      const student = await enrolledStudent();
      for (const body of [{}, { positionSec: -5 }, { completed: false }]) {
        const response = await putProgress(lessonIds.article, body, student.cookie);
        expect(response.status).toBe(400);
        expect(await codeOf(response)).toBe('VALIDATION');
      }
      expect(await progressRows(student.id)).toEqual([]);
    });

    it('updates the enrollment so /me/continue returns the lesson just written', async () => {
      const student = await enrolledStudent();
      const before = new Date();
      await progress(lessonIds.slides, { completed: true }, student.cookie);

      const [enrollment] = await db
        .select({
          lastLessonId: enrollments.lastLessonId,
          lastAccessedAt: enrollments.lastAccessedAt,
        })
        .from(enrollments)
        .where(
          and(eq(enrollments.userId, student.id), eq(enrollments.courseId, courseIds.theoretical)),
        );
      expect(enrollment?.lastLessonId).toBe(lessonIds.slides);
      expect(enrollment!.lastAccessedAt.getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000);

      const resume = await app.request('/api/me/continue', { headers: { cookie: student.cookie } });
      expect(continueLearningSchema.parse(await resume.json())).toMatchObject({
        courseSlug: SLUGS.theoretical,
        lessonId: lessonIds.slides,
        lessonTitle: 'Slides',
      });

      // A position write on another lesson moves "Continue learning" there.
      await progress(lessonIds.youtube, { positionSec: 30 }, student.cookie);
      const next = await app.request('/api/me/continue', { headers: { cookie: student.cookie } });
      expect(continueLearningSchema.parse(await next.json())?.lessonId).toBe(lessonIds.youtube);
    });
  });
});
