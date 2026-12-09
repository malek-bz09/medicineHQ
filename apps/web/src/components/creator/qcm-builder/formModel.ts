import type {
  QcmAttemptInput,
  QcmAttemptResult,
  QcmBuilder,
  QcmBuilderInput,
  QcmForAuthor,
  QcmKind,
  QcmQuestionForStudent,
} from '@mhq/contracts';

/**
 * Form model of the QCM builder (spec §9 QCM builder). The form edits the
 * `qcmBuilderSchema` input shape directly; explanations are kept as strings
 * in the form ('' = none, the API stores it as null, D-37).
 */

/** The form edits the schema's input shape, so `zodResolver(qcmBuilderSchema)` types line up. */
export type BuilderFormValues = QcmBuilderInput;
export type BuilderQuestionValues = BuilderFormValues['questions'][number];
export type BuilderOptionValues = BuilderQuestionValues['options'][number];

export function emptyOption(): BuilderOptionValues {
  return { text: '', isCorrect: false };
}

/** A new question: single answer, two empty options, none marked correct yet. */
export function emptyQuestion(): BuilderQuestionValues {
  return { text: '', kind: 'single', explanation: '', options: [emptyOption(), emptyOption()] };
}

/** Deep copy of a question, for "Duplicate". */
export function copyQuestion(question: BuilderQuestionValues): BuilderQuestionValues {
  return {
    text: question.text,
    kind: question.kind,
    explanation: question.explanation ?? '',
    options: question.options.map((option) => ({ text: option.text, isCorrect: option.isCorrect })),
  };
}

/** GET /teacher/lessons/:id `qcm` → form values (server ids are dropped: every save replaces them). */
export function toFormValues(qcm: QcmForAuthor | null): BuilderFormValues {
  return {
    questions: (qcm?.questions ?? []).map((question) => ({
      text: question.text,
      kind: question.kind,
      explanation: question.explanation ?? '',
      options: question.options.map((option) => ({
        text: option.text,
        isCorrect: option.isCorrect,
      })),
    })),
  };
}

/** The parsed (trimmed) save body back to form values, so the saved state becomes the clean baseline. */
export function savedToFormValues(saved: QcmBuilder): BuilderFormValues {
  return {
    questions: saved.questions.map((question) => ({
      text: question.text,
      kind: question.kind,
      explanation: question.explanation ?? '',
      options: question.options.map((option) => ({
        text: option.text,
        isCorrect: option.isCorrect,
      })),
    })),
  };
}

/**
 * When a question switches to `single`, keep only the first correct option
 * (a single-answer question has exactly one).
 */
export function optionsForKind(
  options: BuilderOptionValues[],
  kind: QcmKind
): BuilderOptionValues[] {
  if (kind === 'multiple') return options;
  const first = options.findIndex((option) => option.isCorrect);
  return options.map((option, index) => ({ ...option, isCorrect: index === first }));
}

// Preview: the student player needs ids; the builder has none until saved.

const questionId = (index: number) => `preview-q-${index}`;
const optionId = (questionIndex: number, optionIndex: number) =>
  `preview-q-${questionIndex}-o-${optionIndex}`;

/** Builder values → the student-facing shape `QcmPlayer` renders (no answers). */
export function toPreviewQuestions(values: BuilderFormValues): QcmQuestionForStudent[] {
  return values.questions.map((question, questionIndex) => ({
    id: questionId(questionIndex),
    text: question.text,
    kind: question.kind,
    options: question.options.map((option, optionIndex) => ({
      id: optionId(questionIndex, optionIndex),
      text: option.text,
    })),
  }));
}

/**
 * Grades a preview attempt in the browser with the same rule as the server
 * (spec §7: a question is correct only when the selection matches the
 * correct options exactly), so the teacher sees the real results screen.
 */
export function gradePreview(values: BuilderFormValues, input: QcmAttemptInput): QcmAttemptResult {
  const questions = values.questions.map((question, questionIndex) => {
    const correct = question.options
      .map((option, optionIndex) => (option.isCorrect ? optionId(questionIndex, optionIndex) : null))
      .filter((id): id is string => id !== null);
    const order = question.options.map((_, optionIndex) => optionId(questionIndex, optionIndex));
    const chosen = new Set(input.answers[questionId(questionIndex)] ?? []);
    const selected = order.filter((id) => chosen.has(id));
    const isCorrect =
      selected.length === correct.length && selected.every((id) => correct.includes(id));
    const explanation = (question.explanation ?? '').trim();
    return {
      id: questionId(questionIndex),
      selected,
      correct,
      isCorrect,
      explanation: explanation ? explanation : null,
    };
  });
  return {
    id: 'preview',
    score: questions.filter((question) => question.isCorrect).length,
    total: questions.length,
    submittedAt: new Date().toISOString(),
    questions,
  };
}
