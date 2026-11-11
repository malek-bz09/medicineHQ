import { describe, expect, it } from 'vitest';
import {
  continueLearningSchema,
  courseProgressSchema,
  enrollmentListSchema,
  enrollmentResultSchema,
  learningFixtures,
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
  });

  it('accepts null for continue learning', () => {
    expect(continueLearningSchema.parse(null)).toBeNull();
  });

  it('keeps percent between 0 and 100', () => {
    expect(() =>
      courseProgressSchema.parse({ completedLessons: 1, totalLessons: 1, percent: 101 }),
    ).toThrow();
  });
});
