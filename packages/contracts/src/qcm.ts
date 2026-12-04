import { z } from 'zod';
import { qcmKindSchema } from './enums';

/**
 * QCM player contracts (spec §6 Learning, §7 QCMs). Answers stay on the
 * server: the student-facing schemas below never carry `isCorrect` or
 * `explanation`; those appear only in the result of a submitted attempt.
 * The builder schemas (`qcmBuilderSchema`, `QcmForAuthor`) carry the answers
 * and are for the course author only (spec §9 QCM builder).
 */

/** Builder limits (spec §7 QCMs), also used to bound submitted answers. */
export const QCM_MAX_QUESTIONS = 100;
export const QCM_MAX_OPTIONS = 6;
export const QCM_MIN_QUESTIONS = 1;
export const QCM_MIN_OPTIONS = 2;

/** An option as the student sees it before submitting: no `isCorrect`. */
export const qcmOptionForStudentSchema = z.strictObject({
  id: z.string().uuid(),
  text: z.string(),
});
export type QcmOptionForStudent = z.infer<typeof qcmOptionForStudentSchema>;

/** A question as the student sees it before submitting: no `explanation`. Options are in order. */
export const qcmQuestionForStudentSchema = z.strictObject({
  id: z.string().uuid(),
  text: z.string(),
  kind: qcmKindSchema,
  options: z.array(qcmOptionForStudentSchema),
});
export type QcmQuestionForStudent = z.infer<typeof qcmQuestionForStudentSchema>;

/** A score: correct questions out of the questions the QCM had at submission. */
export const qcmScoreSchema = z.object({
  score: z.number().int().min(0),
  total: z.number().int().min(0),
});
export type QcmScore = z.infer<typeof qcmScoreSchema>;

/**
 * POST /lessons/:id/qcm/attempts body: `{ answers: { [questionId]: optionId[] } }`.
 * A missing question or an empty list counts as unanswered (scores 0). Unknown
 * questions or options are rejected by the API with 400 `VALIDATION`.
 */
export const qcmAttemptInputSchema = z.strictObject({
  answers: z
    .record(
      z.string().uuid(),
      z
        .array(z.string().uuid())
        .max(QCM_MAX_OPTIONS)
        .refine((ids) => new Set(ids).size === ids.length, {
          message: 'An option is selected twice',
        }),
    )
    .refine((answers) => Object.keys(answers).length <= QCM_MAX_QUESTIONS, {
      message: `At most ${QCM_MAX_QUESTIONS} questions`,
    }),
});
export type QcmAttemptInput = z.infer<typeof qcmAttemptInputSchema>;

/** One graded question of a submitted attempt; option IDs are in option order. */
export const qcmQuestionResultSchema = z.object({
  id: z.string().uuid(),
  /** The options the student selected (empty when unanswered). */
  selected: z.array(z.string().uuid()),
  /** The correct options. */
  correct: z.array(z.string().uuid()),
  /** True only when `selected` matches `correct` exactly (all-or-nothing). */
  isCorrect: z.boolean(),
  explanation: z.string().nullable(),
});
export type QcmQuestionResult = z.infer<typeof qcmQuestionResultSchema>;

/** POST /lessons/:id/qcm/attempts response (201): the graded attempt. */
export const qcmAttemptResultSchema = qcmScoreSchema.extend({
  id: z.string().uuid(),
  submittedAt: z.iso.datetime(),
  /** Every question of the QCM, in order. */
  questions: z.array(qcmQuestionResultSchema),
});
export type QcmAttemptResult = z.infer<typeof qcmAttemptResultSchema>;

/** One past attempt in GET /lessons/:id/qcm/attempts. */
export const qcmAttemptSummarySchema = qcmScoreSchema.extend({
  id: z.string().uuid(),
  submittedAt: z.iso.datetime(),
});
export type QcmAttemptSummary = z.infer<typeof qcmAttemptSummarySchema>;

/** GET /lessons/:id/qcm/attempts: the caller's own attempts, newest first, bare array. */
export const qcmAttemptListSchema = z.array(qcmAttemptSummarySchema);
export type QcmAttemptList = z.infer<typeof qcmAttemptListSchema>;

// Builder (author only).

const questionTextSchema = z.string().trim().min(1).max(2000);
const optionTextSchema = z.string().trim().min(1).max(1000);
/** Optional; an empty explanation is saved as null. */
const explanationSchema = z.string().trim().max(5000).nullable().optional();

/** One option in the builder form. */
export const qcmBuilderOptionSchema = z.strictObject({
  text: optionTextSchema,
  isCorrect: z.boolean(),
});
export type QcmBuilderOption = z.infer<typeof qcmBuilderOptionSchema>;

/**
 * One question in the builder form: 2–6 options; a `single` question has
 * exactly one correct option, a `multiple` question at least one.
 */
export const qcmBuilderQuestionSchema = z
  .strictObject({
    text: questionTextSchema,
    kind: qcmKindSchema,
    explanation: explanationSchema,
    options: z.array(qcmBuilderOptionSchema).min(QCM_MIN_OPTIONS).max(QCM_MAX_OPTIONS),
  })
  .superRefine((question, ctx) => {
    const correct = question.options.filter((option) => option.isCorrect).length;
    if (question.kind === 'single' && correct !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'A single-answer question needs exactly one correct option',
      });
    }
    if (question.kind === 'multiple' && correct < 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'A multiple-answer question needs at least one correct option',
      });
    }
  });
export type QcmBuilderQuestion = z.infer<typeof qcmBuilderQuestionSchema>;

/**
 * PUT /teacher/lessons/:id/qcm body: the whole question set, 1–100 questions
 * in display order (options too). The shared builder schema: the web form
 * and the API validate with it (400 `VALIDATION`). The set replaces the
 * previous one; past attempts are kept.
 */
export const qcmBuilderSchema = z.strictObject({
  questions: z.array(qcmBuilderQuestionSchema).min(QCM_MIN_QUESTIONS).max(QCM_MAX_QUESTIONS),
});
export type QcmBuilder = z.infer<typeof qcmBuilderSchema>;
export type QcmBuilderInput = z.input<typeof qcmBuilderSchema>;

/** PUT /teacher/lessons/:id/qcm response (200): the number of questions saved. */
export const qcmSaveResultSchema = z.object({ questions: z.number().int().min(0) });
export type QcmSaveResult = z.infer<typeof qcmSaveResultSchema>;

/** An option as the author sees it, with `isCorrect`. */
export const qcmOptionForAuthorSchema = qcmOptionForStudentSchema.extend({
  isCorrect: z.boolean(),
});
export type QcmOptionForAuthor = z.infer<typeof qcmOptionForAuthorSchema>;

/** A question as the author sees it, with its explanation. Options are in order. */
export const qcmQuestionForAuthorSchema = z.strictObject({
  id: z.string().uuid(),
  text: z.string(),
  kind: qcmKindSchema,
  explanation: z.string().nullable(),
  options: z.array(qcmOptionForAuthorSchema),
});
export type QcmQuestionForAuthor = z.infer<typeof qcmQuestionForAuthorSchema>;

/**
 * The full QCM with answers (`QcmForAuthor`, spec §10), in `GET
 * /teacher/lessons/:id`. Never sent to anyone but the author or a reviewer.
 * `questions` is empty until the first save.
 */
export const qcmForAuthorSchema = z.strictObject({
  questions: z.array(qcmQuestionForAuthorSchema),
});
export type QcmForAuthor = z.infer<typeof qcmForAuthorSchema>;

// Typed fixtures so the web app can build screens before the API is live.

const Q1 = '3b0f1c52-6a1e-4c1b-9a51-1d2e3f4a5b61';
const Q2 = '3b0f1c52-6a1e-4c1b-9a51-1d2e3f4a5b62';
const O1A = '6c1d2e3f-4a5b-4c6d-8e7f-8091a2b3c4d1';
const O1B = '6c1d2e3f-4a5b-4c6d-8e7f-8091a2b3c4d2';
const O2A = '6c1d2e3f-4a5b-4c6d-8e7f-8091a2b3c4d3';
const O2B = '6c1d2e3f-4a5b-4c6d-8e7f-8091a2b3c4d4';
const O2C = '6c1d2e3f-4a5b-4c6d-8e7f-8091a2b3c4d5';

export const qcmFixtures = {
  questions: [
    {
      id: Q1,
      text: 'B1 correspond à la fermeture de quelles valves ?',
      kind: 'single',
      options: [
        { id: O1A, text: 'Mitrale et tricuspide' },
        { id: O1B, text: 'Aortique et pulmonaire' },
      ],
    },
    {
      id: Q2,
      text: 'Quels foyers d’auscultation sont classiques ?',
      kind: 'multiple',
      options: [
        { id: O2A, text: 'Aortique' },
        { id: O2B, text: 'Mitral' },
        { id: O2C, text: 'Hépatique' },
      ],
    },
  ] satisfies QcmQuestionForStudent[],
  attemptInput: { answers: { [Q1]: [O1A], [Q2]: [O2A] } } satisfies QcmAttemptInput,
  attemptResult: {
    id: '9e8d7c6b-5a49-4382-9170-6f5e4d3c2b1a',
    score: 1,
    total: 2,
    submittedAt: '2026-11-15T10:40:00.000Z',
    questions: [
      {
        id: Q1,
        selected: [O1A],
        correct: [O1A],
        isCorrect: true,
        explanation: 'B1 marque la fermeture des valves mitrale et tricuspide.',
      },
      {
        id: Q2,
        selected: [O2A],
        correct: [O2A, O2B],
        isCorrect: false,
        explanation: 'Les foyers aortique, pulmonaire, tricuspide et mitral.',
      },
    ],
  } satisfies QcmAttemptResult,
  attempts: [
    {
      id: '9e8d7c6b-5a49-4382-9170-6f5e4d3c2b1a',
      score: 1,
      total: 2,
      submittedAt: '2026-11-15T10:40:00.000Z',
    },
  ] satisfies QcmAttemptList,
  builderInput: {
    questions: [
      {
        text: 'B1 correspond à la fermeture de quelles valves ?',
        kind: 'single',
        explanation: 'B1 marque la fermeture des valves mitrale et tricuspide.',
        options: [
          { text: 'Mitrale et tricuspide', isCorrect: true },
          { text: 'Aortique et pulmonaire', isCorrect: false },
        ],
      },
      {
        text: 'Quels foyers d’auscultation sont classiques ?',
        kind: 'multiple',
        explanation: null,
        options: [
          { text: 'Aortique', isCorrect: true },
          { text: 'Mitral', isCorrect: true },
          { text: 'Hépatique', isCorrect: false },
        ],
      },
    ],
  } satisfies QcmBuilderInput,
  saveResult: { questions: 2 } satisfies QcmSaveResult,
  forAuthor: {
    questions: [
      {
        id: Q1,
        text: 'B1 correspond à la fermeture de quelles valves ?',
        kind: 'single',
        explanation: 'B1 marque la fermeture des valves mitrale et tricuspide.',
        options: [
          { id: O1A, text: 'Mitrale et tricuspide', isCorrect: true },
          { id: O1B, text: 'Aortique et pulmonaire', isCorrect: false },
        ],
      },
      {
        id: Q2,
        text: 'Quels foyers d’auscultation sont classiques ?',
        kind: 'multiple',
        explanation: null,
        options: [
          { id: O2A, text: 'Aortique', isCorrect: true },
          { id: O2B, text: 'Mitral', isCorrect: true },
          { id: O2C, text: 'Hépatique', isCorrect: false },
        ],
      },
    ],
  } satisfies QcmForAuthor,
};
