import { describe, expect, it } from 'vitest';
import {
  courseCategoryRuleIssues,
  courseOrderSchema,
  courseSubmitIssueSchema,
  createTeacherCourseSchema,
  createTeacherLessonSchema,
  teacherCourseDetailSchema,
  teacherCourseListSchema,
  teacherLessonDetailSchema,
  teacherLessonSchema,
  submitTeacherCourseResponseSchema,
  teachingFixtures,
  updateTeacherCourseSchema,
  updateTeacherLessonSchema,
} from './teaching';

const UUID_A = '0a1b2c3d-4e5f-4a6b-8c7d-8e9fa0b1c2d3';
const UUID_B = '1b2c3d4e-5f6a-4b7c-9d8e-9fa0b1c2d3e4';

describe('teaching contracts', () => {
  it('fixtures match their schemas', () => {
    expect(createTeacherCourseSchema.parse(teachingFixtures.createCourse)).toEqual(
      teachingFixtures.createCourse,
    );
    expect(teacherCourseListSchema.parse(teachingFixtures.courseList)).toEqual(
      teachingFixtures.courseList,
    );
    expect(teacherCourseDetailSchema.parse(teachingFixtures.courseDetail)).toEqual(
      teachingFixtures.courseDetail,
    );
    expect(createTeacherLessonSchema.parse(teachingFixtures.createLinkLesson)).toEqual(
      teachingFixtures.createLinkLesson,
    );
    expect(courseOrderSchema.parse(teachingFixtures.order)).toEqual(teachingFixtures.order);
    expect(teacherLessonSchema.parse(teachingFixtures.lesson)).toEqual(teachingFixtures.lesson);
    expect(teacherLessonDetailSchema.parse(teachingFixtures.lessonDetail)).toEqual(
      teachingFixtures.lessonDetail,
    );
    expect(teacherLessonDetailSchema.parse(teachingFixtures.qcmLessonDetail)).toEqual(
      teachingFixtures.qcmLessonDetail,
    );
    expect(submitTeacherCourseResponseSchema.parse(teachingFixtures.submittedCourse)).toEqual(
      teachingFixtures.submittedCourse,
    );
    expect(courseSubmitIssueSchema.parse(teachingFixtures.submitIssue)).toEqual(
      teachingFixtures.submitIssue,
    );
  });

  it('requires a year and a price for practical courses', () => {
    const base = { ...teachingFixtures.createCourse };
    const withoutYear = createTeacherCourseSchema.safeParse({ ...base, academicYear: undefined });
    expect(withoutYear.success).toBe(false);
    expect(withoutYear.error?.issues.map((issue) => issue.path)).toEqual([['academicYear']]);

    const free = createTeacherCourseSchema.safeParse({ ...base, priceDzd: 0 });
    expect(free.error?.issues.map((issue) => issue.path)).toEqual([['priceDzd']]);

    expect(createTeacherCourseSchema.safeParse({ ...base, priceDzd: -1 }).success).toBe(false);
    expect(createTeacherCourseSchema.safeParse({ ...base, priceDzd: 1.5 }).success).toBe(false);

    const theoretical = createTeacherCourseSchema.parse({
      ...base,
      category: 'theoretical',
      academicYear: undefined,
      priceDzd: undefined,
    });

    expect(theoretical.priceDzd).toBe(0);
    expect(
      courseCategoryRuleIssues({ category: 'practical', academicYear: null, priceDzd: 0 }),
    ).toHaveLength(2);
  });

  it('accepts and returns teacher-authored course objectives', () => {
    const objectives = ['Interpréter un ECG', 'Identifier les signes de gravité'];
    expect(
      createTeacherCourseSchema.parse({
        ...teachingFixtures.createCourse,
        objectives,
      }).objectives,
    ).toEqual(objectives);
    expect(updateTeacherCourseSchema.parse({ objectives }).objectives).toEqual(objectives);
  });

  it('rejects youtube lessons and non-http links', () => {
    expect(
      createTeacherLessonSchema.safeParse({ type: 'youtube', title: 'x', youtubeVideoId: 'abc' })
        .success,
    ).toBe(false);
    for (const externalUrl of ['javascript:alert(1)', 'ftp://example.com/x', 'not a url']) {
      expect(
        createTeacherLessonSchema.safeParse({ type: 'link', title: 'x', externalUrl }).success,
      ).toBe(false);
    }
    expect(
      createTeacherLessonSchema.safeParse({
        type: 'link',
        title: 'x',
        externalUrl: 'http://example.com/a',
      }).success,
    ).toBe(true);
    // Content fields belong to their type.
    expect(
      createTeacherLessonSchema.safeParse({ type: 'qcm', title: 'x', articleBody: 'y' }).success,
    ).toBe(false);
  });

  it('rejects empty patches', () => {
    expect(updateTeacherCourseSchema.safeParse({}).success).toBe(false);
    expect(updateTeacherLessonSchema.safeParse({}).success).toBe(false);
    expect(updateTeacherCourseSchema.safeParse({ coverKey: null }).success).toBe(true);
  });

  it('rejects an ordering that repeats an id', () => {
    expect(
      courseOrderSchema.safeParse({
        modules: [
          { id: UUID_A, lessonIds: [UUID_B] },
          { id: UUID_A, lessonIds: [] },
        ],
      }).success,
    ).toBe(false);
    expect(
      courseOrderSchema.safeParse({ modules: [{ id: UUID_A, lessonIds: [UUID_B, UUID_B] }] })
        .success,
    ).toBe(false);
  });
});
