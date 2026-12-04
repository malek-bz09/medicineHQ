import type { QcmBuilder, QcmSaveResult } from '@mhq/contracts';
import { eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { lessons, qcmOptions, qcmQuestions } from '../../db/schema';
import { errors } from '../../errors';
import type { SessionUser } from '../../types';
import { beginEdit, loadOwnedLesson } from '../teaching/service';

/**
 * QCM builder save (spec §7 QCMs, §9 QCM builder). The body was validated
 * with the shared `qcmBuilderSchema` (1–100 questions, 2–6 options, correct
 * option counts). Authorship and the course lifecycle are the course
 * builder's (`loadOwnedLesson`, `beginEdit`): unknown lesson → 404, another
 * author's → 403 `FORBIDDEN`, course `pending_review` → 409 `INVALID_STATE`,
 * `refused` → back to `draft`, `published` → live immediately.
 *
 * Past attempts survive a replace: `qcm_attempts` references the lesson, not
 * the questions, and its stored `answers` JSON is never touched (an old
 * attempt keeps its score and total; its question IDs simply no longer exist).
 */

/**
 * PUT /teacher/lessons/:id/qcm: replaces the lesson's question set in one
 * transaction (delete old questions, whose options cascade; insert new ones
 * in the given order). A non-QCM lesson → 409 `INVALID_STATE`.
 */
export async function saveLessonQcm(
  user: SessionUser,
  lessonId: string,
  input: QcmBuilder,
): Promise<QcmSaveResult> {
  const lesson = await loadOwnedLesson(db, user, lessonId);
  if (lesson.type !== 'qcm') throw errors.invalidState('This lesson is not a QCM');

  return db.transaction(async (tx) => {
    await beginEdit(tx, user, lesson.courseId);
    // The lesson may have been deleted since it was loaded; the course lock prevents it now.
    const stillThere = await tx.$count(lessons, eq(lessons.id, lessonId));
    if (stillThere === 0) throw errors.notFound('Lesson not found');

    await tx.delete(qcmQuestions).where(eq(qcmQuestions.lessonId, lessonId));

    const inserted = await tx
      .insert(qcmQuestions)
      .values(
        input.questions.map((question, position) => ({
          lessonId,
          position,
          text: question.text,
          kind: question.kind,
          explanation: question.explanation || null,
        })),
      )
      .returning({ id: qcmQuestions.id, position: qcmQuestions.position });
    const idByPosition = new Map(inserted.map((row) => [row.position, row.id]));

    const optionRows = input.questions.flatMap((question, questionPosition) => {
      const questionId = idByPosition.get(questionPosition);
      if (!questionId) throw new Error('QCM question insert returned no row');
      return question.options.map((option, position) => ({
        questionId,
        position,
        text: option.text,
        isCorrect: option.isCorrect,
      }));
    });
    await tx.insert(qcmOptions).values(optionRows);

    return { questions: inserted.length };
  });
}
