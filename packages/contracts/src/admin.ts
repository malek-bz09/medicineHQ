import { z } from 'zod';
import { meProfileSchema, signUpRoleSchema } from './auth';
import { paginatedSchema, paginationQuerySchema } from './common';
import {
  academicYearSchema,
  accountDecisionSchema,
  accountStatusSchema,
  localeSchema,
} from './enums';

/**
 * Admin review queues, stats, playlist import and super admin contracts.
 */

// Playlist import (spec §6 Admin, §7 Playlist import).

/**
 * POST /admin/courses/import-playlist body. `playlistUrl` is a YouTube URL
 * with a `list=` parameter, or a bare playlist id; the API answers 400
 * `VALIDATION` when it holds no playlist id.
 */
export const importPlaylistBodySchema = z.object({
  playlistUrl: z.string().trim().min(1).max(2048),
  fieldId: z.string().uuid(),
  academicYear: academicYearSchema.optional(),
});
export type ImportPlaylistBody = z.infer<typeof importPlaylistBodySchema>;

/**
 * POST /admin/courses/import-playlist response (201). `skipped` counts the
 * private and deleted videos left out of the course.
 */
export const importPlaylistResultSchema = z.object({
  courseId: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  lessonCount: z.number().int().min(1),
  skipped: z.number().int().min(0),
});
export type ImportPlaylistResult = z.infer<typeof importPlaylistResultSchema>;

// Account review queue (spec §4, §6 Admin accounts, §7 Review queues).

/**
 * GET /admin/accounts query. Only students and teachers are reviewable;
 * `status` defaults to `pending`. Oldest first (by `submittedAt` for pending).
 */
export const adminAccountListQuerySchema = paginationQuerySchema.extend({
  role: signUpRoleSchema.optional(),
  status: accountStatusSchema.default('pending'),
});
export type AdminAccountListQuery = z.infer<typeof adminAccountListQuerySchema>;

/** `:id` of the account routes (Better Auth user ids are text, not uuids). */
export const adminAccountIdParamSchema = z.object({ id: z.string().min(1).max(200) });
export type AdminAccountIdParam = z.infer<typeof adminAccountIdParamSchema>;

/**
 * A row of the account queue. `submittedAt` is when the account last changed
 * (onboarding or document resubmission) for `pending` accounts, else null.
 */
export const adminAccountListItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  role: signUpRoleSchema,
  status: accountStatusSchema,
  createdAt: z.iso.datetime(),
  submittedAt: z.iso.datetime().nullable(),
});
export type AdminAccountListItem = z.infer<typeof adminAccountListItemSchema>;

export const adminAccountListSchema = paginatedSchema(adminAccountListItemSchema);
export type AdminAccountList = z.infer<typeof adminAccountListSchema>;

/** One past decision on the account, with the reviewing admin. */
export const adminAccountReviewSchema = z.object({
  decision: accountDecisionSchema,
  comment: z.string().nullable(),
  reviewedBy: z.object({ id: z.string(), name: z.string() }),
  createdAt: z.iso.datetime(),
});
export type AdminAccountReview = z.infer<typeof adminAccountReviewSchema>;

/**
 * GET /admin/accounts/:id, and the response of every account action. `profile`
 * is the same shape as in `GET /me` (null before onboarding). `documentUrl` is
 * a signed GET URL valid 5 minutes for the student enrollment card or the
 * teacher diploma, or null when there is no document. `reviews` is newest first.
 */
export const adminAccountDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  role: signUpRoleSchema,
  status: accountStatusSchema,
  locale: localeSchema,
  createdAt: z.iso.datetime(),
  submittedAt: z.iso.datetime().nullable(),
  profile: meProfileSchema.nullable(),
  documentUrl: z.url().nullable(),
  professionalNumber: z.string().nullable(),
  reviews: z.array(adminAccountReviewSchema),
});
export type AdminAccountDetail = z.infer<typeof adminAccountDetailSchema>;

/** POST /admin/accounts/:id/refuse body: the comment is required and sent to the user. */
export const refuseAccountBodySchema = z.object({
  comment: z.string().trim().min(1).max(2000),
});
export type RefuseAccountBody = z.infer<typeof refuseAccountBodySchema>;

// Typed fixtures so the web app can build screens before the API is live.

export const adminFixtures = {
  importPlaylistResult: {
    courseId: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
    slug: 'anatomie-generale-k3x9p2',
    title: 'Anatomie générale',
    lessonCount: 118,
    skipped: 2,
  } satisfies ImportPlaylistResult,
  accountList: {
    items: [
      {
        id: 'fixture-student-pending',
        name: 'Amina Benali',
        email: 'amina@example.com',
        role: 'student',
        status: 'pending',
        createdAt: '2026-11-10T09:00:00.000Z',
        submittedAt: '2026-11-10T09:30:00.000Z',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
  } satisfies AdminAccountList,
  accountDetail: {
    id: 'fixture-teacher-refused',
    name: 'Dr Karim Haddad',
    email: 'karim@example.com',
    role: 'teacher',
    status: 'refused',
    locale: 'ar',
    createdAt: '2026-11-10T09:00:00.000Z',
    submittedAt: null,
    profile: {
      kind: 'teacher',
      specialty: 'Cardiologie',
      bio: null,
      credentialType: 'diploma',
      professionalNumber: null,
      hasDocument: true,
    },
    documentUrl:
      'https://example.r2.cloudflarestorage.com/medicine-hq-private/documents/fixture-teacher-refused/diploma.pdf?X-Amz-Expires=300',
    professionalNumber: null,
    reviews: [
      {
        decision: 'refused',
        comment: 'Diplôme illisible, merci de téléverser une copie plus claire.',
        reviewedBy: { id: 'fixture-admin', name: 'Admin Comptes' },
        createdAt: '2026-11-11T10:00:00.000Z',
      },
    ],
  } satisfies AdminAccountDetail,
};
