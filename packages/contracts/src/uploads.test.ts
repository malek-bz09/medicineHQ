import { describe, expect, it } from 'vitest';
import {
  createUploadBodySchema,
  createUploadResponseSchema,
  UPLOAD_RULES,
  uploadFixtures,
} from './uploads';

const MB = 1024 * 1024;
const COURSE_ID = '7a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

describe('upload contracts', () => {
  it('fixtures match their schemas', () => {
    expect(createUploadBodySchema.parse(uploadFixtures.documentRequest)).toEqual(
      uploadFixtures.documentRequest,
    );
    expect(createUploadResponseSchema.parse(uploadFixtures.documentResponse)).toEqual(
      uploadFixtures.documentResponse,
    );
  });

  it.each([
    { purpose: 'document', contentType: 'application/pdf', size: 5 * MB },
    { purpose: 'document', contentType: 'IMAGE/PNG', size: 1 },
    { purpose: 'lesson_video', contentType: 'video/mp4', size: 500 * MB, courseId: COURSE_ID },
    { purpose: 'lesson_file_slides', contentType: 'application/pdf', size: 1, courseId: COURSE_ID },
    {
      purpose: 'lesson_file',
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: 50 * MB,
      courseId: COURSE_ID,
    },
    { purpose: 'cover', contentType: 'image/webp', size: 2 * MB, courseId: COURSE_ID },
  ])('accepts %o', (body) => {
    expect(createUploadBodySchema.safeParse(body).success).toBe(true);
  });

  it.each([
    // A 6 MB enrollment card.
    { purpose: 'document', contentType: 'image/jpeg', size: 6 * MB },
    { purpose: 'document', contentType: 'image/webp', size: 1 },
    { purpose: 'document', contentType: 'image/jpeg', size: 1, courseId: COURSE_ID },
    { purpose: 'document', contentType: 'image/jpeg', size: 0 },
    // Slides are PDF only.
    {
      purpose: 'lesson_file_slides',
      contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      size: 1,
      courseId: COURSE_ID,
    },
    { purpose: 'lesson_video', contentType: 'video/webm', size: 1, courseId: COURSE_ID },
    { purpose: 'lesson_video', contentType: 'video/mp4', size: 500 * MB + 1, courseId: COURSE_ID },
    { purpose: 'lesson_file', contentType: 'application/pdf', size: 1 },
    { purpose: 'cover', contentType: 'image/png', size: 2 * MB + 1, courseId: COURSE_ID },
    { purpose: 'cover', contentType: 'image/png', size: 1, courseId: 'not-a-uuid' },
    { purpose: 'avatar', contentType: 'image/png', size: 1 },
    { purpose: 'document', contentType: 'toString', size: 1 },
  ])('rejects %o', (body) => {
    expect(createUploadBodySchema.safeParse(body).success).toBe(false);
  });

  it('gives every allowed type an extension', () => {
    for (const rule of Object.values(UPLOAD_RULES)) {
      for (const extension of Object.values(rule.contentTypes)) {
        expect(extension).toMatch(/^[a-z0-9]+$/);
      }
    }
  });
});
