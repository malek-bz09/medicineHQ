import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import {
  courseCategoryEnum,
  courseDecisionEnum,
  courseFormatEnum,
  courseSourceEnum,
  courseStatusEnum,
} from './enums';

/** Fields, courses and course reviews (spec §5, §7). */

export const fields = pgTable('fields', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  nameFr: text('name_fr').notNull(),
  nameAr: text('name_ar').notNull(),
});

export const courses = pgTable(
  'courses',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    objectives: jsonb('objectives').$type<string[]>().notNull().default([]),
    fieldId: uuid('field_id')
      .notNull()
      .references(() => fields.id),
    category: courseCategoryEnum('category').notNull(),
    academicYear: smallint('academic_year'),
    format: courseFormatEnum('format').notNull(),
    authorId: text('author_id')
      .notNull()
      .references(() => user.id),
    source: courseSourceEnum('source').notNull().default('teacher'),
    youtubePlaylistId: text('youtube_playlist_id').unique(),
    status: courseStatusEnum('status').notNull().default('draft'),
    coverKey: text('cover_key'),
    priceDzd: integer('price_dzd').notNull().default(0),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    check(
      'courses_academic_year_range',
      sql`${table.academicYear} is null or ${table.academicYear} between 1 and 7`,
    ),
    // Spec §7: a practical course must name its year.
    check(
      'courses_practical_requires_year',
      sql`${table.category} <> 'practical' or ${table.academicYear} is not null`,
    ),
    // Spec §5, §7 Paid courses (D-27): practical courses are paid, imports are free.
    check('courses_price_non_negative', sql`${table.priceDzd} >= 0`),
    check(
      'courses_practical_requires_price',
      sql`${table.category} <> 'practical' or ${table.priceDzd} > 0`,
    ),
    check(
      'courses_playlist_import_free',
      sql`${table.source} <> 'youtube_playlist' or ${table.priceDzd} = 0`,
    ),
    index('courses_status_field_idx').on(table.status, table.fieldId),
    index('courses_status_category_year_idx').on(table.status, table.category, table.academicYear),
    index('courses_author_idx').on(table.authorId),
  ],
);

export const courseReviews = pgTable(
  'course_reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    decision: courseDecisionEnum('decision').notNull(),
    comment: text('comment'),
    reviewedBy: text('reviewed_by')
      .notNull()
      .references(() => user.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('course_reviews_course_created_idx').on(table.courseId, table.createdAt)],
);

/**
 * Paid course access granted by an admin after an offline payment (spec §7
 * Paid courses, D-27). Revoking deletes the row; enrollment and progress stay.
 * `granted_by` is set to null if that admin's user row is ever deleted, so the
 * learner keeps the access they paid for.
 */
export const courseAccessGrants = pgTable(
  'course_access_grants',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    grantedBy: text('granted_by').references(() => user.id, { onDelete: 'set null' }),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.courseId] }),
    index('course_access_grants_course_idx').on(table.courseId),
  ],
);
