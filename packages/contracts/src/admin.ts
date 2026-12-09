import { z } from 'zod';
import { meProfileSchema, signUpRoleSchema } from './auth';
import { priceDzdSchema } from './catalog';
import { paginatedSchema, paginationQuerySchema } from './common';
import {
  academicYearSchema,
  accountDecisionSchema,
  accountStatusSchema,
  courseDecisionSchema,
  courseSourceSchema,
  courseStatusSchema,
  localeSchema,
} from './enums';
import { qcmFixtures, qcmForAuthorSchema } from './qcm';
import {
  teacherCourseSchema,
  teacherLessonSchema,
  teacherModuleSchema,
  teachingFixtures,
} from './teaching';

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

/**
 * GET /admin/youtube/playlists: the Medecine HQ channel's playlists (the only
 * ones the import accepts), with the course each was imported as, if any.
 */
export const channelPlaylistSchema = z.object({
  id: z.string(),
  title: z.string(),
  videoCount: z.number().int().min(0),
  thumbnailUrl: z.string().url().nullable(),
  importedCourseId: z.string().uuid().nullable(),
});
export type ChannelPlaylist = z.infer<typeof channelPlaylistSchema>;
export const channelPlaylistsSchema = z.object({ items: z.array(channelPlaylistSchema) });
export type ChannelPlaylists = z.infer<typeof channelPlaylistsSchema>;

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

// Course review queue (spec §6 Admin courses, §7 Course lifecycle, Review queues).

/**
 * GET /admin/courses query. `status` defaults to `pending_review`. Oldest
 * first for every status (by `updatedAt`, which is the submission time while
 * a course is pending: edits are blocked then), ties by id.
 */
export const adminCourseListQuerySchema = paginationQuerySchema.extend({
  status: courseStatusSchema.default('pending_review'),
});
export type AdminCourseListQuery = z.infer<typeof adminCourseListQuerySchema>;

/** The course author as a reviewer sees it (the system teacher for playlist imports). */
export const adminCourseAuthorSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
});
export type AdminCourseAuthor = z.infer<typeof adminCourseAuthorSchema>;

/**
 * A row of the course queue: the teacher's view of the course plus its
 * source and author. `submittedAt` is the submission time for
 * `pending_review` courses, else null.
 */
export const adminCourseListItemSchema = teacherCourseSchema.extend({
  source: courseSourceSchema,
  author: adminCourseAuthorSchema,
  submittedAt: z.iso.datetime().nullable(),
});
export type AdminCourseListItem = z.infer<typeof adminCourseListItemSchema>;

export const adminCourseListSchema = paginatedSchema(adminCourseListItemSchema);
export type AdminCourseList = z.infer<typeof adminCourseListSchema>;

/**
 * A lesson as a reviewer sees it: the author's view, plus `fileUrl` (a signed
 * GET URL valid 5 minutes for `video`, `slides` and `file` lessons with an
 * upload, else null) and, for `qcm` lessons, the full question set with
 * correct answers and explanations (`QcmForAuthor`; null for other types).
 */
export const adminCourseLessonSchema = teacherLessonSchema.extend({
  fileUrl: z.url().nullable(),
  qcm: qcmForAuthorSchema.nullable(),
});
export type AdminCourseLesson = z.infer<typeof adminCourseLessonSchema>;

export const adminCourseModuleSchema = teacherModuleSchema.extend({
  lessons: z.array(adminCourseLessonSchema),
});
export type AdminCourseModule = z.infer<typeof adminCourseModuleSchema>;

/** One past decision on the course, with the reviewing admin. */
export const adminCourseReviewSchema = z.object({
  decision: courseDecisionSchema,
  comment: z.string().nullable(),
  reviewedBy: z.object({ id: z.string(), name: z.string() }),
  createdAt: z.iso.datetime(),
});
export type AdminCourseReview = z.infer<typeof adminCourseReviewSchema>;

/**
 * GET /admin/courses/:id, and the response of every course action: the full
 * course with modules and lessons in display order, and the review history
 * (`reviews`, newest first).
 */
export const adminCourseDetailSchema = adminCourseListItemSchema.extend({
  modules: z.array(adminCourseModuleSchema),
  reviews: z.array(adminCourseReviewSchema),
});
export type AdminCourseDetail = z.infer<typeof adminCourseDetailSchema>;

/**
 * POST /admin/courses/:id/refuse and /unpublish body: the comment is required
 * and sent to the teacher. Publish takes no body.
 */
export const courseReviewCommentBodySchema = z.object({
  comment: z.string().trim().min(1).max(2000),
});
export type CourseReviewCommentBody = z.infer<typeof courseReviewCommentBodySchema>;

// Paid course access grants (spec §6 Admin, §7 Paid courses, D-27): review_accounts.

/** `:id` and `:courseId` of DELETE /admin/accounts/:id/grants/:courseId. */
export const courseAccessGrantParamSchema = adminAccountIdParamSchema.extend({
  courseId: z.string().uuid(),
});
export type CourseAccessGrantParam = z.infer<typeof courseAccessGrantParamSchema>;

/**
 * POST /admin/accounts/:id/grants body. The course must be paid
 * (`priceDzd > 0`, else 409 INVALID_STATE). `note` is free text such as a
 * receipt number. Idempotent: granting again keeps the first grant as is.
 */
export const createCourseAccessGrantBodySchema = z.object({
  courseId: z.string().uuid(),
  note: z.string().trim().min(1).max(500).optional(),
});
export type CreateCourseAccessGrantBody = z.infer<typeof createCourseAccessGrantBodySchema>;

/**
 * One paid course the user can open. `grantedBy` is null when the granting
 * admin's account no longer exists.
 */
export const courseAccessGrantSchema = z.object({
  course: z.object({
    id: z.string().uuid(),
    slug: z.string(),
    title: z.string(),
    priceDzd: priceDzdSchema,
  }),
  note: z.string().nullable(),
  grantedBy: z.object({ id: z.string(), name: z.string() }).nullable(),
  createdAt: z.iso.datetime(),
});
export type CourseAccessGrant = z.infer<typeof courseAccessGrantSchema>;

/** GET /admin/accounts/:id/grants: a bare array (D-11), newest first. */
export const courseAccessGrantListSchema = z.array(courseAccessGrantSchema);
export type CourseAccessGrantList = z.infer<typeof courseAccessGrantListSchema>;

// Dashboard stats (spec §6 Admin): plain counts, no charts or history.

/**
 * GET /admin/stats response (no envelope, C-18). Each count is the number of
 * items waiting in that queue, with the queue's own "pending" filter: accounts
 * `pending` (students and teachers), courses `pending_review`, opportunities
 * `pending`. A key is present only when the admin holds the queue's
 * permission (`review_accounts`, `review_courses`, `review_opportunities`);
 * the super admin gets all three.
 */
export const adminStatsSchema = z.object({
  pendingAccounts: z.number().int().min(0).optional(),
  pendingCourses: z.number().int().min(0).optional(),
  pendingOpportunities: z.number().int().min(0).optional(),
});
export type AdminStats = z.infer<typeof adminStatsSchema>;

// Typed fixtures so the web app can build screens before the API is live.

const fixtureGrant: CourseAccessGrant = {
  course: {
    id: '1b2c3d4e-5f6a-4b7c-9d8e-9fa0b1c2d3e4',
    slug: 'cardiologie-pratique',
    title: 'Cardiologie pratique',
    priceDzd: 2500,
  },
  note: 'Reçu n° 0042',
  grantedBy: { id: 'fixture-admin', name: 'Admin Comptes' },
  createdAt: '2026-11-12T10:00:00.000Z',
};

const fixtureAuthor: AdminCourseAuthor = {
  id: 'fixture-teacher',
  name: 'Dr Karim Haddad',
  email: 'karim@example.com',
};

const fixturePendingCourse: AdminCourseListItem = {
  ...teachingFixtures.courseList[0]!,
  status: 'pending_review',
  updatedAt: '2026-11-15T08:30:00.000Z',
  source: 'teacher',
  author: fixtureAuthor,
  submittedAt: '2026-11-15T08:30:00.000Z',
};

const [fixtureVideoLesson, fixtureLinkLesson] = teachingFixtures.courseDetail.modules[0]!.lessons;
const fixtureCourseModule = teachingFixtures.courseDetail.modules[0]!;

const fixtureCourseDetail: AdminCourseDetail = {
  ...fixturePendingCourse,
  lessonCount: 3,
  modules: [
    {
      ...fixtureCourseModule,
      lessons: [
        {
          ...fixtureVideoLesson!,
          fileUrl: `https://example.r2.cloudflarestorage.com/medicine-hq-private/${fixtureVideoLesson!.fileKey}?X-Amz-Expires=300`,
          qcm: null,
        },
        { ...fixtureLinkLesson!, fileUrl: null, qcm: null },
        { ...teachingFixtures.qcmLessonDetail, fileUrl: null, qcm: qcmFixtures.forAuthor },
      ],
    },
  ],
  reviews: [
    {
      decision: 'refused',
      comment: 'Ajoutez une vidéo sur l’auscultation.',
      reviewedBy: { id: 'fixture-admin', name: 'Admin Cours' },
      createdAt: '2026-11-14T16:00:00.000Z',
    },
  ],
};

export const adminFixtures = {
  /** Super admin view; an admin with only `review_courses` gets `{ pendingCourses }`. */
  stats: { pendingAccounts: 12, pendingCourses: 3, pendingOpportunities: 5 } satisfies AdminStats,
  courseList: {
    items: [fixturePendingCourse],
    total: 1,
    page: 1,
    pageSize: 20,
  } satisfies AdminCourseList,
  courseDetail: fixtureCourseDetail,
  publishedCourse: {
    ...fixtureCourseDetail,
    status: 'published',
    submittedAt: null,
    publishedAt: '2026-11-27T09:00:00.000Z',
    updatedAt: '2026-11-27T09:00:00.000Z',
    latestReview: {
      decision: 'published',
      comment: null,
      createdAt: '2026-11-27T09:00:00.000Z',
    },
    reviews: [
      {
        decision: 'published',
        comment: null,
        reviewedBy: { id: 'fixture-admin', name: 'Admin Cours' },
        createdAt: '2026-11-27T09:00:00.000Z',
      },
      ...fixtureCourseDetail.reviews,
    ],
  } satisfies AdminCourseDetail,
  courseAccessGrant: fixtureGrant,
  courseAccessGrantList: [fixtureGrant] satisfies CourseAccessGrantList,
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
