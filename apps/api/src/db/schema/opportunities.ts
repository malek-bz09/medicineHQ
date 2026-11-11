import { desc } from 'drizzle-orm';
import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { opportunityStatusEnum } from './enums';

/** Opportunity labels and posts (spec §5, §7 Opportunity lifecycle). */

export const opportunityLabels = pgTable('opportunity_labels', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  nameFr: text('name_fr').notNull(),
  nameAr: text('name_ar').notNull(),
});

export const opportunities = pgTable(
  'opportunities',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authorId: text('author_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    labelId: uuid('label_id')
      .notNull()
      .references(() => opportunityLabels.id),
    status: opportunityStatusEnum('status').notNull().default('pending'),
    reviewComment: text('review_comment'),
    reviewedBy: text('reviewed_by').references(() => user.id),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('opportunities_status_created_idx').on(table.status, desc(table.createdAt)),
    index('opportunities_author_idx').on(table.authorId),
  ],
);
