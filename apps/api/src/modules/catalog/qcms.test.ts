import {
  apiErrorSchema,
  continueLearningSchema,
  enrollmentListSchema,
  enrollmentResultSchema,
  qcmBankListSchema,
  type QcmBankList,
} from '@mhq/contracts';
import { inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import { courses, fields, lessons, modules, qcmOptions, qcmQuestions, user } from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { app } from '../../index';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

/** Unique token in every fixture course title, so `q` scopes the shared DB. */
const TOKEN = 'qcmbankzz';
const FIELD_SLUGS = ['qcm-bank-field-a', 'qcm-bank-field-b'];
const SLUGS = {
  theoretical: 'qcm-bank-theoretical',
  practical: 'qcm-bank-practical',
  draft: 'qcm-bank-draft',
  pending: 'qcm-bank-pending',
};
const SECRET = {
  question: 'Bank secret question text?',
  option: 'Bank secret option text',
  explanation: 'Bank secret explanation',
};

describe.skipIf(!hasTestDatabase)('QCM bank (spec §7 QCM bank)', () => {
  const fieldIds = { a: '', b: '' };
  const courseIds = { theoretical: '', practical: '', draft: '', pending: '' };
  const lessonIds = { cardio: '', empty: '', article: '', practical: '', draft: '', pending: '' };
  /** Question and option ids of the theoretical "cardio" QCM. */
  const cardio = { question: '', correct: '' };
  const users: TestUser[] = [];
  let browser: TestUser;

  async function newUser(options: Parameters<typeof createTestUser>[0]) {
    const created = await createTestUser(options);
    users.push(created);
    return created;
  }

  async function removeFixtures() {
    // Modules, lessons, questions, attempts and progress cascade from courses and users.
    await db.delete(courses).where(inArray(courses.slug, Object.values(SLUGS)));
    if (users.length > 0) {
      await db.delete(user).where(
        inArray(
          user.id,
          users.map((u) => u.id),
        ),
      );
    }
    await db.delete(fields).where(inArray(fields.slug, FIELD_SLUGS));
  }

  async function insertCourse(
    slug: string,
    values: Partial<typeof courses.$inferInsert> & { fieldId: string },
  ) {
    const [course] = await db
      .insert(courses)
      .values({
        slug,
        title: `Course ${slug} ${TOKEN}`,
        description: '-',
        format: 'qcm',
        category: 'theoretical',
        authorId: SYSTEM_TEACHER_ID,
        status: 'published',
        publishedAt: new Date(),
        ...values,
      })
      .returning({ id: courses.id });
    return course!.id;
  }

  async function insertLessons(
    courseId: string,
    values: { title: string; type: 'qcm' | 'article' }[],
  ) {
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

  async function insertQuestions(lessonId: string, count: number) {
    const created: { question: string; correct: string }[] = [];
    for (let position = 0; position < count; position++) {
      const [question] = await db
        .insert(qcmQuestions)
        .values({
          lessonId,
          position,
          text: `${SECRET.question} ${position}`,
          kind: 'single',
          explanation: SECRET.explanation,
        })
        .returning({ id: qcmQuestions.id });
      const [correct] = await db
        .insert(qcmOptions)
        .values([
          { questionId: question!.id, position: 0, text: `${SECRET.option} A`, isCorrect: true },
          { questionId: question!.id, position: 1, text: `${SECRET.option} B`, isCorrect: false },
        ])
        .returning({ id: qcmOptions.id });
      created.push({ question: question!.id, correct: correct!.id });
    }
    return created;
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    await removeFixtures();

    const insertedFields = await db
      .insert(fields)
      .values([
        { slug: FIELD_SLUGS[0]!, nameFr: 'Banque A', nameAr: 'أ' },
        { slug: FIELD_SLUGS[1]!, nameFr: 'Banque B', nameAr: 'ب' },
      ])
      .returning({ id: fields.id });
    fieldIds.a = insertedFields[0]!.id;
    fieldIds.b = insertedFields[1]!.id;

    courseIds.theoretical = await insertCourse(SLUGS.theoretical, {
      fieldId: fieldIds.a,
      publishedAt: new Date('2026-11-01T10:00:00Z'),
    });
    courseIds.practical = await insertCourse(SLUGS.practical, {
      fieldId: fieldIds.b,
      category: 'practical',
      academicYear: 3,
      priceDzd: 2500,
      publishedAt: new Date('2026-11-05T10:00:00Z'),
    });
    courseIds.draft = await insertCourse(SLUGS.draft, {
      fieldId: fieldIds.a,
      status: 'draft',
      publishedAt: null,
    });
    courseIds.pending = await insertCourse(SLUGS.pending, {
      fieldId: fieldIds.a,
      status: 'pending_review',
      publishedAt: null,
    });

    [lessonIds.cardio, lessonIds.empty, lessonIds.article] = (await insertLessons(
      courseIds.theoretical,
      [
        { title: 'Insuffisance cardiaque 100%_vrai', type: 'qcm' },
        { title: 'Empty quiz', type: 'qcm' },
        { title: 'Article', type: 'article' },
      ],
    )) as [string, string, string];
    [lessonIds.practical] = (await insertLessons(courseIds.practical, [
      { title: 'ECG quiz', type: 'qcm' },
    ])) as [string];
    [lessonIds.draft] = (await insertLessons(courseIds.draft, [
      { title: 'Draft quiz', type: 'qcm' },
    ])) as [string];
    [lessonIds.pending] = (await insertLessons(courseIds.pending, [
      { title: 'Pending quiz', type: 'qcm' },
    ])) as [string];

    const [firstCardioQuestion] = await insertQuestions(lessonIds.cardio, 2);
    Object.assign(cardio, firstCardioQuestion);
    await insertQuestions(lessonIds.practical, 1);
    await insertQuestions(lessonIds.draft, 1);
    await insertQuestions(lessonIds.pending, 1);

    // Browsing needs an onboarded user, not a validated one (D-24).
    browser = await newUser({ status: 'pending', academicYear: 2 });
  });

  afterAll(removeFixtures);

  async function getBank(query: string, cookie: string | null = browser.cookie) {
    const response = await app.request(`/api/qcms${query}`, {
      headers: cookie ? { cookie } : {},
    });
    const text = await response.text();
    return { status: response.status, text, body: JSON.parse(text) as unknown };
  }

  async function listBank(query = ''): Promise<{ list: QcmBankList; text: string }> {
    const separator = query ? '&' : '';
    const { status, body, text } = await getBank(`?q=${TOKEN}${separator}${query}`);
    expect(status).toBe(200);
    return { list: qcmBankListSchema.parse(body), text };
  }

  const lessonIdsOf = (list: QcmBankList) => list.items.map((item) => item.lessonId);

  describe('who can list (spec v3, D-24)', () => {
    it('answers 401 UNAUTHENTICATED to visitors', async () => {
      const { status, body } = await getBank('', null);
      expect(status).toBe(401);
      expect(apiErrorSchema.parse(body).code).toBe('UNAUTHENTICATED');
    });

    it('answers 403 ONBOARDING_REQUIRED to incomplete users', async () => {
      const incomplete = await newUser({ status: 'incomplete' });
      const { status, body } = await getBank('', incomplete.cookie);
      expect(status).toBe(403);
      expect(apiErrorSchema.parse(body).code).toBe('ONBOARDING_REQUIRED');
    });

    it('lets onboarded users list, even before validation', async () => {
      expect((await getBank('')).status).toBe(200);
    });
  });

  describe('GET /api/qcms', () => {
    it('lists QCM lessons of published courses only, newest course first', async () => {
      const { list } = await listBank();
      // Draft and pending-review QCMs, empty QCMs and other lesson types are absent.
      expect(lessonIdsOf(list)).toEqual([lessonIds.practical, lessonIds.cardio]);
      expect(list).toMatchObject({ total: 2, page: 1, pageSize: 20 });
    });

    it('describes each QCM and its parent course, including the id enrolment takes', async () => {
      const { list } = await listBank();
      const practical = list.items.find((item) => item.lessonId === lessonIds.practical);
      expect(practical).toEqual({
        lessonId: lessonIds.practical,
        title: 'ECG quiz',
        questionCount: 1,
        course: {
          id: courseIds.practical,
          slug: SLUGS.practical,
          title: `Course ${SLUGS.practical} ${TOKEN}`,
          category: 'practical',
          academicYear: 3,
          priceDzd: 2500,
          field: { id: fieldIds.b, slug: FIELD_SLUGS[1], nameFr: 'Banque B', nameAr: 'ب' },
        },
      });
      const theoretical = list.items.find((item) => item.lessonId === lessonIds.cardio);
      expect(theoretical).toMatchObject({
        questionCount: 2,
        course: { id: courseIds.theoretical, academicYear: null, priceDzd: 0 },
      });
    });

    it('never includes question text, options, answers or explanations', async () => {
      const { list, text } = await listBank();
      for (const secret of [
        SECRET.question,
        SECRET.option,
        SECRET.explanation,
        cardio.question,
        cardio.correct,
        'isCorrect',
        'explanation',
        'options',
        'questions',
        'Draft quiz',
        'Pending quiz',
        'Empty quiz',
      ]) {
        expect(text).not.toContain(secret);
      }
      // Nothing beyond the contract (explicit column selection, C-14).
      for (const item of list.items) {
        expect(Object.keys(item).sort()).toEqual(['course', 'lessonId', 'questionCount', 'title']);
        expect(Object.keys(item.course).sort()).toEqual(
          ['academicYear', 'category', 'field', 'id', 'priceDzd', 'slug', 'title'].sort(),
        );
      }
    });

    it('filters by field, category and academic year', async () => {
      expect(lessonIdsOf((await listBank(`fieldId=${fieldIds.a}`)).list)).toEqual([
        lessonIds.cardio,
      ]);
      expect(lessonIdsOf((await listBank('category=practical')).list)).toEqual([
        lessonIds.practical,
      ]);
      expect(lessonIdsOf((await listBank('category=theoretical')).list)).toEqual([
        lessonIds.cardio,
      ]);
      expect(lessonIdsOf((await listBank('academicYear=3')).list)).toEqual([lessonIds.practical]);
      expect(lessonIdsOf((await listBank('academicYear=4')).list)).toEqual([]);
      expect(
        lessonIdsOf((await listBank(`fieldId=${fieldIds.a}&category=practical`)).list),
      ).toEqual([]);
    });

    it('searches QCM and course titles case-insensitively, with wildcards matched literally', async () => {
      const search = async (q: string) => {
        const { status, body } = await getBank(`?fieldId=${fieldIds.a}&q=${encodeURIComponent(q)}`);
        expect(status).toBe(200);
        return lessonIdsOf(qcmBankListSchema.parse(body));
      };
      expect(await search('INSUFFISANCE')).toEqual([lessonIds.cardio]);
      expect(await search(SLUGS.theoretical.toUpperCase())).toEqual([lessonIds.cardio]);
      expect(await search('100%_vrai')).toEqual([lessonIds.cardio]);
      expect(await search('100%xvrai')).toEqual([]);
      expect(await search('_')).toEqual([lessonIds.cardio]);
    });

    it('paginates with a total', async () => {
      const first = (await listBank('pageSize=1')).list;
      const second = (await listBank('pageSize=1&page=2')).list;
      expect(first).toMatchObject({ total: 2, page: 1, pageSize: 1 });
      expect(second).toMatchObject({ total: 2, page: 2, pageSize: 1 });
      expect([...lessonIdsOf(first), ...lessonIdsOf(second)]).toEqual([
        lessonIds.practical,
        lessonIds.cardio,
      ]);
      expect((await listBank('page=3&pageSize=1')).list.items).toEqual([]);
    });

    it('answers 400 VALIDATION for an invalid filter', async () => {
      for (const query of [
        '?fieldId=not-a-uuid',
        '?category=surgery',
        '?academicYear=9',
        '?academicYear=abc',
        '?q=',
        `?q=${'x'.repeat(201)}`,
        '?page=0',
        '?pageSize=101',
      ]) {
        const { status, body } = await getBank(query);
        expect(status, query).toBe(400);
        expect(apiErrorSchema.parse(body).code, query).toBe('VALIDATION');
      }
    });
  });

  describe('taking a bank QCM', () => {
    const postJson = (path: string, body: unknown, cookie: string) =>
      app.request(path, {
        method: 'POST',
        headers: { cookie, origin: TEST_ORIGIN, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

    it('does not auto-enroll: an attempt before enrolling is refused and stores nothing', async () => {
      const student = await newUser({ academicYear: 3 });
      const response = await postJson(
        `/api/lessons/${lessonIds.cardio}/qcm/attempts`,
        { answers: { [cardio.question]: [cardio.correct] } },
        student.cookie,
      );
      expect(response.status).toBe(403);
      expect(apiErrorSchema.parse(await response.json()).code).toBe('NOT_ENROLLED');
      const enrollments = await app.request('/api/me/enrollments', {
        headers: { cookie: student.cookie },
      });
      expect(enrollmentListSchema.parse(await enrollments.json())).toEqual([]);
    });

    it('updates the parent course progress after enrolling and submitting an attempt', async () => {
      const student = await newUser({ academicYear: 3 });
      const { list } = await listBank(`fieldId=${fieldIds.a}`);
      const item = list.items[0]!;
      expect(item.lessonId).toBe(lessonIds.cardio);

      // The web app enrolls with the course id from the bank item (D-23).
      const enrolled = await postJson(`/api/courses/${item.course.id}/enroll`, {}, student.cookie);
      expect(enrolled.status).toBe(200);
      expect(enrollmentResultSchema.parse(await enrolled.json()).courseId).toBe(
        courseIds.theoretical,
      );

      const attempt = await postJson(
        `/api/lessons/${item.lessonId}/qcm/attempts`,
        { answers: { [cardio.question]: [cardio.correct] } },
        student.cookie,
      );
      expect(attempt.status).toBe(201);

      const enrollments = enrollmentListSchema.parse(
        await (
          await app.request('/api/me/enrollments', { headers: { cookie: student.cookie } })
        ).json(),
      );
      expect(enrollments).toHaveLength(1);
      expect(enrollments[0]!.course.id).toBe(courseIds.theoretical);
      // The course has three lessons (two QCMs and an article); the bank QCM is now done.
      expect(enrollments[0]!.progress).toMatchObject({ completedLessons: 1, totalLessons: 3 });

      const resume = await app.request('/api/me/continue', { headers: { cookie: student.cookie } });
      expect(continueLearningSchema.parse(await resume.json())).toMatchObject({
        courseSlug: SLUGS.theoretical,
        lessonId: lessonIds.cardio,
      });
    });
  });
});
