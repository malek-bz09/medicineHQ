import type { QcmAttemptInput, QcmAttemptList, QcmAttemptResult } from '@mhq/contracts';
import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/client';
import { lessonProgress, qcmAttempts } from '../../db/schema';
import { AppError, errors } from '../../errors';
import type { SessionUser } from '../../types';
import { assertLessonAccess } from '../learning/lessons';
import { touchEnrollment } from '../learning/service';
import { findInvalidAnswer, gradeAttempt } from './grading';
import { loadQcmQuestions } from './questions';

/**
 * QCM attempts (spec §6 Learning, §7 QCMs): server-side grading, unlimited
 * stored attempts. Access is the lesson access check (status, year rule, paid
 * rule, enrollment; admins and the author exempt from enrollment).
 */

/**
 * POST /lessons/:id/qcm/attempts: grades and stores the attempt. The first
 * attempt completes the lesson (the first `completed_at` is kept); every
 * attempt updates the enrollment's last lesson in the same transaction (C-27).
 */
export async function submitAttempt(
  viewer: SessionUser,
  lessonId: string,
  input: QcmAttemptInput,
): Promise<QcmAttemptResult> {
  return db.transaction(async (tx) => {
    const lesson = await assertLessonAccess(tx, viewer, lessonId);
    if (lesson.type !== 'qcm') throw errors.invalidState('This lesson is not a QCM');

    const questions = await loadQcmQuestions(tx, lesson.id);
    if (questions.length === 0) throw errors.invalidState('This QCM has no questions yet');

    const invalid = findInvalidAnswer(questions, input.answers);
    if (invalid) throw new AppError('VALIDATION', 400, invalid);

    const graded = gradeAttempt(questions, input.answers);
    // Store only answered questions, in question and option order.
    const answers = Object.fromEntries(
      graded.questions
        .filter((question) => question.selected.length > 0)
        .map((question) => [question.id, question.selected]),
    );

    const [attempt] = await tx
      .insert(qcmAttempts)
      .values({
        userId: viewer.id,
        lessonId: lesson.id,
        answers,
        score: graded.score,
        total: graded.total,
      })
      .returning({ id: qcmAttempts.id, submittedAt: qcmAttempts.submittedAt });
    if (!attempt) throw new Error('QCM attempt insert returned no row');

    await tx
      .insert(lessonProgress)
      .values({ userId: viewer.id, lessonId: lesson.id, completedAt: attempt.submittedAt })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonId],
        set: {
          completedAt: sql`coalesce(${lessonProgress.completedAt}, excluded.completed_at)`,
          updatedAt: attempt.submittedAt,
        },
      });

    await touchEnrollment(tx, viewer.id, lesson.course.id, lesson.id);

    return {
      id: attempt.id,
      score: graded.score,
      total: graded.total,
      submittedAt: attempt.submittedAt.toISOString(),
      questions: graded.questions,
    };
  });
}

/** GET /lessons/:id/qcm/attempts: the viewer's own attempts, newest first. */
export async function listAttempts(viewer: SessionUser, lessonId: string): Promise<QcmAttemptList> {
  const lesson = await assertLessonAccess(db, viewer, lessonId);
  if (lesson.type !== 'qcm') throw errors.invalidState('This lesson is not a QCM');

  const rows = await db
    .select({
      id: qcmAttempts.id,
      score: qcmAttempts.score,
      total: qcmAttempts.total,
      submittedAt: qcmAttempts.submittedAt,
    })
    .from(qcmAttempts)
    .where(and(eq(qcmAttempts.userId, viewer.id), eq(qcmAttempts.lessonId, lesson.id)))
    .orderBy(desc(qcmAttempts.submittedAt), desc(qcmAttempts.id));
  return rows.map((row) => ({ ...row, submittedAt: row.submittedAt.toISOString() }));
}
