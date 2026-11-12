import { describe, expect, it } from 'vitest';
import {
  qcmAttemptInputSchema,
  qcmAttemptListSchema,
  qcmAttemptResultSchema,
  qcmFixtures,
  qcmQuestionForStudentSchema,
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
