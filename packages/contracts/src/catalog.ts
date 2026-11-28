import { z } from 'zod';
import { paginatedSchema, paginationQuerySchema, type Paginated } from './common';
import {
  academicYearSchema,
  courseCategorySchema,
  courseFormatSchema,
  courseSourceSchema,
  lessonTypeSchema,
} from './enums';

/**
 * Public catalogue contracts (spec §6 Catalogue, §7 year rule, §7 Paid courses).
 * Catalogue responses never carry video IDs, file keys, article bodies or
 * QCM content (spec §7 "Video IDs and files"). Cards show `priceDzd` (D-27).
 */

export const fieldSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  nameFr: z.string(),
  nameAr: z.string(),
});
export type Field = z.infer<typeof fieldSchema>;

/** GET /fields */
export const fieldListSchema = z.array(fieldSchema);
export type FieldList = z.infer<typeof fieldListSchema>;

export const courseSortSchema = z.enum(['newest']);
export type CourseSort = z.infer<typeof courseSortSchema>;

/** Price in Algerian dinars; 0 means free, > 0 means paid (spec §7 Paid courses). */
export const priceDzdSchema = z.number().int().min(0);
export const courseObjectivesSchema = z.array(z.string().trim().min(1).max(500)).max(20);

/**
 * GET /courses query. Only published courses are ever listed. `paid=true`
 * keeps courses with `priceDzd > 0`, `paid=false` the free ones.
 */
export const courseListQuerySchema = paginationQuerySchema.extend({
  category: courseCategorySchema.optional(),
  paid: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  fieldId: z.string().uuid().optional(),
  format: courseFormatSchema.optional(),
  academicYear: z.coerce.number().pipe(academicYearSchema).optional(),
  authorId: z.string().min(1).max(200).optional(),
  q: z.string().trim().min(1).max(200).optional(),
  sort: courseSortSchema.optional(),
});
export type CourseListQuery = z.infer<typeof courseListQuerySchema>;

export const courseAuthorSchema = z.object({
  id: z.string(),
  name: z.string(),
});
export type CourseAuthor = z.infer<typeof courseAuthorSchema>;

export const courseCardSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  category: courseCategorySchema,
  /** Required year for practical courses; null for theoretical ones. */
  academicYear: academicYearSchema.nullable(),
  format: courseFormatSchema,
  source: courseSourceSchema,
  /** 0 for free courses; practical courses are always paid, imports always free. */
  priceDzd: priceDzdSchema,
  field: fieldSchema,
  author: courseAuthorSchema,
  lessonCount: z.number().int().min(0),
  publishedAt: z.iso.datetime(),
});
export type CourseCard = z.infer<typeof courseCardSchema>;

/** GET /courses response. */
export const courseListSchema = paginatedSchema(courseCardSchema);
export type CourseList = Paginated<CourseCard>;

/** Why a signed-in viewer cannot follow a course (spec §4 access matrix, §7). */
export const courseLockedReasonSchema = z.enum([
  'YEAR_REQUIRED',
  'UNAUTHENTICATED',
  'ONBOARDING_REQUIRED',
  'ACCOUNT_PENDING',
  'ACCOUNT_REFUSED',
  'FORBIDDEN',
  'PAYMENT_REQUIRED',
]);
export type CourseLockedReason = z.infer<typeof courseLockedReasonSchema>;

/** Curriculum entry: titles and types only, never lesson content. */
export const curriculumLessonSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  type: lessonTypeSchema,
  position: z.number().int(),
  durationSec: z.number().int().nullable(),
});
export type CurriculumLesson = z.infer<typeof curriculumLessonSchema>;

export const curriculumModuleSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  position: z.number().int(),
  lessons: z.array(curriculumLessonSchema),
});
export type CurriculumModule = z.infer<typeof curriculumModuleSchema>;

/**
 * GET /courses/:slug (onboarded users only, spec v3 §6). `canAccess` and
 * `lockedReason` say whether this viewer may enroll and follow the course.
 */
export const courseDetailSchema = courseCardSchema.extend({
  modules: z.array(curriculumModuleSchema),
  objectives: courseObjectivesSchema.default([]),
  canAccess: z.boolean().optional(),
  lockedReason: courseLockedReasonSchema.nullable().optional(),
});
export type CourseDetail = z.infer<typeof courseDetailSchema>;

/** GET /teachers/:id: public profile with published courses, newest first. */
export const teacherProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  specialty: z.string(),
  bio: z.string().nullable(),
  courses: z.array(courseCardSchema),
});
export type TeacherProfile = z.infer<typeof teacherProfileSchema>;

export const teacherIdParamSchema = z.object({ id: z.string().min(1).max(200) });

/**
 * GET /qcms query (spec §7 QCM bank). Same filter semantics as GET /courses:
 * `fieldId`, `category` and `academicYear` filter the parent course; `q`
 * matches the QCM title or the course title (ILIKE, case-insensitive).
 */
export const qcmBankQuerySchema = paginationQuerySchema.extend({
  fieldId: z.string().uuid().optional(),
  category: courseCategorySchema.optional(),
  academicYear: z.coerce.number().pipe(academicYearSchema).optional(),
  q: z.string().trim().min(1).max(200).optional(),
});
export type QcmBankQuery = z.infer<typeof qcmBankQuerySchema>;

/** Parent course of a bank QCM. `id` is what `POST /courses/:id/enroll` takes (D-23). */
export const qcmBankCourseSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  category: courseCategorySchema,
  academicYear: academicYearSchema.nullable(),
  priceDzd: priceDzdSchema,
  field: fieldSchema,
});
export type QcmBankCourse = z.infer<typeof qcmBankCourseSchema>;

/**
 * One QCM lesson of a published course. Never carries questions, options,
 * answers or explanations (spec §7 QCM bank).
 */
export const qcmBankItemSchema = z.object({
  lessonId: z.string().uuid(),
  title: z.string(),
  questionCount: z.number().int().min(1),
  course: qcmBankCourseSchema,
});
export type QcmBankItem = z.infer<typeof qcmBankItemSchema>;

/** GET /qcms response. */
export const qcmBankListSchema = paginatedSchema(qcmBankItemSchema);
export type QcmBankList = Paginated<QcmBankItem>;

// Typed fixtures so the web app can build screens before the API is live.

const fixtureField: Field = {
  id: '6f1c2a8e-3b4d-4c5e-8f60-718293a4b5c6',
  slug: 'cardiologie',
  nameFr: 'Cardiologie',
  nameAr: 'طب القلب',
};

const fixtureAuthor: CourseAuthor = {
  id: 'system-teacher-medecine-hq',
  name: 'Medecine HQ Algeria',
};

const fixtureTheoreticalCard: CourseCard = {
  id: '0a1b2c3d-4e5f-4a6b-8c7d-8e9fa0b1c2d3',
  slug: 'introduction-cardiologie',
  title: 'Introduction à la cardiologie',
  description: 'Les bases de la physiologie cardiaque.',
  category: 'theoretical',
  academicYear: null,
  format: 'mixed',
  source: 'teacher',
  priceDzd: 0,
  field: fixtureField,
  author: fixtureAuthor,
  lessonCount: 2,
  publishedAt: '2026-11-10T09:00:00.000Z',
};

const fixturePracticalCard: CourseCard = {
  id: '1b2c3d4e-5f6a-4b7c-9d8e-9fa0b1c2d3e4',
  slug: 'cardiologie-pratique',
  title: 'Cardiologie pratique',
  description: "Lecture d'ECG et examen clinique.",
  category: 'practical',
  academicYear: 3,
  format: 'video',
  source: 'teacher',
  priceDzd: 2500,
  field: fixtureField,
  author: fixtureAuthor,
  lessonCount: 1,
  publishedAt: '2026-11-11T09:00:00.000Z',
};

const fixtureCourseDetail: CourseDetail = {
  ...fixturePracticalCard,
  objectives: [],
  modules: [
    {
      id: '2c3d4e5f-6a7b-4c8d-8e9f-a0b1c2d3e4f5',
      title: 'Module 1',
      position: 0,
      lessons: [
        {
          id: '3d4e5f6a-7b8c-4d9e-8fa0-b1c2d3e4f5a6',
          title: 'Lire un ECG',
          type: 'article',
          position: 0,
          durationSec: 840,
        },
      ],
    },
  ],
  canAccess: false,
  lockedReason: 'PAYMENT_REQUIRED',
};

export const catalogFixtures = {
  fields: [fixtureField] satisfies FieldList,
  courseList: {
    items: [fixturePracticalCard, fixtureTheoreticalCard],
    total: 2,
    page: 1,
    pageSize: 20,
  } satisfies CourseList,
  courseDetail: fixtureCourseDetail,
  qcmBank: {
    items: [
      {
        lessonId: '4e5f6a7b-8c9d-4e0f-9a1b-c2d3e4f5a6b7',
        title: 'QCM — Insuffisance cardiaque',
        questionCount: 20,
        course: {
          id: fixturePracticalCard.id,
          slug: fixturePracticalCard.slug,
          title: fixturePracticalCard.title,
          category: fixturePracticalCard.category,
          academicYear: fixturePracticalCard.academicYear,
          priceDzd: fixturePracticalCard.priceDzd,
          field: fixtureField,
        },
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
  } satisfies QcmBankList,
  teacherProfile: {
    id: fixtureAuthor.id,
    name: fixtureAuthor.name,
    specialty: 'Medecine HQ Algeria',
    bio: null,
    courses: [fixturePracticalCard, fixtureTheoreticalCard],
  } satisfies TeacherProfile,
};

// Reference lists for the onboarding selects (spec §6). Bare arrays (D-11).

export const universitySchema = fieldSchema;
export type University = z.infer<typeof universitySchema>;

/** GET /universities */
export const universityListSchema = z.array(universitySchema);
export type UniversityList = z.infer<typeof universityListSchema>;

export const majorSchema = fieldSchema;
export type Major = z.infer<typeof majorSchema>;

/** GET /majors */
export const majorListSchema = z.array(majorSchema);
export type MajorList = z.infer<typeof majorListSchema>;

export const referenceListFixtures = {
  universities: [
    {
      id: '7a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      slug: 'universite-alger-1',
      nameFr: "Université d'Alger 1",
      nameAr: 'جامعة الجزائر 1',
    },
  ] satisfies UniversityList,
  majors: [
    {
      id: '8b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
      slug: 'medecine',
      nameFr: 'Médecine',
      nameAr: 'الطب',
    },
  ] satisfies MajorList,
};
