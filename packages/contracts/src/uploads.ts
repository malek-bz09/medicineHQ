/**
 * File uploads (spec §8 Files). The browser asks `POST /uploads` for a
 * presigned PUT, sends the file straight to R2, then sends the returned `key`
 * with its form; the API checks the object (HeadObject) before saving the key.
 */
import { z } from 'zod';

/**
 * What a file is for. Slides and generic lesson files are separate purposes
 * because their allowed types differ (slides: PDF only).
 */
export const uploadPurposeSchema = z.enum([
  'document',
  'lesson_video',
  'lesson_file_slides',
  'lesson_file',
  'cover',
]);
export type UploadPurpose = z.infer<typeof uploadPurposeSchema>;

const MB = 1024 * 1024;

/** Allowed content types and the key extension each one gets. */
const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png' } as const;
const PDF_TYPE = { 'application/pdf': 'pdf' } as const;

export type UploadRule = {
  /** Allowed content types → extension of the generated key. */
  contentTypes: Readonly<Record<string, string>>;
  /** Largest allowed size in bytes. */
  maxBytes: number;
  /** `user`: key under `documents/<userId>/`; `course`: needs a `courseId` the caller authors. */
  scope: 'user' | 'course';
};

/** Limits per purpose (spec §8). The web app can use them to check a file before asking. */
export const UPLOAD_RULES: Record<UploadPurpose, UploadRule> = {
  document: { contentTypes: { ...IMAGE_TYPES, ...PDF_TYPE }, maxBytes: 5 * MB, scope: 'user' },
  lesson_video: { contentTypes: { 'video/mp4': 'mp4' }, maxBytes: 500 * MB, scope: 'course' },
  lesson_file_slides: { contentTypes: PDF_TYPE, maxBytes: 50 * MB, scope: 'course' },
  lesson_file: {
    contentTypes: {
      ...PDF_TYPE,
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
      ...IMAGE_TYPES,
    },
    maxBytes: 50 * MB,
    scope: 'course',
  },
  cover: {
    contentTypes: { ...IMAGE_TYPES, 'image/webp': 'webp' },
    maxBytes: 2 * MB,
    scope: 'course',
  },
};

/**
 * Body of `POST /uploads`. Type and size outside the purpose's limits, or a
 * missing/extra `courseId`, are a 400 VALIDATION.
 */
export const createUploadBodySchema = z
  .object({
    purpose: uploadPurposeSchema,
    contentType: z.string().trim().toLowerCase().min(1).max(200),
    size: z.number().int().positive(),
    courseId: z.string().uuid().optional(),
  })
  .strict()
  .superRefine((body, ctx) => {
    const rule = UPLOAD_RULES[body.purpose];
    if (!Object.hasOwn(rule.contentTypes, body.contentType)) {
      ctx.addIssue({
        code: 'custom',
        path: ['contentType'],
        message: `Allowed types: ${Object.keys(rule.contentTypes).join(', ')}`,
      });
    }
    if (body.size > rule.maxBytes) {
      ctx.addIssue({
        code: 'custom',
        path: ['size'],
        message: `At most ${rule.maxBytes} bytes`,
      });
    }
    if (rule.scope === 'course' && body.courseId === undefined) {
      ctx.addIssue({ code: 'custom', path: ['courseId'], message: 'courseId is required' });
    }
    if (rule.scope === 'user' && body.courseId !== undefined) {
      ctx.addIssue({ code: 'custom', path: ['courseId'], message: 'courseId is not allowed' });
    }
  });
export type CreateUploadBody = z.infer<typeof createUploadBodySchema>;

/**
 * Response of `POST /uploads` (200). PUT the file to `url` with exactly
 * `headers` before `expiresInSec` runs out, then send `key` with the form.
 * The content type and the declared `size` (Content-Length, set by the
 * browser) are part of the signature: the body must be exactly `size` bytes.
 */
export const createUploadResponseSchema = z.object({
  key: z.string(),
  url: z.url(),
  method: z.literal('PUT'),
  headers: z.record(z.string(), z.string()),
  expiresInSec: z.number().int().positive(),
});
export type CreateUploadResponse = z.infer<typeof createUploadResponseSchema>;

// Typed fixtures so the web app can build screens before the API is live.
export const uploadFixtures = {
  documentRequest: {
    purpose: 'document',
    contentType: 'image/jpeg',
    size: 812_345,
  } satisfies CreateUploadBody,
  documentResponse: {
    key: 'documents/fixture-student-incomplete/7c1e2f3a-4b5c-4d6e-8f70-8192a3b4c5d6.jpg',
    url: 'https://example.r2.cloudflarestorage.com/medicine-hq-private/documents/fixture.jpg?X-Amz-Signature=fixture',
    method: 'PUT',
    headers: { 'content-type': 'image/jpeg' },
    expiresInSec: 600,
  } satisfies CreateUploadResponse,
};
