import type {
  CourseCategory,
  LessonContent,
  LessonProgress,
  LessonProgressInput,
  LessonType,
} from '@mhq/contracts';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { courses, enrollments, lessonProgress, lessons, modules } from '../../db/schema';
import { assertCourseAccess } from '../../domain/course-access';
import { AppError, errors } from '../../errors';
import { isAdminRole } from '../../middleware/access';
import { signedDownloadUrl } from '../../services/storage';
import type { SessionUser } from '../../types';
import { getBestScore, loadQcmQuestions, toStudentQuestions } from '../qcm/questions';
import { loadCourseAccessContext } from './access-context';
import { touchEnrollment } from './service';

/**
 * Lesson content and progress (spec §6 Learning, §7 Progress, Video IDs and
 * files). Video IDs and signed file URLs leave the API only through
 * `getLessonContent`. Signed URLs are bearer secrets: never log them (C-25).
 */

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = typeof db | Transaction;

/** Share of a video's duration after which a position counts as complete (spec §7 Progress). */
export const VIDEO_COMPLETION_RATIO = 0.9;

export type AccessibleLesson = {
  id: string;
  title: string;
  type: LessonType;
  youtubeVideoId: string | null;
  durationSec: number | null;
  fileKey: string | null;
  articleBody: string | null;
  externalUrl: string | null;
  description: string | null;
  course: {
    id: string;
    category: CourseCategory;
    academicYear: number | null;
    priceDzd: number;
    authorId: string;
  };
};

/**
 * The single access check for lesson content and progress: the lesson must
 * belong to a published course (else 404 `NOT_FOUND`), the viewer must pass
 * `assertCourseAccess` (status, year rule, paid rule; D-25, D-27) and, unless
 * an admin or the course author, be enrolled in the course (else 403
 * `NOT_ENROLLED`). Also used by QCM attempts (`modules/qcm/service.ts`).
 */
export async function assertLessonAccess(
  executor: Executor,
  viewer: SessionUser,
  lessonId: string,
): Promise<AccessibleLesson> {
  const [row] = await executor
    .select({
      id: lessons.id,
      title: lessons.title,
      type: lessons.type,
      youtubeVideoId: lessons.youtubeVideoId,
      durationSec: lessons.durationSec,
      fileKey: lessons.fileKey,
      articleBody: lessons.articleBody,
      externalUrl: lessons.externalUrl,
      description: lessons.description,
      course: {
        id: courses.id,
        category: courses.category,
        academicYear: courses.academicYear,
        priceDzd: courses.priceDzd,
        authorId: courses.authorId,
      },
    })
    .from(lessons)
    .innerJoin(modules, eq(modules.id, lessons.moduleId))
    .innerJoin(courses, eq(courses.id, modules.courseId))
    .where(and(eq(lessons.id, lessonId), eq(courses.status, 'published')))
    .limit(1);
  if (!row) throw errors.notFound('Lesson not found');

  const ctx = await loadCourseAccessContext(executor, viewer.id, row.course);
  assertCourseAccess(viewer, row.course, ctx);

  // Admins and the course author open lessons without enrolling (spec §7 Video IDs and files).
  if (!isAdminRole(viewer.role) && !ctx.isAuthor) {
    const enrolled = await executor.$count(
      enrollments,
      and(eq(enrollments.userId, viewer.id), eq(enrollments.courseId, row.course.id)),
    );
    if (enrolled === 0) throw new AppError('NOT_ENROLLED', 403, 'Enroll in the course first');
  }
  return row;
}

const fileUrl = (key: string | null) => (key ? signedDownloadUrl(key) : Promise.resolve(null));

/** GET /lessons/:id: what the player needs for this lesson, with the viewer's saved progress. */
export async function getLessonContent(
  viewer: SessionUser,
  lessonId: string,
): Promise<LessonContent> {
  const lesson = await assertLessonAccess(db, viewer, lessonId);

  const [progress] = await db
    .select({ positionSec: lessonProgress.positionSec, completedAt: lessonProgress.completedAt })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, viewer.id), eq(lessonProgress.lessonId, lesson.id)))
    .limit(1);

  const base = {
    id: lesson.id,
    courseId: lesson.course.id,
    title: lesson.title,
    positionSec: progress?.positionSec ?? 0,
    completed: Boolean(progress?.completedAt),
  };

  switch (lesson.type) {
    case 'youtube':
      return {
        ...base,
        type: 'youtube',
        youtubeVideoId: lesson.youtubeVideoId,
        durationSec: lesson.durationSec,
      };
    case 'article':
      return { ...base, type: 'article', articleBody: lesson.articleBody };
    case 'slides':
      return { ...base, type: 'slides', fileUrl: await fileUrl(lesson.fileKey) };
    case 'file':
      return { ...base, type: 'file', fileUrl: await fileUrl(lesson.fileKey) };
    case 'qcm':
      // Never isCorrect or explanations before an attempt (spec §7 QCMs).
      return {
        ...base,
        type: 'qcm',
        questions: toStudentQuestions(await loadQcmQuestions(db, lesson.id)),
        bestScore: await getBestScore(db, viewer.id, lesson.id),
      };
    case 'video':
      // Uploaded mp4 in R2, played by an HTML5 <video> from a 5-minute signed URL (D-29).
      return {
        ...base,
        type: 'video',
        description: lesson.description,
        fileUrl: await fileUrl(lesson.fileKey),
        durationSec: lesson.durationSec,
      };
    case 'link':
      return {
        ...base,
        type: 'link',
        description: lesson.description,
        externalUrl: lesson.externalUrl,
      };
  }
}

/** True when a video position reaches the completion threshold (needs a known duration). */
export function reachesVideoCompletion(positionSec: number, durationSec: number | null): boolean {
  return (
    durationSec !== null && durationSec > 0 && positionSec >= VIDEO_COMPLETION_RATIO * durationSec
  );
}

/**
 * PUT /lessons/:id/progress: saves the position and/or marks the lesson
 * complete (never un-completes; the first completion time is kept). A YouTube
 * or uploaded video position at ≥ 90 % of the known duration completes the
 * lesson; other lessons (link included) complete with `{ completed: true }`. QCM lessons
 * complete through attempts only (409 `INVALID_STATE`). Updates the
 * enrollment's last lesson in the same transaction (C-27).
 */
export async function saveLessonProgress(
  viewer: SessionUser,
  lessonId: string,
  input: LessonProgressInput,
): Promise<LessonProgress> {
  return db.transaction(async (tx) => {
    const lesson = await assertLessonAccess(tx, viewer, lessonId);
    if (lesson.type === 'qcm') {
      throw errors.invalidState('QCM lessons are completed by submitting an attempt');
    }

    const complete =
      input.completed === true ||
      ((lesson.type === 'youtube' || lesson.type === 'video') &&
        input.positionSec !== undefined &&
        reachesVideoCompletion(input.positionSec, lesson.durationSec));
    const now = new Date();

    const [saved] = await tx
      .insert(lessonProgress)
      .values({
        userId: viewer.id,
        lessonId: lesson.id,
        positionSec: input.positionSec ?? 0,
        completedAt: complete ? now : null,
      })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonId],
        set: {
          ...(input.positionSec !== undefined ? { positionSec: input.positionSec } : {}),
          ...(complete
            ? {
                completedAt: sql`coalesce(${lessonProgress.completedAt}, ${now.toISOString()}::timestamptz)`,
              }
            : {}),
          updatedAt: now,
        },
      })
      .returning({
        lessonId: lessonProgress.lessonId,
        positionSec: lessonProgress.positionSec,
        completedAt: lessonProgress.completedAt,
      });
    if (!saved) throw errors.notFound('Lesson not found');

    await touchEnrollment(tx, viewer.id, lesson.course.id, lesson.id);

    return {
      lessonId: saved.lessonId,
      positionSec: saved.positionSec,
      completed: saved.completedAt !== null,
      completedAt: saved.completedAt?.toISOString() ?? null,
    };
  });
}
