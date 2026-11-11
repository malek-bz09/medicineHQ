import {
  accountDecisionSchema,
  accountStatusSchema,
  courseCategorySchema,
  courseDecisionSchema,
  courseFormatSchema,
  courseSourceSchema,
  courseStatusSchema,
  credentialTypeSchema,
  lessonTypeSchema,
  localeSchema,
  opportunityStatusSchema,
  permissionSchema,
  qcmKindSchema,
  roleSchema,
} from '@mhq/contracts';
import { pgEnum } from 'drizzle-orm/pg-core';

// Postgres enums take their values from @mhq/contracts, so the DB and the API
// can never disagree on an enum (spec §5, §13).

/** Zod 4 types `.options` as a plain array; every contracts enum has at least one value. */
function values<T extends string>(options: readonly T[]): [T, ...T[]] {
  return options as [T, ...T[]];
}

export const roleEnum = pgEnum('role', values(roleSchema.options));
export const accountStatusEnum = pgEnum('account_status', values(accountStatusSchema.options));
export const localeEnum = pgEnum('locale', values(localeSchema.options));
export const credentialTypeEnum = pgEnum('credential_type', values(credentialTypeSchema.options));
export const permissionEnum = pgEnum('permission', values(permissionSchema.options));
export const accountDecisionEnum = pgEnum(
  'account_decision',
  values(accountDecisionSchema.options),
);
export const courseCategoryEnum = pgEnum('course_category', values(courseCategorySchema.options));
export const courseFormatEnum = pgEnum('course_format', values(courseFormatSchema.options));
export const courseSourceEnum = pgEnum('course_source', values(courseSourceSchema.options));
export const courseStatusEnum = pgEnum('course_status', values(courseStatusSchema.options));
export const courseDecisionEnum = pgEnum('course_decision', values(courseDecisionSchema.options));
export const lessonTypeEnum = pgEnum('lesson_type', values(lessonTypeSchema.options));
export const qcmKindEnum = pgEnum('qcm_kind', values(qcmKindSchema.options));
export const opportunityStatusEnum = pgEnum(
  'opportunity_status',
  values(opportunityStatusSchema.options),
);
