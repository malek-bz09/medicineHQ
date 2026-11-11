import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import { accountDecisionEnum, credentialTypeEnum, permissionEnum } from './enums';

/** Accounts, profiles, admin permissions and account reviews (spec §5). */

export const universities = pgTable('universities', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  nameFr: text('name_fr').notNull(),
  nameAr: text('name_ar').notNull(),
});

export const majors = pgTable('majors', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  nameFr: text('name_fr').notNull(),
  nameAr: text('name_ar').notNull(),
});

export const studentProfiles = pgTable(
  'student_profiles',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    universityId: uuid('university_id')
      .notNull()
      .references(() => universities.id),
    majorId: uuid('major_id')
      .notNull()
      .references(() => majors.id),
    academicYear: smallint('academic_year').notNull(),
    // Optional in Phase 1; required once uploads ship (spec §6 onboarding).
    enrollmentCardKey: text('enrollment_card_key'),
  },
  (table) => [
    check('student_profiles_academic_year_range', sql`${table.academicYear} between 1 and 7`),
  ],
);

export const teacherProfiles = pgTable(
  'teacher_profiles',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    credentialType: credentialTypeEnum('credential_type').notNull(),
    diplomaKey: text('diploma_key'),
    professionalNumber: text('professional_number'),
    specialty: text('specialty').notNull(),
    bio: text('bio'),
  },
  (table) => [
    // A professional-number credential must carry the number; diploma keys are
    // optional until uploads ship (Phase 2).
    check(
      'teacher_profiles_professional_number_present',
      sql`${table.credentialType} <> 'professional_number' or ${table.professionalNumber} is not null`,
    ),
  ],
);

export const adminPermissions = pgTable(
  'admin_permissions',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    permission: permissionEnum('permission').notNull(),
    grantedBy: text('granted_by')
      .notNull()
      .references(() => user.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.permission] })],
);

export const accountReviews = pgTable(
  'account_reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    decision: accountDecisionEnum('decision').notNull(),
    comment: text('comment'),
    reviewedBy: text('reviewed_by')
      .notNull()
      .references(() => user.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('account_reviews_user_created_idx').on(table.userId, table.createdAt)],
);
