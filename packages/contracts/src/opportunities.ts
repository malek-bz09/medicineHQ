import { z } from 'zod';
import { paginatedSchema, paginationQuerySchema, type Paginated } from './common';
import { opportunityStatusSchema, roleSchema } from './enums';

/**
 * Opportunity contracts (spec §6 Opportunities, §7 Opportunity lifecycle).
 * Public responses never carry the review comment, the reviewer or the
 * author's email.
 */

export const OPPORTUNITY_TITLE_MIN = 3;
export const OPPORTUNITY_TITLE_MAX = 150;
export const OPPORTUNITY_DESCRIPTION_MIN = 10;
export const OPPORTUNITY_DESCRIPTION_MAX = 5000;
/** Submissions per user in any rolling 24 h window (spec §7). */
export const OPPORTUNITY_DAILY_LIMIT = 5;

export const opportunityLabelSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  nameFr: z.string(),
  nameAr: z.string(),
});
export type OpportunityLabel = z.infer<typeof opportunityLabelSchema>;

/** GET /opportunity-labels: a bare array (D-11). */
export const opportunityLabelListSchema = z.array(opportunityLabelSchema);
export type OpportunityLabelList = z.infer<typeof opportunityLabelListSchema>;

const titleSchema = z.string().trim().min(OPPORTUNITY_TITLE_MIN).max(OPPORTUNITY_TITLE_MAX);
const descriptionSchema = z
  .string()
  .trim()
  .min(OPPORTUNITY_DESCRIPTION_MIN)
  .max(OPPORTUNITY_DESCRIPTION_MAX);

/** POST /opportunities body. */
export const createOpportunitySchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  labelId: z.string().uuid(),
});
export type CreateOpportunityInput = z.infer<typeof createOpportunitySchema>;

/** PATCH /opportunities/:id body: any subset, at least one field. */
export const updateOpportunitySchema = createOpportunitySchema
  .partial()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'At least one field is required',
  });
export type UpdateOpportunityInput = z.infer<typeof updateOpportunitySchema>;

/** GET /opportunities query. Only published posts are ever listed. */
export const opportunityListQuerySchema = paginationQuerySchema.extend({
  labelId: z.string().uuid().optional(),
});
export type OpportunityListQuery = z.infer<typeof opportunityListQuerySchema>;

export const opportunityAuthorSchema = z.object({
  id: z.string(),
  name: z.string(),
});
export type OpportunityAuthor = z.infer<typeof opportunityAuthorSchema>;

/** A published post as anyone sees it. */
export const opportunitySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  label: opportunityLabelSchema,
  author: opportunityAuthorSchema,
  publishedAt: z.iso.datetime(),
});
export type Opportunity = z.infer<typeof opportunitySchema>;

/** GET /opportunities response, newest `publishedAt` first. */
export const opportunityListSchema = paginatedSchema(opportunitySchema);
export type OpportunityList = Paginated<Opportunity>;

/**
 * The author's own post in any status, with the admin's comment
 * (set when refused or removed). Returned by GET /me/opportunities,
 * POST /opportunities (201) and PATCH /opportunities/:id.
 */
export const myOpportunitySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  label: opportunityLabelSchema,
  status: opportunityStatusSchema,
  reviewComment: z.string().nullable(),
  publishedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type MyOpportunity = z.infer<typeof myOpportunitySchema>;

/** GET /me/opportunities: a bare array, newest first. */
export const myOpportunityListSchema = z.array(myOpportunitySchema);
export type MyOpportunityList = z.infer<typeof myOpportunityListSchema>;

// Typed fixtures so the web app can build screens before the API is live.

const fixtureInternshipLabel: OpportunityLabel = {
  id: '7a8b9c0d-1e2f-4a3b-8c4d-5e6f7a8b9c0d',
  slug: 'internship',
  nameFr: 'Stage',
  nameAr: 'تربص',
};

const fixtureJobLabel: OpportunityLabel = {
  id: '8b9c0d1e-2f3a-4b4c-9d5e-6f7a8b9c0d1e',
  slug: 'job',
  nameFr: 'Emploi',
  nameAr: 'وظيفة',
};

const fixturePublished: Opportunity = {
  id: '9c0d1e2f-3a4b-4c5d-8e6f-7a8b9c0d1e2f',
  title: "Stage d'été — service de cardiologie",
  description: 'Stage de quatre semaines au CHU, ouvert aux étudiants de 4e année et plus.',
  label: fixtureInternshipLabel,
  author: { id: 'fixture-student-id', name: 'Amina B.' },
  publishedAt: '2026-11-10T09:00:00.000Z',
};

const fixtureMyPending: MyOpportunity = {
  id: '0d1e2f3a-4b5c-4d6e-9f7a-8b9c0d1e2f3a',
  title: 'Médecin généraliste — clinique privée',
  description: 'Poste à temps plein à Alger, expérience de deux ans souhaitée.',
  label: fixtureJobLabel,
  status: 'pending',
  reviewComment: null,
  publishedAt: null,
  createdAt: '2026-11-11T08:00:00.000Z',
  updatedAt: '2026-11-11T08:00:00.000Z',
};

const fixtureMyRefused: MyOpportunity = {
  ...fixtureMyPending,
  id: '1e2f3a4b-5c6d-4e7f-8a8b-9c0d1e2f3a4b',
  status: 'refused',
  reviewComment: 'Précisez la ville et la date de début.',
  createdAt: '2026-11-09T08:00:00.000Z',
  updatedAt: '2026-11-10T08:00:00.000Z',
};

export const opportunityFixtures = {
  labels: [fixtureInternshipLabel, fixtureJobLabel] satisfies OpportunityLabelList,
  list: {
    items: [fixturePublished],
    total: 1,
    page: 1,
    pageSize: 20,
  } satisfies OpportunityList,
  myOpportunities: [fixtureMyPending, fixtureMyRefused] satisfies MyOpportunityList,
  created: fixtureMyPending,
};

// Moderation queue (spec §6 Admin, §7 Opportunity lifecycle, Review queues).

/** Longest refusal comment or removal reason. */
export const OPPORTUNITY_REVIEW_COMMENT_MAX = 2000;

/** GET /admin/opportunities query: one status (default `pending`), oldest `createdAt` first. */
export const adminOpportunityListQuerySchema = paginationQuerySchema.extend({
  status: opportunityStatusSchema.default('pending'),
});
export type AdminOpportunityListQuery = z.infer<typeof adminOpportunityListQuerySchema>;

/** The author as a moderator sees them. */
export const adminOpportunityAuthorSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
});
export type AdminOpportunityAuthor = z.infer<typeof adminOpportunityAuthorSchema>;

/**
 * A post in any status as a moderator sees it. `reviewComment` holds the
 * refusal comment or the removal reason. Returned by GET /admin/opportunities
 * (items), GET /admin/opportunities/:id and every moderation action.
 */
export const adminOpportunitySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string(),
  label: opportunityLabelSchema,
  author: adminOpportunityAuthorSchema,
  status: opportunityStatusSchema,
  reviewComment: z.string().nullable(),
  createdAt: z.iso.datetime(),
  publishedAt: z.iso.datetime().nullable(),
});
export type AdminOpportunity = z.infer<typeof adminOpportunitySchema>;

export const adminOpportunityListSchema = paginatedSchema(adminOpportunitySchema);
export type AdminOpportunityList = Paginated<AdminOpportunity>;

const reviewTextSchema = z.string().trim().min(1).max(OPPORTUNITY_REVIEW_COMMENT_MAX);

/** POST /admin/opportunities/:id/refuse body (pending → refused). */
export const refuseOpportunitySchema = z.object({ comment: reviewTextSchema });
export type RefuseOpportunityInput = z.infer<typeof refuseOpportunitySchema>;

/** POST /admin/opportunities/:id/remove body (published → removed). */
export const removeOpportunitySchema = z.object({ reason: reviewTextSchema });
export type RemoveOpportunityInput = z.infer<typeof removeOpportunitySchema>;

const fixtureAdminPending: AdminOpportunity = {
  id: fixtureMyPending.id,
  title: fixtureMyPending.title,
  description: fixtureMyPending.description,
  label: fixtureJobLabel,
  author: {
    id: 'fixture-teacher-id',
    name: 'Karim D.',
    email: 'karim@example.com',
    role: 'teacher',
  },
  status: 'pending',
  reviewComment: null,
  createdAt: fixtureMyPending.createdAt,
  publishedAt: null,
};

export const adminOpportunityFixtures = {
  queue: {
    items: [fixtureAdminPending],
    total: 1,
    page: 1,
    pageSize: 20,
  } satisfies AdminOpportunityList,
  published: {
    ...fixtureAdminPending,
    status: 'published',
    publishedAt: '2026-11-11T10:00:00.000Z',
  } satisfies AdminOpportunity,
};
