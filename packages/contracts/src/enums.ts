import { z } from 'zod';

export const roleSchema = z.enum(['student', 'teacher', 'admin', 'super_admin']);
export type Role = z.infer<typeof roleSchema>;

export const accountStatusSchema = z.enum([
  'incomplete',
  'pending',
  'validated',
  'refused',
  'suspended',
]);
export type AccountStatus = z.infer<typeof accountStatusSchema>;

export const localeSchema = z.enum(['fr', 'ar']);
export type Locale = z.infer<typeof localeSchema>;

export const courseFormatSchema = z.enum(['video', 'slides', 'article', 'qcm', 'mixed']);
export type CourseFormat = z.infer<typeof courseFormatSchema>;

export const courseStatusSchema = z.enum(['draft', 'pending_review', 'published', 'refused']);
export type CourseStatus = z.infer<typeof courseStatusSchema>;

export const courseSourceSchema = z.enum(['teacher', 'youtube_playlist']);
export type CourseSource = z.infer<typeof courseSourceSchema>;

export const lessonTypeSchema = z.enum(['youtube', 'slides', 'article', 'file', 'qcm']);
export type LessonType = z.infer<typeof lessonTypeSchema>;

export const qcmKindSchema = z.enum(['single', 'multiple']);
export type QcmKind = z.infer<typeof qcmKindSchema>;

export const permissionSchema = z.enum([
  'review_accounts',
  'review_courses',
  'review_opportunities',
]);
export type Permission = z.infer<typeof permissionSchema>;

export const opportunityStatusSchema = z.enum(['pending', 'published', 'refused', 'removed']);
export type OpportunityStatus = z.infer<typeof opportunityStatusSchema>;
