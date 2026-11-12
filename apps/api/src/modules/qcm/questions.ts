import type { QcmForAuthor, QcmKind, QcmQuestionForStudent, QcmScore } from '@mhq/contracts';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { db } from '../../db/client';
import { qcmAttempts, qcmOptions, qcmQuestions } from '../../db/schema';

/**
 * QCM reads shared by the lesson player (`GET /lessons/:id`) and attempts.
 * Rows here include the answers (`isCorrect`, `explanation`): only
 * `toStudentQuestions` output may reach a student before submission.
 */

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = typeof db | Transaction;

export type QcmQuestionRow = {
  id: string;
  text: string;
  kind: QcmKind;
  explanation: string | null;
  options: { id: string; text: string; isCorrect: boolean }[];
};

/** The lesson's questions with their options, both in position order. */
export async function loadQcmQuestions(
  executor: Executor,
  lessonId: string,
): Promise<QcmQuestionRow[]> {
  const questions = await executor
    .select({
      id: qcmQuestions.id,
      text: qcmQuestions.text,
      kind: qcmQuestions.kind,
      explanation: qcmQuestions.explanation,
    })
    .from(qcmQuestions)
    .where(eq(qcmQuestions.lessonId, lessonId))
    .orderBy(asc(qcmQuestions.position), asc(qcmQuestions.id));
  if (questions.length === 0) return [];

  const options = await executor
    .select({
      id: qcmOptions.id,
      questionId: qcmOptions.questionId,
      text: qcmOptions.text,
      isCorrect: qcmOptions.isCorrect,
    })
    .from(qcmOptions)
    .where(
      inArray(
        qcmOptions.questionId,
        questions.map((question) => question.id),
      ),
    )
    .orderBy(asc(qcmOptions.position), asc(qcmOptions.id));

  return questions.map((question) => ({
    ...question,
    options: options
      .filter((option) => option.questionId === question.id)
      .map(({ id, text, isCorrect }) => ({ id, text, isCorrect })),
  }));
}

/**
 * The full set with answers and explanations (`QcmForAuthor`): only for the
 * course author (`GET /teacher/lessons/:id`) and reviewers (`GET /admin/courses/:id`).
 */
export function toQcmForAuthor(rows: QcmQuestionRow[]): QcmForAuthor {
  return {
    questions: rows.map((question) => ({
      id: question.id,
      text: question.text,
      kind: question.kind,
      explanation: question.explanation,
      options: question.options.map((option) => ({
        id: option.id,
        text: option.text,
        isCorrect: option.isCorrect,
      })),
    })),
  };
}

/** Student-safe copy: drops `isCorrect` and `explanation` (spec §7 QCMs). */
export function toStudentQuestions(rows: QcmQuestionRow[]): QcmQuestionForStudent[] {
  return rows.map((question) => ({
    id: question.id,
    text: question.text,
    kind: question.kind,
    options: question.options.map((option) => ({ id: option.id, text: option.text })),
  }));
}

/**
 * The viewer's best previous attempt on the lesson, by score ratio (totals can
 * differ after the QCM is edited), the most recent first on a tie; null when
 * there is none.
 */
export async function getBestScore(
  executor: Executor,
  userId: string,
  lessonId: string,
): Promise<QcmScore | null> {
  const [best] = await executor
    .select({ score: qcmAttempts.score, total: qcmAttempts.total })
    .from(qcmAttempts)
    .where(and(eq(qcmAttempts.userId, userId), eq(qcmAttempts.lessonId, lessonId)))
    .orderBy(
      sql`${qcmAttempts.score}::float / nullif(${qcmAttempts.total}, 0) desc nulls last`,
      desc(qcmAttempts.score),
      desc(qcmAttempts.submittedAt),
    )
    .limit(1);
  return best ?? null;
}
