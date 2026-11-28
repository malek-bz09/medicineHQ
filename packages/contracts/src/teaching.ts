import { z } from 'zod';
import { courseObjectivesSchema, priceDzdSchema } from './catalog';
import {
  academicYearSchema,
  courseCategorySchema,
  courseDecisionSchema,
  courseFormatSchema,
  courseStatusSchema,
  lessonTypeSchema,
  type CourseCategory,
} from './enums';
import { qcmFixtures, qcmForAuthorSchema } from './qcm';

/**
 * Teacher course builder contracts (spec §6 Teacher, §7 Course lifecycle,
 * D-27, D-28): courses, modules ("chapters" in the UI), lessons and their
 * ordering. Paths are relative to `/api/teacher`. Uploaded files are sent as
 * the `key` returned by `POST /uploads`; the API checks the object before
 * saving it (spec §8).
 */

const titleSchema = z.string().trim().min(1).max(200);
const courseDescriptionSchema = z.string().trim().min(1).max(5000);
/** Optional module/lesson description; null clears it on PATCH. */
const optionalDescriptionSchema = z.string().trim().max(2000).nullable().optional();
const uploadKeySchema = z.string().trim().min(1).max(500);
/** Markdown body of an article lesson. */
const articleBodySchema = z.string().trim().min(1).max(100_000);
/** Read by the browser from the uploaded file's metadata (spec §7 Progress). */
const durationSecSchema = z.number().int().min(0).max(86_400);

/** External link of a `link` lesson: http or https only (spec §7 Video IDs and files). */
export const externalUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .pipe(z.url({ protocol: /^https?$/, message: 'Only http and https links are allowed' }));

// Category, year and price rules (spec §7, D-27). They mirror the DB CHECKs
// `courses_practical_requires_year` and `courses_practical_requires_price`.

export type CourseCategoryRuleInput = {
  category: CourseCategory;
  academicYear?: number | null;
  priceDzd: number;
};

export type CourseRuleIssue = { path: 'academicYear' | 'priceDzd'; message: string };

/**
 * The shared category refine: a practical course names its year and is paid.
 * Used by `createTeacherCourseSchema` and by the API on the merged course
 * after a PATCH.
 */
export function courseCategoryRuleIssues(course: CourseCategoryRuleInput): CourseRuleIssue[] {
  if (course.category !== 'practical') return [];
  const issues: CourseRuleIssue[] = [];
  if (course.academicYear === null || course.academicYear === undefined) {
    issues.push({ path: 'academicYear', message: 'A practical course must name its year' });
  }
  if (course.priceDzd <= 0) {
    issues.push({ path: 'priceDzd', message: 'A practical course must be paid' });
  }
  return issues;
}

/**
 * POST /teacher/courses body: creates a draft. `priceDzd` defaults to 0
 * (free). The cover is set afterwards with PATCH: its upload key lives under
 * the course id (spec §8).
 */
export const createTeacherCourseSchema = z
  .strictObject({
    title: titleSchema,
    description: courseDescriptionSchema,
    fieldId: z.string().uuid(),
    format: courseFormatSchema,
    category: courseCategorySchema,
    academicYear: academicYearSchema.nullable().optional(),
    priceDzd: priceDzdSchema.default(0),
    objectives: courseObjectivesSchema.default([]),
  })
  .superRefine((course, ctx) => {
    for (const issue of courseCategoryRuleIssues(course)) {
      ctx.addIssue({ code: 'custom', path: [issue.path], message: issue.message });
    }
  });
export type CreateTeacherCourse = z.infer<typeof createTeacherCourseSchema>;
export type CreateTeacherCourseInput = z.input<typeof createTeacherCourseSchema>;

/**
 * PATCH /teacher/courses/:id body. The category rules are checked on the
 * course as it would be after the change (400 `VALIDATION`). `coverKey` is a
 * `cover` upload key for this course, or null to remove the cover. The slug
 * never changes.
 */
export const updateTeacherCourseSchema = z
  .strictObject({
    title: titleSchema.optional(),
    description: courseDescriptionSchema.optional(),
    fieldId: z.string().uuid().optional(),
    format: courseFormatSchema.optional(),
    category: courseCategorySchema.optional(),
    academicYear: academicYearSchema.nullable().optional(),
    priceDzd: priceDzdSchema.optional(),
    coverKey: uploadKeySchema.nullable().optional(),
    objectives: courseObjectivesSchema.optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'Send at least one field',
  });
export type UpdateTeacherCourse = z.infer<typeof updateTeacherCourseSchema>;

// Modules.

/** POST /teacher/courses/:id/modules body; the module is added at the end. */
export const createTeacherModuleSchema = z.strictObject({
  title: titleSchema,
  description: optionalDescriptionSchema,
});
export type CreateTeacherModule = z.infer<typeof createTeacherModuleSchema>;

/** PATCH /teacher/modules/:id body. */
export const updateTeacherModuleSchema = z
  .strictObject({ title: titleSchema.optional(), description: optionalDescriptionSchema })
  .refine((body) => body.title !== undefined || body.description !== undefined, {
    message: 'Send at least one field',
  });
export type UpdateTeacherModule = z.infer<typeof updateTeacherModuleSchema>;

// Lessons.

/** Lesson types a teacher may create: never `youtube` (D-28). */
export const teacherLessonTypeSchema = lessonTypeSchema.exclude(['youtube']);
export type TeacherLessonType = z.infer<typeof teacherLessonTypeSchema>;

const lessonBase = { title: titleSchema, description: optionalDescriptionSchema };

/**
 * POST /teacher/modules/:id/lessons body, by `type`; the lesson is added at
 * the end of the module. `fileKey` is an upload key for this course: purpose
 * `lesson_video` (video), `lesson_file_slides` (slides) or `lesson_file`
 * (file). It may be sent later with PATCH; submitting the course for review
 * requires it. `type: "youtube"` is a 400 `VALIDATION`. QCM questions are
 * saved with `PUT /teacher/lessons/:id/qcm` (#29).
 */
export const createTeacherLessonSchema = z.discriminatedUnion('type', [
  z.strictObject({
    ...lessonBase,
    type: z.literal('video'),
    fileKey: uploadKeySchema.optional(),
    durationSec: durationSecSchema.optional(),
  }),
  z.strictObject({ ...lessonBase, type: z.literal('slides'), fileKey: uploadKeySchema.optional() }),
  z.strictObject({ ...lessonBase, type: z.literal('file'), fileKey: uploadKeySchema.optional() }),
  z.strictObject({ ...lessonBase, type: z.literal('article'), articleBody: articleBodySchema }),
  z.strictObject({ ...lessonBase, type: z.literal('link'), externalUrl: externalUrlSchema }),
  z.strictObject({ ...lessonBase, type: z.literal('qcm') }),
]);
export type CreateTeacherLesson = z.infer<typeof createTeacherLessonSchema>;

/**
 * PATCH /teacher/lessons/:id body. The type never changes; content fields
 * must match it (`fileKey` for video/slides/file, `durationSec` for video,
 * `articleBody` for article, `externalUrl` for link), else 400 `VALIDATION`.
 */
export const updateTeacherLessonSchema = z
  .strictObject({
    title: titleSchema.optional(),
    description: optionalDescriptionSchema,
    fileKey: uploadKeySchema.optional(),
    durationSec: durationSecSchema.nullable().optional(),
    articleBody: articleBodySchema.optional(),
    externalUrl: externalUrlSchema.optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'Send at least one field',
  });
export type UpdateTeacherLesson = z.infer<typeof updateTeacherLessonSchema>;

/** Content fields each lesson type accepts on PATCH. */
export const LESSON_CONTENT_FIELDS: Record<
  TeacherLessonType,
  readonly ('fileKey' | 'durationSec' | 'articleBody' | 'externalUrl')[]
> = {
  video: ['fileKey', 'durationSec'],
  slides: ['fileKey'],
  file: ['fileKey'],
  article: ['articleBody'],
  link: ['externalUrl'],
  qcm: [],
};

// Ordering.

/**
 * PUT /teacher/courses/:id/order body: the full ordering. Every module of the
 * course appears once, in display order, with every lesson once (lessons may
 * move between modules). A missing, repeated or foreign id is a 400
 * `VALIDATION`.
 */
export const courseOrderSchema = z
  .strictObject({
    modules: z
      .array(
        z.strictObject({
          id: z.string().uuid(),
          lessonIds: z.array(z.string().uuid()).max(1000),
        }),
      )
      .max(200),
  })
  .superRefine((order, ctx) => {
    const moduleIds = order.modules.map((module) => module.id);
    if (new Set(moduleIds).size !== moduleIds.length) {
      ctx.addIssue({ code: 'custom', path: ['modules'], message: 'A module appears twice' });
    }
    const lessonIds = order.modules.flatMap((module) => module.lessonIds);
    if (new Set(lessonIds).size !== lessonIds.length) {
      ctx.addIssue({ code: 'custom', path: ['modules'], message: 'A lesson appears twice' });
    }
  });
export type CourseOrder = z.infer<typeof courseOrderSchema>;

// Responses.

/** A lesson as its author sees it, content included. */
export const teacherLessonSchema = z.object({
  id: z.string().uuid(),
  moduleId: z.string().uuid(),
  courseId: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  type: lessonTypeSchema,
  position: z.number().int(),
  durationSec: z.number().int().nullable(),
  fileKey: z.string().nullable(),
  articleBody: z.string().nullable(),
  externalUrl: z.string().nullable(),
});
export type TeacherLesson = z.infer<typeof teacherLessonSchema>;

/**
 * GET /teacher/lessons/:id response: the lesson plus, for a `qcm` lesson, the
 * full question set with correct answers and explanations (`QcmForAuthor`;
 * empty `questions` before the first save). `qcm` is null for other types.
 * The question set is saved with `PUT /teacher/lessons/:id/qcm`
 * (`qcmBuilderSchema`).
 */
export const teacherLessonDetailSchema = teacherLessonSchema.extend({
  qcm: qcmForAuthorSchema.nullable(),
});
export type TeacherLessonDetail = z.infer<typeof teacherLessonDetailSchema>;

export const teacherModuleSchema = z.object({
  id: z.string().uuid(),
  courseId: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  position: z.number().int(),
  lessons: z.array(teacherLessonSchema),
});
export type TeacherModule = z.infer<typeof teacherModuleSchema>;

/** The latest admin decision on the course, with its comment (spec §6 Teacher). */
export const courseReviewSummarySchema = z.object({
  decision: courseDecisionSchema,
  comment: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type CourseReviewSummary = z.infer<typeof courseReviewSummarySchema>;

/** A course as its author sees it (every status). */
export const teacherCourseSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  objectives: courseObjectivesSchema.default([]),
  fieldId: z.string().uuid(),
  category: courseCategorySchema,
  academicYear: academicYearSchema.nullable(),
  format: courseFormatSchema,
  status: courseStatusSchema,
  priceDzd: priceDzdSchema,
  /** Key in the public bucket, or null. */
  coverKey: z.string().nullable(),
  lessonCount: z.number().int().min(0),
  latestReview: courseReviewSummarySchema.nullable(),
  publishedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type TeacherCourse = z.infer<typeof teacherCourseSchema>;

/** GET /teacher/courses: a bare array of own courses, last updated first. */
export const teacherCourseListSchema = z.array(teacherCourseSchema);
export type TeacherCourseList = z.infer<typeof teacherCourseListSchema>;

/**
 * GET/POST/PATCH /teacher/courses/:id and PUT …/order response: the course
 * with its modules and lessons in display order.
 */
export const teacherCourseDetailSchema = teacherCourseSchema.extend({
  modules: z.array(teacherModuleSchema),
});
export type TeacherCourseDetail = z.infer<typeof teacherCourseDetailSchema>;

// Submitting for review.

/**
 * Why a course cannot be submitted yet (`details.reason` of the 409
 * `INVALID_STATE` from POST /teacher/courses/:id/submit):
 * - `no_lessons`: the course has no lesson;
 * - `qcm_without_questions`: a QCM lesson has no question;
 * - `missing_file`: a video, slides or file lesson has no uploaded file;
 * - `missing_url`: a link lesson has no URL.
 */
export const courseSubmitIssueReasonSchema = z.enum([
  'no_lessons',
  'qcm_without_questions',
  'missing_file',
  'missing_url',
]);
export type CourseSubmitIssueReason = z.infer<typeof courseSubmitIssueReasonSchema>;

/**
 * `details` of a 409 `INVALID_STATE` refusing a submit because of the
 * course content. `lessonId` and `lessonTitle` name the first lesson at
 * fault in display order (absent for `no_lessons`). A wrong status (only
 * `draft` and `refused` can be submitted) is a 409 without `details`.
 */
export const courseSubmitIssueSchema = z.object({
  reason: courseSubmitIssueReasonSchema,
  lessonId: z.string().uuid().optional(),
  lessonTitle: z.string().optional(),
});
export type CourseSubmitIssue = z.infer<typeof courseSubmitIssueSchema>;

/**
 * POST /teacher/courses/:id/submit (no body) response: the course, now
 * `pending_review`, with its modules and lessons (`teacherCourseDetailSchema`).
 * Validated teachers only (403 `ACCOUNT_PENDING` / `ACCOUNT_REFUSED`), author
 * only (403 `FORBIDDEN`). It stays locked for edits until an admin decides.
 */
export const submitTeacherCourseResponseSchema = teacherCourseDetailSchema;
export type SubmitTeacherCourseResponse = TeacherCourseDetail;

// Typed fixtures so the web app can build screens before the API is live.

const fixtureCourseId = '4e5f6a7b-8c9d-4eaf-9b0c-1d2e3f4a5b6c';
const fixtureModuleId = '5f6a7b8c-9d0e-4fa1-8c2d-3e4f5a6b7c8d';

const fixtureVideoLesson: TeacherLesson = {
  id: '6a7b8c9d-0e1f-4a2b-9c3d-4e5f6a7b8c9d',
  moduleId: fixtureModuleId,
  courseId: fixtureCourseId,
  title: "Lecture de l'ECG",
  description: 'Les douze dérivations.',
  type: 'video',
  position: 0,
  durationSec: 840,
  fileKey: `courses/${fixtureCourseId}/7b8c9d0e-1f2a-4b3c-8d4e-5f6a7b8c9d0e.mp4`,
  articleBody: null,
  externalUrl: null,
};

const fixtureLinkLesson: TeacherLesson = {
  id: '8c9d0e1f-2a3b-4c4d-9e5f-6a7b8c9d0e1f',
  moduleId: fixtureModuleId,
  courseId: fixtureCourseId,
  title: 'Recommandations ESC',
  description: null,
  type: 'link',
  position: 1,
  durationSec: null,
  fileKey: null,
  articleBody: null,
  externalUrl: 'https://www.escardio.org/Guidelines',
};

/** A QCM lesson of the same course (not in `courseDetail`, which shows two lessons). */
const fixtureQcmLesson: TeacherLesson = {
  id: '9d0e1f2a-3b4c-4d5e-8f6a-7b8c9d0e1f2a',
  moduleId: fixtureModuleId,
  courseId: fixtureCourseId,
  title: 'QCM : bruits du cœur',
  description: null,
  type: 'qcm',
  position: 2,
  durationSec: null,
  fileKey: null,
  articleBody: null,
  externalUrl: null,
};

const fixtureCourse: TeacherCourse = {
  id: fixtureCourseId,
  slug: 'semiologie-cardiaque',
  title: 'Sémiologie cardiaque',
  description: "L'examen clinique du cœur.",
  objectives: [],
  fieldId: '6f1c2a8e-3b4d-4c5e-8f60-718293a4b5c6',
  category: 'practical',
  academicYear: 3,
  format: 'mixed',
  status: 'refused',
  priceDzd: 2500,
  coverKey: null,
  lessonCount: 2,
  latestReview: {
    decision: 'refused',
    comment: 'Ajoutez une vidéo sur l’auscultation.',
    createdAt: '2026-11-14T16:00:00.000Z',
  },
  publishedAt: null,
  createdAt: '2026-11-12T09:00:00.000Z',
  updatedAt: '2026-11-14T16:00:00.000Z',
};

export const teachingFixtures = {
  createCourse: {
    title: 'Sémiologie cardiaque',
    description: "L'examen clinique du cœur.",
    objectives: [],
    fieldId: '6f1c2a8e-3b4d-4c5e-8f60-718293a4b5c6',
    format: 'mixed',
    category: 'practical',
    academicYear: 3,
    priceDzd: 2500,
  } satisfies CreateTeacherCourseInput,
  courseList: [fixtureCourse] satisfies TeacherCourseList,
  courseDetail: {
    ...fixtureCourse,
    modules: [
      {
        id: fixtureModuleId,
        courseId: fixtureCourseId,
        title: 'Chapitre 1 : ECG',
        description: null,
        position: 0,
        lessons: [fixtureVideoLesson, fixtureLinkLesson],
      },
    ],
  } satisfies TeacherCourseDetail,
  createLinkLesson: {
    type: 'link',
    title: 'Recommandations ESC',
    externalUrl: 'https://www.escardio.org/Guidelines',
  } satisfies CreateTeacherLesson,
  order: {
    modules: [{ id: fixtureModuleId, lessonIds: [fixtureLinkLesson.id, fixtureVideoLesson.id] }],
  } satisfies CourseOrder,
  lesson: fixtureVideoLesson,
  lessonDetail: { ...fixtureVideoLesson, qcm: null } satisfies TeacherLessonDetail,
  submittedCourse: {
    ...fixtureCourse,
    status: 'pending_review',
    updatedAt: '2026-11-15T08:30:00.000Z',
    modules: [
      {
        id: fixtureModuleId,
        courseId: fixtureCourseId,
        title: 'Chapitre 1 : ECG',
        description: null,
        position: 0,
        lessons: [fixtureVideoLesson, fixtureLinkLesson],
      },
    ],
  } satisfies SubmitTeacherCourseResponse,
  submitIssue: {
    reason: 'qcm_without_questions',
    lessonId: fixtureQcmLesson.id,
    lessonTitle: fixtureQcmLesson.title,
  } satisfies CourseSubmitIssue,
  qcmLessonDetail: {
    ...fixtureQcmLesson,
    qcm: qcmFixtures.forAuthor,
  } satisfies TeacherLessonDetail,
};
