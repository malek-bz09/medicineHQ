import { index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { courses } from './catalog';
import { lessonTypeEnum } from './enums';

/** Course structure: modules → lessons (spec §5). */

export const modules = pgTable(
  'modules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    position: integer('position').notNull(),
  },
  (table) => [index('modules_course_position_idx').on(table.courseId, table.position)],
);

export const lessons = pgTable(
  'lessons',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    moduleId: uuid('module_id')
      .notNull()
      .references(() => modules.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    type: lessonTypeEnum('type').notNull(),
    position: integer('position').notNull(),
    youtubeVideoId: text('youtube_video_id'),
    durationSec: integer('duration_sec'),
    /** Uploaded file for `video`, `slides` and `file` lessons. */
    fileKey: text('file_key'),
    /** `link` lessons only; http or https (checked by the contracts schema). */
    externalUrl: text('external_url'),
    articleBody: text('article_body'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('lessons_module_position_idx').on(table.moduleId, table.position)],
);
