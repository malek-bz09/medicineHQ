import type { QcmAttemptInput, QcmQuestionResult, QcmScore } from '@mhq/contracts';

/**
 * Pure QCM grading (spec §7 QCMs). A question is correct only when the
 * selected options exactly match the correct ones (all-or-nothing); an
 * unanswered question (missing or empty) scores 0. No database access here.
 */

export type GradableQuestion = {
  id: string;
  explanation: string | null;
  /** In display order. */
  options: { id: string; isCorrect: boolean }[];
};

type Answers = QcmAttemptInput['answers'];

/**
 * Returns why the answers do not fit the QCM (an unknown question, or an
 * option that is not one of that question's options), or null when they fit.
 */
export function findInvalidAnswer(questions: GradableQuestion[], answers: Answers): string | null {
  const byId = new Map(questions.map((question) => [question.id, question]));
  for (const [questionId, optionIds] of Object.entries(answers)) {
    const question = byId.get(questionId);
    if (!question) return 'Unknown question';
    const optionIdsOfQuestion = new Set(question.options.map((option) => option.id));
    if (optionIds.some((optionId) => !optionIdsOfQuestion.has(optionId))) {
      return 'Unknown option for this question';
    }
  }
  return null;
}

/** Grades valid answers (see `findInvalidAnswer`); option IDs come back in option order. */
export function gradeAttempt(
  questions: GradableQuestion[],
  answers: Answers,
): QcmScore & { questions: QcmQuestionResult[] } {
  const results = questions.map((question) => {
    const chosen = new Set(answers[question.id] ?? []);
    const selected = question.options.filter((option) => chosen.has(option.id));
    const correct = question.options.filter((option) => option.isCorrect);
    const isCorrect =
      selected.length > 0 &&
      selected.length === correct.length &&
      selected.every((option) => option.isCorrect);
    return {
      id: question.id,
      selected: selected.map((option) => option.id),
      correct: correct.map((option) => option.id),
      isCorrect,
      explanation: question.explanation,
    };
  });
  return {
    score: results.filter((result) => result.isCorrect).length,
    total: questions.length,
    questions: results,
  };
}
