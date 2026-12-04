import { describe, expect, it } from 'vitest';
import {
  qcmAttemptInputSchema,
  qcmAttemptListSchema,
  qcmAttemptResultSchema,
  qcmBuilderSchema,
  qcmFixtures,
  qcmForAuthorSchema,
  qcmQuestionForStudentSchema,
  qcmSaveResultSchema,
  type QcmBuilderInput,
} from './qcm';

const QUESTION = '3b0f1c52-6a1e-4c1b-9a51-1d2e3f4a5b61';
const OPTION = '6c1d2e3f-4a5b-4c6d-8e7f-8091a2b3c4d1';

describe('qcm contracts', () => {
  it('fixtures match their schemas', () => {
    for (const question of qcmFixtures.questions) {
      expect(qcmQuestionForStudentSchema.parse(question)).toEqual(question);
    }
    expect(qcmAttemptInputSchema.parse(qcmFixtures.attemptInput)).toEqual(qcmFixtures.attemptInput);
    expect(qcmAttemptResultSchema.parse(qcmFixtures.attemptResult)).toEqual(
      qcmFixtures.attemptResult,
    );
    expect(qcmAttemptListSchema.parse(qcmFixtures.attempts)).toEqual(qcmFixtures.attempts);
    expect(qcmBuilderSchema.parse(qcmFixtures.builderInput)).toEqual(qcmFixtures.builderInput);
    expect(qcmSaveResultSchema.parse(qcmFixtures.saveResult)).toEqual(qcmFixtures.saveResult);
    expect(qcmForAuthorSchema.parse(qcmFixtures.forAuthor)).toEqual(qcmFixtures.forAuthor);
  });

  it('rejects answers in a student question (isCorrect, explanation)', () => {
    const [question] = qcmFixtures.questions;
    expect(() => qcmQuestionForStudentSchema.parse({ ...question, explanation: 'leak' })).toThrow();
    expect(() =>
      qcmQuestionForStudentSchema.parse({
        ...question,
        options: [{ id: OPTION, text: 'A', isCorrect: true }],
      }),
    ).toThrow();
  });

  it('accepts empty answers and an unanswered question', () => {
    expect(qcmAttemptInputSchema.parse({ answers: {} })).toEqual({ answers: {} });
    expect(qcmAttemptInputSchema.parse({ answers: { [QUESTION]: [] } }).answers[QUESTION]).toEqual(
      [],
    );
  });

  it('rejects malformed answers', () => {
    for (const body of [
      {},
      { answers: [] },
      { answers: { 'not-a-uuid': [OPTION] } },
      { answers: { [QUESTION]: ['not-a-uuid'] } },
      { answers: { [QUESTION]: OPTION } },
      { answers: { [QUESTION]: [OPTION, OPTION] } },
      { answers: {}, extra: true },
    ]) {
      expect(qcmAttemptInputSchema.safeParse(body).success).toBe(false);
    }
  });
});

describe('qcm builder schema', () => {
  type Question = QcmBuilderInput['questions'][number];
  const options = (count: number, correct: number) =>
    Array.from({ length: count }, (_, index) => ({
      text: `O${index}`,
      isCorrect: index < correct,
    }));
  const question = (overrides: Partial<Question> = {}): Question => ({
    text: 'Question',
    kind: 'single',
    options: options(2, 1),
    ...overrides,
  });
  const parse = (questions: unknown[]) => qcmBuilderSchema.safeParse({ questions });

  it('accepts 1 to 100 questions with 2 to 6 options', () => {
    expect(parse([question()]).success).toBe(true);
    expect(parse(Array.from({ length: 100 }, () => question())).success).toBe(true);
    expect(parse([question({ options: options(6, 1) })]).success).toBe(true);
    expect(parse([question({ kind: 'multiple', options: options(6, 6) })]).success).toBe(true);
    expect(parse([question({ explanation: null })]).success).toBe(true);
  });

  it('rejects a set that breaks a builder rule', () => {
    for (const questions of [
      [],
      Array.from({ length: 101 }, () => question()),
      [question({ options: options(1, 1) })],
      [question({ options: options(7, 1) })],
      [question({ text: ' ' })],
      [question({ options: [{ text: '', isCorrect: true }, ...options(1, 0)] })],
      [{ ...question(), id: '3b0f1c52-6a1e-4c1b-9a51-1d2e3f4a5b61' }],
    ]) {
      expect(parse(questions).success).toBe(false);
    }
  });

  it('needs exactly one correct option for single, at least one for multiple', () => {
    const twoCorrect = parse([question({ options: options(3, 2) })]);
    expect(twoCorrect.success).toBe(false);
    expect(twoCorrect.error?.issues.map((issue) => issue.path)).toEqual([
      ['questions', 0, 'options'],
    ]);
    expect(parse([question({ options: options(3, 0) })]).success).toBe(false);
    expect(parse([question({ kind: 'multiple', options: options(3, 0) })]).success).toBe(false);
  });

  it('keeps answers out of the student schema but in the author schema', () => {
    const [authorQuestion] = qcmFixtures.forAuthor.questions;
    expect(qcmQuestionForStudentSchema.safeParse(authorQuestion).success).toBe(false);
    expect(
      qcmForAuthorSchema.safeParse({
        questions: [{ ...authorQuestion, options: [{ id: OPTION, text: 'A' }] }],
      }).success,
    ).toBe(false);
  });
});
