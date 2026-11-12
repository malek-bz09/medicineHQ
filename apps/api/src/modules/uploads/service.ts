import {
  UPLOAD_RULES,
  type CreateUploadBody,
  type CreateUploadResponse,
  type UploadPurpose,
} from '@mhq/contracts';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { courses } from '../../db/schema';
import { env } from '../../env';
import { AppError, errors } from '../../errors';
import { isAdminRole } from '../../middleware/access';
import { headUploadedObject, SIGNED_UPLOAD_TTL_SEC, signedUploadUrl } from '../../services/storage';
import type { SessionUser } from '../../types';

/**
 * Browser uploads straight to R2 (spec §8). The API signs a PUT for a key it
 * generates, and checks the object (HeadObject) before any key is saved.
 *
 * Keys: `documents/<userId>/<uuid>.<ext>`, `courses/<courseId>/<uuid>.<ext>`
 * (videos, slides, files) and `covers/<courseId>/<uuid>.<ext>`. Covers are
 * public, so they live in `S3_PUBLIC_BUCKET`; everything else is private.
 * Signed URLs are bearer secrets: never log them.
 */

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';

function invalidUpload(message: string): AppError {
  return new AppError('INVALID_UPLOAD', 422, message);
}

/** Key prefix for a purpose, e.g. `documents/<userId>/`. */
function prefixFor(purpose: UploadPurpose, userId: string, courseId: string | undefined): string {
  if (purpose === 'document') return `documents/${userId}/`;
  if (!courseId) throw new Error(`${purpose} uploads need a courseId`);
  return purpose === 'cover' ? `covers/${courseId}/` : `courses/${courseId}/`;
}

function bucketFor(purpose: UploadPurpose): string {
  return purpose === 'cover' ? env.S3_PUBLIC_BUCKET : env.S3_BUCKET;
}

/** Documents: students and teachers, only while `incomplete` or `refused` (spec §8). */
function assertMayUploadDocument(user: SessionUser): void {
  if (isAdminRole(user.role)) throw errors.forbidden();
  if (user.status !== 'incomplete' && user.status !== 'refused') {
    throw new AppError(
      'FORBIDDEN',
      403,
      'Documents can only be sent during onboarding or after a refusal',
    );
  }
}

/** Course files and covers: only the course's author. Unknown course → 404. */
async function assertCourseAuthor(user: SessionUser, courseId: string): Promise<void> {
  const [course] = await db
    .select({ authorId: courses.authorId })
    .from(courses)
    .where(eq(courses.id, courseId));
  if (!course) throw errors.notFound('Course not found');
  if (course.authorId !== user.id) {
    throw new AppError('FORBIDDEN', 403, 'Only the course author can upload its files');
  }
}

/**
 * POST /uploads: checks the caller may upload for the purpose, then returns a
 * presigned PUT for a fresh server-generated key. Type and size limits are
 * already enforced by `createUploadBodySchema` (400 VALIDATION).
 */
export async function createUpload(
  user: SessionUser,
  body: CreateUploadBody,
): Promise<CreateUploadResponse> {
  const rule = UPLOAD_RULES[body.purpose];
  if (rule.scope === 'user') {
    assertMayUploadDocument(user);
  } else {
    await assertCourseAuthor(user, body.courseId!);
  }

  const extension = rule.contentTypes[body.contentType]!;
  const key = `${prefixFor(body.purpose, user.id, body.courseId)}${randomUUID()}.${extension}`;
  const url = await signedUploadUrl({
    key,
    contentType: body.contentType,
    size: body.size,
    bucket: bucketFor(body.purpose),
    expiresInSec: SIGNED_UPLOAD_TTL_SEC,
  });
  return {
    key,
    url,
    method: 'PUT',
    headers: { 'content-type': body.contentType },
    expiresInSec: SIGNED_UPLOAD_TTL_SEC,
  };
}

/**
 * Checks an uploaded key before it is saved (onboarding, lessons, covers):
 * it must have the exact shape `POST /uploads` generates under the caller's
 * prefix (documents) or the course's prefix (`opts.courseId`), exist
 * (HeadObject), and match the purpose's size and type limits. Otherwise
 * 422 INVALID_UPLOAD.
 *
 * Course purposes do not re-check authorship: callers have already loaded
 * the course and checked that the caller authors it.
 */
export async function assertUploadedObject(
  key: string,
  purpose: UploadPurpose,
  user: SessionUser,
  opts: { courseId?: string } = {},
): Promise<void> {
  const rule = UPLOAD_RULES[purpose];
  if (rule.scope === 'course' && !opts.courseId) {
    throw new Error(`assertUploadedObject: ${purpose} needs opts.courseId`);
  }

  const prefix = prefixFor(purpose, user.id, opts.courseId);
  const extensions = [...new Set(Object.values(rule.contentTypes))].join('|');
  const shape = new RegExp(`^${escapeRegExp(prefix)}${UUID}\\.(?:${extensions})$`);
  if (!shape.test(key)) throw invalidUpload('File key does not belong to this upload');

  const object = await headUploadedObject(key, { bucket: bucketFor(purpose) });
  if (!object) throw invalidUpload('Uploaded file not found');
  if (object.size <= 0 || object.size > rule.maxBytes) {
    throw invalidUpload('Uploaded file size is not allowed');
  }
  const contentType = object.contentType?.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!Object.hasOwn(rule.contentTypes, contentType)) {
    throw invalidUpload('Uploaded file type is not allowed');
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
