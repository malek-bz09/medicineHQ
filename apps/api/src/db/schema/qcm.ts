import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import { qcmKindEnum } from './enums';
import { lessons } from './teaching';

/** QCM questions, options and attempts (spec §5, §7 QCMs). */

export const qcmQuestions = pgTable(
  'qcm_questions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    text: text('text').notNull(),
    kind: qcmKindEnum('kind').notNull(),
    explanation: text('explanation'),
  },
  (table) => [index('qcm_questions_lesson_position_idx').on(table.lessonId, table.position)],
);

export const qcmOptions = pgTable(
  'qcm_options',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    questionId: uuid('question_id')
      .notNull()
      .references(() => qcmQuestions.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    text: text('text').notNull(),
    isCorrect: boolean('is_correct').notNull(),
  },
  (table) => [index('qcm_options_question_position_idx').on(table.questionId, table.position)],
);

/** `{ [questionId]: optionId[] }` as submitted by the student. */
export type QcmAnswers = Record<string, string[]>;

export const qcmAttempts = pgTable(
  'qcm_attempts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    // Past attempts survive QCM edits (spec §7), so they reference the lesson,
    // not the questions, which the builder replaces wholesale.
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    answers: jsonb('answers').$type<QcmAnswers>().notNull(),
    score: integer('score').notNull(),
    total: integer('total').notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('qcm_attempts_user_lesson_idx').on(table.userId, table.lessonId)],
);
