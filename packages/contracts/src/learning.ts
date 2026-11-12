import { z } from 'zod';
import { catalogFixtures, courseCardSchema } from './catalog';
import { qcmFixtures, qcmQuestionForStudentSchema, qcmScoreSchema } from './qcm';

/**
 * Learning contracts (spec §6 Learning, §7 year rule and Progress).
 * Enrollment, "My learning", "Continue learning", lesson content and lesson
 * progress. Course progress is computed from lesson progress on every read,
 * never stored.
 */

/** POST /courses/:id/enroll response (200, idempotent). */
export const enrollmentResultSchema = z.object({
  courseId: z.string().uuid(),
  /** When the user first enrolled; unchanged by a repeated enroll. */
  enrolledAt: z.iso.datetime(),
});
export type EnrollmentResult = z.infer<typeof enrollmentResultSchema>;

/** Completed lessons ÷ total lessons; `percent` is 0 for a course without lessons. */
export const courseProgressSchema = z.object({
  completedLessons: z.number().int().min(0),
  totalLessons: z.number().int().min(0),
  percent: z.number().int().min(0).max(100),
});
export type CourseProgress = z.infer<typeof courseProgressSchema>;

export const enrollmentSchema = z.object({
  course: courseCardSchema,
  progress: courseProgressSchema,
  enrolledAt: z.iso.datetime(),
  lastAccessedAt: z.iso.datetime(),
});
export type Enrollment = z.infer<typeof enrollmentSchema>;

/** GET /me/enrollments: a bare array, most recently accessed first. */
export const enrollmentListSchema = z.array(enrollmentSchema);
export type EnrollmentList = z.infer<typeof enrollmentListSchema>;

/** GET /me/continue: the lesson to resume, or null when there is none. */
export const continueLearningSchema = z
  .object({
    courseSlug: z.string(),
    courseTitle: z.string(),
    lessonId: z.string().uuid(),
    lessonTitle: z.string(),
  })
  .nullable();
export type ContinueLearning = z.infer<typeof continueLearningSchema>;

/** Fields every lesson shares in GET /lessons/:id, with the viewer's saved progress. */
const lessonContentBase = z.object({
  id: z.string().uuid(),
  courseId: z.string().uuid(),
  title: z.string(),
  /** Saved player position in seconds (0 when nothing was saved). */
  positionSec: z.number().int().min(0),
  completed: z.boolean(),
});

/**
 * GET /lessons/:id (spec §6 Learning, §7 Video IDs and files): what the player
 * needs for one lesson, by `type`. Only this endpoint returns video IDs and
 * file URLs. `fileUrl` is a signed GET URL valid 5 minutes: a bearer secret
 * that must never be logged; refetch the lesson when it expires. Content
 * fields are null when the lesson has no content stored. A QCM lesson carries
 * its questions and options in order, never `isCorrect` or explanations
 * (spec §7 QCMs), plus the viewer's best previous score (null before any
 * attempt). An uploaded `video` lesson returns its mp4 as `fileUrl` (same
 * 5-minute signed URL as slides and files); a `link` lesson returns its
 * `externalUrl` (http or https; open in a new tab with
 * `rel="noopener noreferrer"`). Both carry the lesson's optional `description`.
 */
export const lessonContentSchema = z.discriminatedUnion('type', [
  lessonContentBase.extend({
    type: z.literal('youtube'),
    youtubeVideoId: z.string().nullable(),
    /** Known for imported videos; null when YouTube reported none. */
    durationSec: z.number().int().min(0).nullable(),
  }),
  lessonContentBase.extend({ type: z.literal('article'), articleBody: z.string().nullable() }),
  lessonContentBase.extend({ type: z.literal('slides'), fileUrl: z.url().nullable() }),
  lessonContentBase.extend({ type: z.literal('file'), fileUrl: z.url().nullable() }),
  lessonContentBase.extend({
    type: z.literal('video'),
    description: z.string().nullable(),
    /** Signed GET URL (5 min) of the uploaded mp4; null when no file is stored. */
    fileUrl: z.url().nullable(),
    /** Set by the teacher; null when unknown (then only `completed: true` completes it). */
    durationSec: z.number().int().min(0).nullable(),
  }),
  lessonContentBase.extend({
    type: z.literal('link'),
    description: z.string().nullable(),
    externalUrl: z.url().nullable(),
  }),
  lessonContentBase.extend({
    type: z.literal('qcm'),
    questions: z.array(qcmQuestionForStudentSchema),
    /** Highest-scoring previous attempt of the viewer, or null. */
    bestScore: qcmScoreSchema.nullable(),
  }),
]);
export type LessonContent = z.infer<typeof lessonContentSchema>;

/**
 * PUT /lessons/:id/progress body (spec §7 Progress): the video player sends
 * `{ positionSec }` every 15 s and on pause, and `{ completed: true }` at the
 * end; other lessons send `{ completed: true }`. Completion cannot be undone.
 */
export const lessonProgressInputSchema = z
  .strictObject({
    positionSec: z.number().int().min(0).max(86_400).optional(),
    completed: z.literal(true).optional(),
  })
  .refine((input) => input.positionSec !== undefined || input.completed !== undefined, {
    message: 'Send positionSec or completed',
  });
export type LessonProgressInput = z.infer<typeof lessonProgressInputSchema>;

/** PUT /lessons/:id/progress response: the saved progress of that lesson. */
export const lessonProgressSchema = z.object({
  lessonId: z.string().uuid(),
  positionSec: z.number().int().min(0),
  completed: z.boolean(),
  /** When the lesson was first completed, or null. */
  completedAt: z.iso.datetime().nullable(),
});
export type LessonProgress = z.infer<typeof lessonProgressSchema>;

// Typed fixtures so the web app can build screens before the API is live.

const fixtureCourse = catalogFixtures.courseDetail;

export const learningFixtures = {
  enrollmentResult: {
    courseId: fixtureCourse.id,
    enrolledAt: '2026-11-15T10:02:00.000Z',
  } satisfies EnrollmentResult,
  enrollments: [
    {
      course: catalogFixtures.courseList.items[0]!,
      progress: { completedLessons: 0, totalLessons: 1, percent: 0 },
      enrolledAt: '2026-11-15T10:02:00.000Z',
      lastAccessedAt: '2026-11-15T10:02:00.000Z',
    },
    {
      course: catalogFixtures.courseList.items[1]!,
      progress: { completedLessons: 1, totalLessons: 2, percent: 50 },
      enrolledAt: '2026-11-14T08:00:00.000Z',
      lastAccessedAt: '2026-11-14T09:30:00.000Z',
    },
  ] satisfies EnrollmentList,
  continueLearning: {
    courseSlug: fixtureCourse.slug,
    courseTitle: fixtureCourse.title,
    lessonId: fixtureCourse.modules[0]!.lessons[0]!.id,
    lessonTitle: fixtureCourse.modules[0]!.lessons[0]!.title,
  } satisfies ContinueLearning,
  lessonContent: {
    id: fixtureCourse.modules[0]!.lessons[0]!.id,
    courseId: fixtureCourse.id,
    title: fixtureCourse.modules[0]!.lessons[0]!.title,
    type: 'youtube',
    youtubeVideoId: 'dQw4w9WgXcQ',
    durationSec: 1260,
    positionSec: 315,
    completed: false,
  } satisfies LessonContent,
  articleLesson: {
    id: '7d3c1f5e-2a4b-4c6d-8e9f-0a1b2c3d4e5f',
    courseId: fixtureCourse.id,
    title: 'Résumé du chapitre',
    type: 'article',
    articleBody: 'Le cœur est un muscle creux…',
    positionSec: 0,
    completed: true,
  } satisfies LessonContent,
  qcmLesson: {
    id: '5a4b3c2d-1e0f-4a9b-8c7d-6e5f4a3b2c1d',
    courseId: fixtureCourse.id,
    title: 'QCM — Bruits du cœur',
    type: 'qcm',
    questions: qcmFixtures.questions,
    bestScore: { score: 1, total: 2 },
    positionSec: 0,
    completed: true,
  } satisfies LessonContent,
  videoLesson: {
    id: '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e0f',
    courseId: fixtureCourse.id,
    title: 'Auscultation cardiaque',
    type: 'video',
    description: 'Démonstration sur patient.',
    fileUrl: 'https://example.r2.cloudflarestorage.com/lessons/video.mp4?X-Amz-Expires=300',
    durationSec: 600,
    positionSec: 120,
    completed: false,
  } satisfies LessonContent,
  linkLesson: {
    id: '9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b',
    courseId: fixtureCourse.id,
    title: 'Recommandations ESC',
    type: 'link',
    description: null,
    externalUrl: 'https://www.escardio.org/Guidelines',
    positionSec: 0,
    completed: false,
  } satisfies LessonContent,
  lessonProgress: {
    lessonId: fixtureCourse.modules[0]!.lessons[0]!.id,
    positionSec: 1140,
    completed: true,
    completedAt: '2026-11-15T10:30:00.000Z',
  } satisfies LessonProgress,
};
