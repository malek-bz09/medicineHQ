import {
  apiErrorSchema,
  lessonContentSchema,
  qcmAttemptListSchema,
  qcmAttemptResultSchema,
  qcmFixtures,
  qcmSaveResultSchema,
  teacherCourseDetailSchema,
  teacherLessonDetailSchema,
  teacherLessonSchema,
  teacherModuleSchema,
  type QcmBuilderInput,
} from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { db } from '../../db/client';
import {
  courses,
  enrollments,
  fields,
  qcmAttempts,
  qcmOptions,
  qcmQuestions,
  user,
} from '../../db/schema';
import { runSeed } from '../../db/seed';
import { app } from '../../index';
import { hasTestDatabase } from '../../test/db';
import { createTestUser, TEST_ORIGIN, TEST_PASSWORD, type TestUser } from '../../test/users';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const SECRET_EXPLANATION = 'builder-explanation-must-stay-on-the-server';

type BuilderQuestion = QcmBuilderInput['questions'][number];

function question(overrides: Partial<BuilderQuestion> = {}): BuilderQuestion {
  return {
    text: 'Question',
    kind: 'single',
    explanation: null,
    options: [
      { text: 'A', isCorrect: true },
      { text: 'B', isCorrect: false },
    ],
    ...overrides,
  };
}

// Users sign up through Better Auth (password hashing): allow 30 s per test.
describe.skipIf(!hasTestDatabase)('QCM builder (#29)', { timeout: 30_000 }, () => {
  const createdUsers: string[] = [];
  const createdCourses: string[] = [];
  let teacher: TestUser;
  let otherTeacher: TestUser;
  let fieldId = '';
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

  /** A theoretical free course with one module holding a QCM lesson and an article lesson. */
  async function createCourseWithLessons(cookie: string) {
    const created = await call('POST', '/teacher/courses', cookie, {
      title: `QCM builder ${tag}`,
      description: 'Description.',
      fieldId,
      format: 'qcm',
      category: 'theoretical',
    });
    expect(created.status).toBe(201);
    const course = teacherCourseDetailSchema.parse(created.body);
    createdCourses.push(course.id);
    const module = teacherModuleSchema.parse(
      (await call('POST', `/teacher/courses/${course.id}/modules`, cookie, { title: 'Chapitre' }))
        .body,
    );
    const qcm = teacherLessonSchema.parse(
      (
        await call('POST', `/teacher/modules/${module.id}/lessons`, cookie, {
          type: 'qcm',
          title: 'Quiz',
        })
      ).body,
    );
    const article = teacherLessonSchema.parse(
      (
        await call('POST', `/teacher/modules/${module.id}/lessons`, cookie, {
          type: 'article',
          title: 'Article',
          articleBody: 'Texte.',
        })
      ).body,
    );
    return { courseId: course.id, qcmId: qcm.id, articleId: article.id };
  }

  const saveQcm = (lessonId: string, body: unknown, cookie = teacher.cookie) =>
    call('PUT', `/teacher/lessons/${lessonId}/qcm`, cookie, body);

  async function authorView(lessonId: string, cookie = teacher.cookie) {
    const response = await call('GET', `/teacher/lessons/${lessonId}`, cookie);
    expect(response.status).toBe(200);
    return teacherLessonDetailSchema.parse(response.body);
  }

  async function setStatus(courseId: string, status: 'pending_review' | 'published' | 'refused') {
    await db
      .update(courses)
      .set({ status, publishedAt: status === 'published' ? new Date() : null })
      .where(eq(courses.id, courseId));
  }

  beforeAll(async () => {
    await runSeed(db, { superAdminEmail: 'super@example.com', superAdminPassword: TEST_PASSWORD });
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    fieldId = field!.id;
    teacher = await newUser({ role: 'teacher', status: 'validated' });
    otherTeacher = await newUser({ role: 'teacher', status: 'validated' });
  });

  afterAll(async () => {
    // Modules, lessons, questions, options and attempts cascade from courses and users.
    await db.delete(courses).where(inArray(courses.id, createdCourses));
    await db.delete(user).where(inArray(user.id, createdUsers));
  });

  it('saves the set and returns the count (200, no envelope); the author reads it back', async () => {
    const { qcmId, articleId } = await createCourseWithLessons(teacher.cookie);
    expect((await authorView(qcmId)).qcm).toEqual({ questions: [] });
    expect((await authorView(articleId)).qcm).toBeNull();

    const response = await saveQcm(qcmId, qcmFixtures.builderInput);
    expect(response.status).toBe(200);
    expect(response.body).not.toHaveProperty('data');
    expect(qcmSaveResultSchema.parse(response.body)).toEqual({ questions: 2 });

    const lesson = await authorView(qcmId);
    expect(lesson).toMatchObject({ id: qcmId, type: 'qcm' });
    // Same questions and options, in the order sent, with answers and explanations.
    expect(
      lesson.qcm?.questions.map(({ id: _id, options, ...rest }) => ({
        ...rest,
        options: options.map(({ id: _optionId, ...option }) => option),
      })),
    ).toEqual(qcmFixtures.builderInput.questions);
  });

  it('accepts 100 questions in one request and keeps their order', async () => {
    const { qcmId } = await createCourseWithLessons(teacher.cookie);
    const questions = Array.from({ length: 100 }, (_, index) =>
      question({
        text: `Question ${index + 1}`,
        kind: index % 2 === 0 ? 'single' : 'multiple',
        explanation: `Explication ${index + 1}`,
        options: Array.from({ length: 6 }, (_, option) => ({
          text: `Option ${option + 1}`,
          isCorrect: index % 2 === 0 ? option === 0 : option < 3,
        })),
      }),
    );
    const response = await saveQcm(qcmId, { questions });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ questions: 100 });

    const saved = (await authorView(qcmId)).qcm!.questions;
    expect(saved.map((q) => q.text)).toEqual(questions.map((q) => q.text));
    expect(saved[1]!.options.map((o) => o.isCorrect)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
  });

  it('answers 400 VALIDATION to a set that breaks a builder rule', async () => {
    const { qcmId } = await createCourseWithLessons(teacher.cookie);
    await saveQcm(qcmId, qcmFixtures.builderInput);

    const options = (count: number, correct: number) =>
      Array.from({ length: count }, (_, index) => ({
        text: `O${index}`,
        isCorrect: index < correct,
      }));
    for (const body of [
      // A single question with two correct options (acceptance criterion).
      { questions: [question({ options: options(2, 2) })] },
      { questions: [question({ options: options(3, 0) })] },
      { questions: [question({ kind: 'multiple', options: options(3, 0) })] },
      { questions: [question({ options: options(1, 1) })] },
      { questions: [question({ kind: 'multiple', options: options(7, 1) })] },
      { questions: [] },
      { questions: Array.from({ length: 101 }, () => question()) },
      { questions: [question({ text: '   ' })] },
      { questions: [question({ options: [{ text: '', isCorrect: true }, ...options(1, 0)] })] },
      { questions: [{ ...question(), id: UNKNOWN_ID }] },
      { questions: [question()], extra: true },
      {},
    ]) {
      expect(await errorOf('PUT', `/teacher/lessons/${qcmId}/qcm`, teacher.cookie, body)).toEqual({
        status: 400,
        code: 'VALIDATION',
      });
    }
    // Nothing was replaced.
    expect((await authorView(qcmId)).qcm?.questions).toHaveLength(2);
  });

  it('checks authorship, lesson type and the course lifecycle', async () => {
    const { courseId, qcmId, articleId } = await createCourseWithLessons(teacher.cookie);
    const body = qcmFixtures.builderInput;

    expect(
      await errorOf('PUT', `/teacher/lessons/${qcmId}/qcm`, otherTeacher.cookie, body),
    ).toEqual({ status: 403, code: 'FORBIDDEN' });
    expect(await errorOf('GET', `/teacher/lessons/${qcmId}`, otherTeacher.cookie)).toEqual({
      status: 403,
      code: 'FORBIDDEN',
    });
    const student = await newUser({ role: 'student', status: 'validated' });
    expect(await errorOf('PUT', `/teacher/lessons/${qcmId}/qcm`, student.cookie, body)).toEqual({
      status: 403,
      code: 'FORBIDDEN',
    });
    expect(await errorOf('PUT', `/teacher/lessons/${qcmId}/qcm`, undefined, body)).toEqual({
      status: 401,
      code: 'UNAUTHENTICATED',
    });
    expect(
      await errorOf('PUT', `/teacher/lessons/${UNKNOWN_ID}/qcm`, teacher.cookie, body),
    ).toEqual({ status: 404, code: 'NOT_FOUND' });
    expect(await errorOf('PUT', `/teacher/lessons/${articleId}/qcm`, teacher.cookie, body)).toEqual(
      { status: 409, code: 'INVALID_STATE' },
    );

    await setStatus(courseId, 'pending_review');
    expect(await errorOf('PUT', `/teacher/lessons/${qcmId}/qcm`, teacher.cookie, body)).toEqual({
      status: 409,
      code: 'INVALID_STATE',
    });
    expect(await db.$count(qcmQuestions, eq(qcmQuestions.lessonId, qcmId))).toBe(0);

    // A refused course goes back to draft on edit, like the course builder.
    await setStatus(courseId, 'refused');
    expect((await saveQcm(qcmId, body)).status).toBe(200);
    const [course] = await db
      .select({ status: courses.status })
      .from(courses)
      .where(eq(courses.id, courseId));
    expect(course!.status).toBe('draft');
  });

  it('keeps past attempts when a published QCM is replaced; students never see answers', async () => {
    const { courseId, qcmId } = await createCourseWithLessons(teacher.cookie);
    await saveQcm(qcmId, {
      questions: [
        question({
          text: 'Old question',
          explanation: SECRET_EXPLANATION,
          options: [
            { text: 'Old A', isCorrect: true },
            { text: 'Old B', isCorrect: false },
          ],
        }),
      ],
    });
    await setStatus(courseId, 'published');
    const student = await newUser({ role: 'student', status: 'validated' });
    await db.insert(enrollments).values({ userId: student.id, courseId });

    const before = (await authorView(qcmId)).qcm!.questions;
    const oldQuestion = before[0]!;
    const oldOption = oldQuestion.options[0]!;
    const submitted = await call('POST', `/lessons/${qcmId}/qcm/attempts`, student.cookie, {
      answers: { [oldQuestion.id]: [oldOption.id] },
    });
    expect(submitted.status).toBe(201);
    const attempt = qcmAttemptResultSchema.parse(submitted.body);
    expect(attempt).toMatchObject({ score: 1, total: 1 });

    const replaced = await saveQcm(qcmId, qcmFixtures.builderInput);
    expect(replaced.status).toBe(200);

    // The attempt row is untouched, answers JSON included.
    const [stored] = await db
      .select({ answers: qcmAttempts.answers, score: qcmAttempts.score, total: qcmAttempts.total })
      .from(qcmAttempts)
      .where(eq(qcmAttempts.id, attempt.id));
    expect(stored).toEqual({ answers: { [oldQuestion.id]: [oldOption.id] }, score: 1, total: 1 });
    const attempts = await call('GET', `/lessons/${qcmId}/qcm/attempts`, student.cookie);
    expect(qcmAttemptListSchema.parse(attempts.body).map((row) => row.id)).toEqual([attempt.id]);

    // The old questions and their options are gone.
    expect(await db.$count(qcmQuestions, eq(qcmQuestions.id, oldQuestion.id))).toBe(0);
    expect(await db.$count(qcmOptions, eq(qcmOptions.questionId, oldQuestion.id))).toBe(0);

    // The student sees the new set, without answers or explanations.
    const content = await call('GET', `/lessons/${qcmId}`, student.cookie);
    expect(content.status).toBe(200);
    expect(content.text).not.toContain('isCorrect');
    expect(content.text).not.toContain('explanation');
    expect(content.text).not.toContain(SECRET_EXPLANATION);
    const lesson = lessonContentSchema.parse(content.body);
    if (lesson.type !== 'qcm') throw new Error('Expected a QCM lesson');
    expect(lesson.questions.map((q) => q.text)).toEqual(
      qcmFixtures.builderInput.questions.map((q) => q.text),
    );
    expect(lesson.bestScore).toEqual({ score: 1, total: 1 });
  });
});
