import { describe, expect, it } from 'vitest';
import { findInvalidAnswer, gradeAttempt, type GradableQuestion } from './grading';

const single: GradableQuestion = {
  id: 'q-single',
  explanation: 'Because A.',
  options: [
    { id: 's-a', isCorrect: true },
    { id: 's-b', isCorrect: false },
  ],
};
const multiple: GradableQuestion = {
  id: 'q-multiple',
  explanation: null,
  options: [
    { id: 'm-a', isCorrect: true },
    { id: 'm-b', isCorrect: true },
    { id: 'm-c', isCorrect: false },
    { id: 'm-d', isCorrect: true },
  ],
};
const questions = [single, multiple];

describe('gradeAttempt', () => {
  it('scores a question only when the selection matches the correct options exactly', () => {
    const result = gradeAttempt(questions, {
      'q-single': ['s-a'],
      'q-multiple': ['m-d', 'm-a', 'm-b'],
    });
    expect(result).toEqual({
      score: 2,
      total: 2,
      questions: [
        {
          id: 'q-single',
          selected: ['s-a'],
          correct: ['s-a'],
          isCorrect: true,
          explanation: 'Because A.',
        },
        {
          id: 'q-multiple',
          selected: ['m-a', 'm-b', 'm-d'],
          correct: ['m-a', 'm-b', 'm-d'],
          isCorrect: true,
          explanation: null,
        },
      ],
    });
  });

  it('gives 0 for 2 of 3 correct options, and for an extra wrong option', () => {
    expect(gradeAttempt(questions, { 'q-multiple': ['m-a', 'm-b'] }).questions[1]?.isCorrect).toBe(
      false,
    );
    expect(
      gradeAttempt(questions, { 'q-multiple': ['m-a', 'm-b', 'm-c', 'm-d'] }).questions[1]
        ?.isCorrect,
    ).toBe(false);
    expect(gradeAttempt(questions, { 'q-single': ['s-b'] }).score).toBe(0);
  });

  it('gives 0 for an unanswered question, missing or empty', () => {
    const missing = gradeAttempt(questions, {});
    expect(missing).toMatchObject({ score: 0, total: 2 });
    expect(missing.questions[0]).toMatchObject({
      selected: [],
      correct: ['s-a'],
      isCorrect: false,
    });
    expect(gradeAttempt(questions, { 'q-single': [] }).score).toBe(0);
  });
});

describe('findInvalidAnswer', () => {
  it('accepts known questions with their own options, and empty answers', () => {
    expect(findInvalidAnswer(questions, {})).toBeNull();
    expect(findInvalidAnswer(questions, { 'q-single': [], 'q-multiple': ['m-c'] })).toBeNull();
  });

  it('rejects an unknown question or an option of another question', () => {
    expect(findInvalidAnswer(questions, { 'q-other': [] })).toBe('Unknown question');
    expect(findInvalidAnswer(questions, { 'q-single': ['m-a'] })).toBe(
      'Unknown option for this question',
    );
    expect(findInvalidAnswer(questions, { 'q-single': ['s-a', 'nope'] })).toBe(
      'Unknown option for this question',
    );
  });
});
