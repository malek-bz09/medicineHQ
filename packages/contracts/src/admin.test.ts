import { describe, expect, it } from 'vitest';
import {
  adminAccountDetailSchema,
  adminAccountListQuerySchema,
  adminAccountListSchema,
  adminCourseDetailSchema,
  adminCourseListQuerySchema,
  adminCourseListSchema,
  adminFixtures,
  courseAccessGrantListSchema,
  courseAccessGrantParamSchema,
  courseReviewCommentBodySchema,
  createCourseAccessGrantBodySchema,
  importPlaylistBodySchema,
  importPlaylistResultSchema,
  refuseAccountBodySchema,
} from './admin';

describe('admin contracts', () => {
  it('fixtures match their schemas', () => {
    expect(importPlaylistResultSchema.parse(adminFixtures.importPlaylistResult)).toEqual(
      adminFixtures.importPlaylistResult,
    );
    expect(adminAccountListSchema.parse(adminFixtures.accountList)).toEqual(
      adminFixtures.accountList,
    );
    expect(adminAccountDetailSchema.parse(adminFixtures.accountDetail)).toEqual(
      adminFixtures.accountDetail,
    );
  });

  it('defaults the account queue to pending and rejects admin roles', () => {
    expect(adminAccountListQuerySchema.parse({})).toEqual({
      page: 1,
      pageSize: 20,
      status: 'pending',
    });
    expect(
      adminAccountListQuerySchema.parse({ role: 'teacher', status: 'suspended', page: '2' }),
    ).toEqual({ role: 'teacher', status: 'suspended', page: 2, pageSize: 20 });
    expect(adminAccountListQuerySchema.safeParse({ role: 'admin' }).success).toBe(false);
    expect(adminAccountListQuerySchema.safeParse({ status: 'nope' }).success).toBe(false);
  });

  it('requires a non-empty refusal comment', () => {
    expect(refuseAccountBodySchema.parse({ comment: '  Illisible  ' })).toEqual({
      comment: 'Illisible',
    });
    expect(refuseAccountBodySchema.safeParse({ comment: '   ' }).success).toBe(false);
    expect(refuseAccountBodySchema.safeParse({}).success).toBe(false);
  });

  it('validates the playlist import body', () => {
    const fieldId = '6f1c2a8e-3b4d-4c5e-8f60-718293a4b5c6';
    expect(
      importPlaylistBodySchema.parse({ playlistUrl: '  PLabc  ', fieldId, academicYear: 2 }),
    ).toEqual({ playlistUrl: 'PLabc', fieldId, academicYear: 2 });
    expect(importPlaylistBodySchema.safeParse({ playlistUrl: 'x', fieldId: 'nope' }).success).toBe(
      false,
    );
    expect(
      importPlaylistBodySchema.safeParse({ playlistUrl: 'x', fieldId, academicYear: 8 }).success,
    ).toBe(false);
    expect(importPlaylistBodySchema.safeParse({ playlistUrl: '', fieldId }).success).toBe(false);
  });

  it('validates course access grants (D-27)', () => {
    expect(courseAccessGrantListSchema.parse(adminFixtures.courseAccessGrantList)).toEqual(
      adminFixtures.courseAccessGrantList,
    );
    const courseId = '1b2c3d4e-5f6a-4b7c-9d8e-9fa0b1c2d3e4';
    expect(createCourseAccessGrantBodySchema.parse({ courseId, note: '  Reçu 42  ' })).toEqual({
      courseId,
      note: 'Reçu 42',
    });
    expect(createCourseAccessGrantBodySchema.parse({ courseId })).toEqual({ courseId });
    expect(createCourseAccessGrantBodySchema.safeParse({ courseId: 'nope' }).success).toBe(false);
    expect(createCourseAccessGrantBodySchema.safeParse({ courseId, note: '  ' }).success).toBe(
      false,
    );
    expect(courseAccessGrantParamSchema.safeParse({ id: 'user-1', courseId }).success).toBe(true);
    expect(courseAccessGrantParamSchema.safeParse({ id: 'user-1', courseId: 'x' }).success).toBe(
      false,
    );
  });

  it('validates the course review queue (#33)', () => {
    expect(adminCourseListSchema.parse(adminFixtures.courseList)).toEqual(adminFixtures.courseList);
    expect(adminCourseDetailSchema.parse(adminFixtures.courseDetail)).toEqual(
      adminFixtures.courseDetail,
    );
    expect(adminCourseDetailSchema.parse(adminFixtures.publishedCourse)).toEqual(
      adminFixtures.publishedCourse,
    );
    expect(adminCourseListQuerySchema.parse({})).toEqual({
      page: 1,
      pageSize: 20,
      status: 'pending_review',
    });
    expect(adminCourseListQuerySchema.parse({ status: 'published', page: '2' })).toEqual({
      status: 'published',
      page: 2,
      pageSize: 20,
    });
    expect(adminCourseListQuerySchema.safeParse({ status: 'removed' }).success).toBe(false);
    expect(courseReviewCommentBodySchema.parse({ comment: '  Trop court  ' })).toEqual({
      comment: 'Trop court',
    });
    expect(courseReviewCommentBodySchema.safeParse({ comment: '  ' }).success).toBe(false);
    expect(courseReviewCommentBodySchema.safeParse({}).success).toBe(false);
  });
});
