import { describe, expect, it } from 'vitest';
import {
  catalogFixtures,
  courseDetailSchema,
  courseListQuerySchema,
  courseListSchema,
  fieldListSchema,
  teacherProfileSchema,
} from './catalog';

describe('catalog contracts', () => {
  it('fixtures match their schemas', () => {
    expect(fieldListSchema.parse(catalogFixtures.fields)).toEqual(catalogFixtures.fields);
    expect(courseListSchema.parse(catalogFixtures.courseList)).toEqual(catalogFixtures.courseList);
    expect(courseDetailSchema.parse(catalogFixtures.courseDetail)).toEqual(
      catalogFixtures.courseDetail,
    );
    expect(teacherProfileSchema.parse(catalogFixtures.teacherProfile)).toEqual(
      catalogFixtures.teacherProfile,
    );
  });

  it('coerces query strings and applies pagination defaults', () => {
    expect(courseListQuerySchema.parse({ academicYear: '3', category: 'practical' })).toEqual({
      page: 1,
      pageSize: 20,
      academicYear: 3,
      category: 'practical',
    });
  });

  it.each([
    { category: 'clinical' },
    { academicYear: '0' },
    { academicYear: '8' },
    { academicYear: 'three' },
    { fieldId: 'not-a-uuid' },
    { format: 'podcast' },
    { sort: 'oldest' },
    { q: '   ' },
    { pageSize: '101' },
  ])('rejects invalid filter %o', (query) => {
    expect(courseListQuerySchema.safeParse(query).success).toBe(false);
  });

  it('strips lesson content keys from a course detail', () => {
    const module = catalogFixtures.courseDetail.modules[0]!;
    const lesson = module.lessons[0]!;
    const parsed = courseDetailSchema.parse({
      ...catalogFixtures.courseDetail,
      modules: [
        {
          ...module,
          lessons: [{ ...lesson, youtubeVideoId: 'abc', fileKey: 'k', articleBody: 'b' }],
        },
      ],
    });
    expect(JSON.stringify(parsed)).not.toMatch(/youtubeVideoId|fileKey|articleBody/);
  });

  it.each([
    ['true', true],
    ['false', false],
  ])('parses paid=%s as a boolean', (paid, expected) => {
    expect(courseListQuerySchema.parse({ paid }).paid).toBe(expected);
  });

  it.each(['yes', '1', ''])('rejects paid=%s', (paid) => {
    expect(courseListQuerySchema.safeParse({ paid }).success).toBe(false);
  });

  it('requires a non-negative integer price on cards and accepts PAYMENT_REQUIRED', () => {
    const card = catalogFixtures.courseList.items[0]!;
    expect(
      courseListSchema.safeParse({
        ...catalogFixtures.courseList,
        items: [{ ...card, priceDzd: -1 }],
      }).success,
    ).toBe(false);
    const { priceDzd: _omitted, ...withoutPrice } = card;
    expect(
      courseListSchema.safeParse({ ...catalogFixtures.courseList, items: [withoutPrice] }).success,
    ).toBe(false);
    expect(courseDetailSchema.parse(catalogFixtures.courseDetail).lockedReason).toBe(
      'PAYMENT_REQUIRED',
    );
  });
});
