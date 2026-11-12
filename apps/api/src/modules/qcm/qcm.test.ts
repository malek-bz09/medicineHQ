import {
  apiErrorSchema,
  continueLearningSchema,
  lessonContentSchema,
  qcmAttemptListSchema,
  qcmAttemptResultSchema,
  type LessonContent,
  type LessonType,
  type QcmKind,
} from '@mhq/contracts';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import {
  courses,
  enrollments,
  fields,
  lessonProgress,
  lessons,
  modules,
  qcmAttempts,
  qcmOptions,
  qcmQuestions,
  user,
} from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SAMPLE_COURSE } from '../../db/seed-data';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { app } from '../../index';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

const SLUGS = { theoretical: 'qcm-theoretical', practical: 'qcm-practical-y3' };
const SECRET_EXPLANATION = 'explanation-must-stay-on-the-server';

type QuestionFixture = {
  position: number;
  text: string;
  kind: QcmKind;
  explanation: string | null;
  options: { position: number; text: string; isCorrect: boolean }[];
};

// Inserted out of position order on purpose: responses must follow `position`.
const QUESTIONS: QuestionFixture[] = [
  {
    position: 1,
    text: 'Q2 multiple',
    kind: 'multiple',
    explanation: `${SECRET_EXPLANATION}-2`,
    options: [
      { position: 2, text: 'Q2 C', isCorrect: true },
      { position: 0, text: 'Q2 A', isCorrect: true },
      { position: 3, text: 'Q2 D', isCorrect: false },
      { position: 1, text: 'Q2 B', isCorrect: true },
    ],
  },
  {
    position: 0,
    text: 'Q1 single',
    kind: 'single',
    explanation: `${SECRET_EXPLANATION}-1`,
    options: [
      { position: 1, text: 'Q1 B', isCorrect: false },
      { position: 0, text: 'Q1 A', isCorrect: true },
    ],
  },
  {
    position: 2,
    text: 'Q3 single',
    kind: 'single',
    explanation: null,
    options: [
      { position: 0, text: 'Q3 A', isCorrect: false },
      { position: 1, text: 'Q3 B', isCorrect: true },
    ],
  },
];

describe.skipIf(!hasTestDatabase)('QCM attempts', () => {
  const courseIds = { theoretical: '', practical: '', sample: '' };
  const lessonIds = { qcm: '', article: '', empty: '', practical: '', sample: '' };
  /** Option IDs by option text, question IDs by question text. */
  const ids = new Map<string, string>();
  const users: TestUser[] = [];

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
      priceDzd: number;
    },
  ) {
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    const [course] = await db
      .insert(courses)
      .values({
        slug,
        title: `Title ${slug}`,
        description: '-',
        fieldId: field!.id,
        format: 'qcm',
        authorId: SYSTEM_TEACHER_ID,
        status: 'published',
        publishedAt: new Date(),
        ...values,
      })
      .returning({ id: courses.id });
    return course!.id;
  }

  async function insertLessons(courseId: string, values: { title: string; type: LessonType }[]) {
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

  async function insertQuestions(lessonId: string, questions: QuestionFixture[]) {
    for (const { options, ...question } of questions) {
      const [row] = await db
        .insert(qcmQuestions)
        .values({ ...question, lessonId })
        .returning({ id: qcmQuestions.id });
      ids.set(question.text, row!.id);
      const optionRows = await db
        .insert(qcmOptions)
        .values(options.map((option) => ({ ...option, questionId: row!.id })))
        .returning({ id: qcmOptions.id, text: qcmOptions.text });
      for (const option of optionRows) ids.set(option.text, option.id);
    }
  }

  const id = (text: string) => {
    const value = ids.get(text);
    if (!value) throw new Error(`No fixture id for ${text}`);
    return value;
  };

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
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    await removeFixtures();

    courseIds.theoretical = await insertCourse(SLUGS.theoretical, {
      category: 'theoretical',
      academicYear: null,
      priceDzd: 0,
    });
    courseIds.practical = await insertCourse(SLUGS.practical, {
      category: 'practical',
      academicYear: 3,
      priceDzd: 2500,
    });
    [lessonIds.qcm, lessonIds.article, lessonIds.empty] = (await insertLessons(
      courseIds.theoretical,
      [
        { title: 'Quiz', type: 'qcm' },
        { title: 'Article', type: 'article' },
        { title: 'Empty quiz', type: 'qcm' },
      ],
    )) as [string, string, string];
    [lessonIds.practical] = (await insertLessons(courseIds.practical, [
      { title: 'Practical quiz', type: 'qcm' },
    ])) as [string];
    await insertQuestions(lessonIds.qcm, QUESTIONS);
    await insertQuestions(lessonIds.practical, [
      {
        position: 0,
        text: 'P1',
        kind: 'single',
        explanation: null,
        options: [
          { position: 0, text: 'P1 A', isCorrect: true },
          { position: 1, text: 'P1 B', isCorrect: false },
        ],
      },
    ]);

    // The seeded sample course's 5-question QCM (the Phase 1 demo).
    const [sample] = await db
      .select({ courseId: courses.id, lessonId: lessons.id })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .innerJoin(courses, eq(courses.id, modules.courseId))
      .where(and(eq(courses.slug, SAMPLE_COURSE.slug), eq(lessons.type, 'qcm')));
    courseIds.sample = sample!.courseId;
    lessonIds.sample = sample!.lessonId;
  });

  afterAll(async () => {
    await removeFixtures();
  });

  const getLesson = (lessonId: string, cookie?: string) =>
    app.request(`/api/lessons/${lessonId}`, { headers: cookie ? { cookie } : {} });

  const postAttempt = (lessonId: string, body: unknown, cookie?: string) =>
    app.request(`/api/lessons/${lessonId}/qcm/attempts`, {
      method: 'POST',
      headers: {
        ...(cookie ? { cookie } : {}),
        origin: TEST_ORIGIN,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });

  const getAttempts = (lessonId: string, cookie?: string) =>
    app.request(`/api/lessons/${lessonId}/qcm/attempts`, {
      headers: cookie ? { cookie } : {},
    });

  async function codeOf(response: Response) {
    return apiErrorSchema.parse(await response.json()).code;
  }

  async function submit(lessonId: string, answers: Record<string, string[]>, cookie: string) {
    const response = await postAttempt(lessonId, { answers }, cookie);
    expect(response.status).toBe(201);
    const raw = (await response.json()) as Record<string, unknown>;
    expect(raw).not.toHaveProperty('data');
    return qcmAttemptResultSchema.parse(raw);
  }

  async function qcmContent(lessonId: string, cookie: string) {
    const response = await getLesson(lessonId, cookie);
    expect(response.status).toBe(200);
    const text = await response.text();
    const lesson = lessonContentSchema.parse(JSON.parse(text));
    if (lesson.type !== 'qcm') throw new Error(`Expected a QCM lesson, got ${lesson.type}`);
    return { lesson, text };
  }

  async function enrolledStudent(academicYear = 3, courseId = courseIds.theoretical) {
    const student = await newUser({ academicYear });
    await db.insert(enrollments).values({ userId: student.id, courseId });
    return student;
  }

  const attemptCount = (userId: string) => db.$count(qcmAttempts, eq(qcmAttempts.userId, userId));

  const allCorrect = () => ({
    [id('Q1 single')]: [id('Q1 A')],
    [id('Q2 multiple')]: [id('Q2 A'), id('Q2 B'), id('Q2 C')],
    [id('Q3 single')]: [id('Q3 B')],
  });

  describe('GET /lessons/:id for a QCM lesson', () => {
    it('returns ordered questions and options without isCorrect or explanations', async () => {
      const student = await enrolledStudent();
      const { lesson, text } = await qcmContent(lessonIds.qcm, student.cookie);

      expect(text).not.toContain('isCorrect');
      expect(text).not.toContain('is_correct');
      expect(text).not.toContain('explanation');
      expect(text).not.toContain(SECRET_EXPLANATION);
      expect(JSON.parse(text)).not.toHaveProperty('data');

      expect(lesson).toEqual({
        id: lessonIds.qcm,
        courseId: courseIds.theoretical,
        title: 'Quiz',
        type: 'qcm',
        positionSec: 0,
        completed: false,
        bestScore: null,
        questions: [
          {
            id: id('Q1 single'),
            text: 'Q1 single',
            kind: 'single',
            options: [
              { id: id('Q1 A'), text: 'Q1 A' },
              { id: id('Q1 B'), text: 'Q1 B' },
            ],
          },
          {
            id: id('Q2 multiple'),
            text: 'Q2 multiple',
            kind: 'multiple',
            options: ['Q2 A', 'Q2 B', 'Q2 C', 'Q2 D'].map((option) => ({
              id: id(option),
              text: option,
            })),
          },
          {
            id: id('Q3 single'),
            text: 'Q3 single',
            kind: 'single',
            options: [
              { id: id('Q3 A'), text: 'Q3 A' },
              { id: id('Q3 B'), text: 'Q3 B' },
            ],
          },
        ],
      });
    });

    it('returns the best previous score of the viewer only', async () => {
      const student = await enrolledStudent();
      const other = await enrolledStudent();
      await submit(lessonIds.qcm, allCorrect(), other.cookie);

      await submit(lessonIds.qcm, { [id('Q1 single')]: [id('Q1 A')] }, student.cookie);
      await submit(
        lessonIds.qcm,
        { [id('Q1 single')]: [id('Q1 A')], [id('Q3 single')]: [id('Q3 B')] },
        student.cookie,
      );
      await submit(lessonIds.qcm, {}, student.cookie);

      const { lesson, text } = await qcmContent(lessonIds.qcm, student.cookie);
      expect(lesson.bestScore).toEqual({ score: 2, total: 3 });
      expect(lesson.completed).toBe(true);
      // Still no answers after attempts: they appear only in attempt results.
      expect(text).not.toContain('isCorrect');
      expect(text).not.toContain('explanation');
    });
  });

  describe('POST /lessons/:id/qcm/attempts', () => {
    it('grades all-or-nothing: 2 of 3 correct options and an unanswered question score 0', async () => {
      const student = await enrolledStudent();
      const result = await submit(
        lessonIds.qcm,
        {
          [id('Q1 single')]: [id('Q1 A')],
          [id('Q2 multiple')]: [id('Q2 B'), id('Q2 A')],
        },
        student.cookie,
      );
      expect(result).toMatchObject({ score: 1, total: 3 });
      expect(result.questions).toEqual([
        {
          id: id('Q1 single'),
          selected: [id('Q1 A')],
          correct: [id('Q1 A')],
          isCorrect: true,
          explanation: `${SECRET_EXPLANATION}-1`,
        },
        {
          id: id('Q2 multiple'),
          selected: [id('Q2 A'), id('Q2 B')],
          correct: [id('Q2 A'), id('Q2 B'), id('Q2 C')],
          isCorrect: false,
          explanation: `${SECRET_EXPLANATION}-2`,
        },
        {
          id: id('Q3 single'),
          selected: [],
          correct: [id('Q3 B')],
          isCorrect: false,
          explanation: null,
        },
      ]);

      const [stored] = await db
        .select({
          id: qcmAttempts.id,
          answers: qcmAttempts.answers,
          score: qcmAttempts.score,
          total: qcmAttempts.total,
          submittedAt: qcmAttempts.submittedAt,
        })
        .from(qcmAttempts)
        .where(eq(qcmAttempts.userId, student.id));
      expect(stored).toEqual({
        id: result.id,
        answers: {
          [id('Q1 single')]: [id('Q1 A')],
          [id('Q2 multiple')]: [id('Q2 A'), id('Q2 B')],
        },
        score: 1,
        total: 3,
        submittedAt: new Date(result.submittedAt),
      });
    });

    it('marks the lesson complete on the first attempt, keeps that time, and updates /me/continue', async () => {
      const student = await enrolledStudent();
      const first = await submit(lessonIds.qcm, {}, student.cookie);
      expect(first.score).toBe(0);

      const progressOf = async () =>
        (
          await db
            .select({ completedAt: lessonProgress.completedAt })
            .from(lessonProgress)
            .where(
              and(
                eq(lessonProgress.userId, student.id),
                eq(lessonProgress.lessonId, lessonIds.qcm),
              ),
            )
        )[0]?.completedAt;
      const completedAt = await progressOf();
      expect(completedAt?.toISOString()).toBe(first.submittedAt);

      const resume = await app.request('/api/me/continue', { headers: { cookie: student.cookie } });
      expect(continueLearningSchema.parse(await resume.json())).toMatchObject({
        courseSlug: SLUGS.theoretical,
        lessonId: lessonIds.qcm,
        lessonTitle: 'Quiz',
      });

      await submit(lessonIds.qcm, allCorrect(), student.cookie);
      expect(await progressOf()).toEqual(completedAt);

      const enrollmentsList = await app.request('/api/me/enrollments', {
        headers: { cookie: student.cookie },
      });
      const [enrollment] = (await enrollmentsList.json()) as {
        progress: { completedLessons: number };
      }[];
      expect(enrollment?.progress.completedLessons).toBe(1);
    });

    it('answers 400 VALIDATION for an unknown question or option and stores nothing', async () => {
      const student = await enrolledStudent();
      const bodies = [
        { answers: { [id('P1')]: [id('P1 A')] } },
        { answers: { [id('Q1 single')]: [id('Q2 A')] } },
        { answers: { [id('Q1 single')]: ['00000000-0000-4000-8000-000000000000'] } },
        { answers: { [id('Q1 single')]: 'not-a-list' } },
        { answers: { [id('Q1 single')]: [id('Q1 A'), id('Q1 A')] } },
        {},
      ];
      for (const body of bodies) {
        const response = await postAttempt(lessonIds.qcm, body, student.cookie);
        expect(response.status).toBe(400);
        expect(await codeOf(response)).toBe('VALIDATION');
      }
      expect(await attemptCount(student.id)).toBe(0);
    });

    it('answers 409 INVALID_STATE for a lesson that is not a QCM or has no questions', async () => {
      const student = await enrolledStudent();
      for (const lessonId of [lessonIds.article, lessonIds.empty]) {
        const response = await postAttempt(lessonId, { answers: {} }, student.cookie);
        expect(response.status).toBe(409);
        expect(await codeOf(response)).toBe('INVALID_STATE');
      }
      const list = await getAttempts(lessonIds.article, student.cookie);
      expect(list.status).toBe(409);
      expect(await codeOf(list)).toBe('INVALID_STATE');
      expect(await attemptCount(student.id)).toBe(0);
    });

    it('grades the seeded 5-question sample QCM (Phase 1 demo)', async () => {
      const student = await enrolledStudent(1, courseIds.sample);
      const { lesson, text } = await qcmContent(lessonIds.sample, student.cookie);
      expect(lesson.questions).toHaveLength(5);
      expect(lesson.questions.map((question) => question.text)).toEqual(
        SAMPLE_COURSE.questions.map((question) => question.text),
      );
      expect(text).not.toContain('isCorrect');
      expect(text).not.toContain(SAMPLE_COURSE.questions[0]!.explanation);

      const correct = await db
        .select({ questionId: qcmOptions.questionId, id: qcmOptions.id })
        .from(qcmOptions)
        .innerJoin(qcmQuestions, eq(qcmQuestions.id, qcmOptions.questionId))
        .where(and(eq(qcmQuestions.lessonId, lessonIds.sample), eq(qcmOptions.isCorrect, true)))
        .orderBy(asc(qcmOptions.position));
      const answers: Record<string, string[]> = {};
      for (const option of correct) (answers[option.questionId] ??= []).push(option.id);

      const perfect = await submit(lessonIds.sample, answers, student.cookie);
      expect(perfect).toMatchObject({ score: 5, total: 5 });
      expect(perfect.questions.map((question) => question.explanation)).toEqual(
        SAMPLE_COURSE.questions.map((question) => question.explanation),
      );
      const empty = await submit(lessonIds.sample, {}, student.cookie);
      expect(empty).toMatchObject({ score: 0, total: 5 });

      const after = await qcmContent(lessonIds.sample, student.cookie);
      expect(after.lesson).toMatchObject({ completed: true, bestScore: { score: 5, total: 5 } });
    });
  });

  describe('GET /lessons/:id/qcm/attempts', () => {
    it('lists the caller’s own attempts, newest first, as a bare array', async () => {
      const student = await enrolledStudent();
      const other = await enrolledStudent();
      await submit(lessonIds.qcm, allCorrect(), other.cookie);

      const submitted = [
        await submit(lessonIds.qcm, {}, student.cookie),
        await submit(lessonIds.qcm, allCorrect(), student.cookie),
        await submit(lessonIds.qcm, { [id('Q1 single')]: [id('Q1 A')] }, student.cookie),
      ];

      const response = await getAttempts(lessonIds.qcm, student.cookie);
      expect(response.status).toBe(200);
      const raw: unknown = await response.json();
      expect(Array.isArray(raw)).toBe(true);
      const list = qcmAttemptListSchema.parse(raw);
      expect(list).toEqual(
        submitted
          .map(({ id: attemptId, score, total, submittedAt }) => ({
            id: attemptId,
            score,
            total,
            submittedAt,
          }))
          .reverse(),
      );
      expect(list.map((attempt) => attempt.score)).toEqual([1, 3, 0]);
      expect(JSON.stringify(raw)).not.toContain('answers');
    });

    it('returns an empty array before any attempt', async () => {
      const student = await enrolledStudent();
      const response = await getAttempts(lessonIds.qcm, student.cookie);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([]);
    });
  });

  describe('access', () => {
    it('applies the lesson access rules to the QCM and its attempts, storing nothing', async () => {
      const notEnrolled = await newUser({ academicYear: 3 });
      const pending = await newUser({ academicYear: 3, status: 'pending' });
      await db.insert(enrollments).values({ userId: pending.id, courseId: courseIds.theoretical });
      const year2 = await enrolledStudent(2, courseIds.practical);
      const unpaid = await enrolledStudent(3, courseIds.practical);

      const cases = [
        { viewer: notEnrolled, lessonId: lessonIds.qcm, code: 'NOT_ENROLLED' },
        { viewer: pending, lessonId: lessonIds.qcm, code: 'ACCOUNT_PENDING' },
        { viewer: year2, lessonId: lessonIds.practical, code: 'YEAR_REQUIRED' },
        { viewer: unpaid, lessonId: lessonIds.practical, code: 'PAYMENT_REQUIRED' },
      ];
      for (const { viewer, lessonId, code } of cases) {
        for (const response of [
          await getLesson(lessonId, viewer.cookie),
          await postAttempt(lessonId, { answers: {} }, viewer.cookie),
          await getAttempts(lessonId, viewer.cookie),
        ]) {
          expect(response.status).toBe(403);
          expect(await codeOf(response)).toBe(code);
        }
        expect(await attemptCount(viewer.id)).toBe(0);
      }
    });

    it('answers 401 without a session and 404 for a missing lesson', async () => {
      const anonymous = await postAttempt(lessonIds.qcm, { answers: {} });
      expect(anonymous.status).toBe(401);
      expect((await getAttempts(lessonIds.qcm)).status).toBe(401);

      const student = await enrolledStudent();
      const missing = await postAttempt(
        '00000000-0000-4000-8000-000000000000',
        { answers: {} },
        student.cookie,
      );
      expect(missing.status).toBe(404);
      expect(await codeOf(missing)).toBe('NOT_FOUND');
    });

    it('lets an admin take a QCM without enrolling', async () => {
      const admin = await newUser({ role: 'admin' });
      const result = await submit(lessonIds.practical, { [id('P1')]: [id('P1 A')] }, admin.cookie);
      expect(result).toMatchObject({ score: 1, total: 1 });
      const content: LessonContent = (await qcmContent(lessonIds.practical, admin.cookie)).lesson;
      expect(content).toMatchObject({ bestScore: { score: 1, total: 1 } });
    });
  });
});
