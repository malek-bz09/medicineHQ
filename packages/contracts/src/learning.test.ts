import { describe, expect, it } from 'vitest';
import {
  continueLearningSchema,
  courseProgressSchema,
  enrollmentListSchema,
  enrollmentResultSchema,
  learningFixtures,
  lessonContentSchema,
  lessonProgressInputSchema,
  lessonProgressSchema,
} from './learning';

describe('learning contracts', () => {
  it('fixtures match their schemas', () => {
    expect(enrollmentResultSchema.parse(learningFixtures.enrollmentResult)).toEqual(
      learningFixtures.enrollmentResult,
    );
    expect(enrollmentListSchema.parse(learningFixtures.enrollments)).toEqual(
      learningFixtures.enrollments,
    );
    expect(continueLearningSchema.parse(learningFixtures.continueLearning)).toEqual(
      learningFixtures.continueLearning,
    );
    expect(lessonContentSchema.parse(learningFixtures.lessonContent)).toEqual(
      learningFixtures.lessonContent,
    );
    expect(lessonContentSchema.parse(learningFixtures.articleLesson)).toEqual(
      learningFixtures.articleLesson,
    );
    expect(lessonContentSchema.parse(learningFixtures.qcmLesson)).toEqual(
      learningFixtures.qcmLesson,
    );
    expect(lessonProgressSchema.parse(learningFixtures.lessonProgress)).toEqual(
      learningFixtures.lessonProgress,
    );
  });

  it('accepts null for continue learning', () => {
    expect(continueLearningSchema.parse(null)).toBeNull();
  });

  it('keeps percent between 0 and 100', () => {
    expect(() =>
      courseProgressSchema.parse({ completedLessons: 1, totalLessons: 1, percent: 101 }),
    ).toThrow();
  });

  it('accepts a position, a completion or both as progress', () => {
    expect(lessonProgressInputSchema.parse({ positionSec: 330 })).toEqual({ positionSec: 330 });
    expect(lessonProgressInputSchema.parse({ completed: true })).toEqual({ completed: true });
    expect(lessonProgressInputSchema.parse({ positionSec: 0, completed: true })).toEqual({
      positionSec: 0,
      completed: true,
    });
  });

  it('rejects an empty, negative, fractional, un-completing or unknown progress body', () => {
    for (const body of [
      {},
      { positionSec: -1 },
      { positionSec: 1.5 },
      { completed: false },
      { positionSec: 10, extra: 1 },
    ]) {
      expect(lessonProgressInputSchema.safeParse(body).success).toBe(false);
    }
  });

  it('rejects a lesson whose content does not match its type', () => {
    const base = {
      id: learningFixtures.lessonContent.id,
      courseId: learningFixtures.lessonContent.courseId,
      title: 'Slides',
      positionSec: 0,
      completed: false,
    };
    expect(
      lessonContentSchema.safeParse({ ...base, type: 'slides', fileUrl: 'nope' }).success,
    ).toBe(false);
    expect(lessonContentSchema.safeParse({ ...base, type: 'video' }).success).toBe(false);
  });
});
