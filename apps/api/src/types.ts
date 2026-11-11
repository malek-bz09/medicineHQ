import type { AccountStatus, Locale, Permission, Role } from '@mhq/contracts';

/** The signed-in user as the global `session` middleware loads it (spec §4). */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: AccountStatus;
  locale: Locale;
  /** Empty for non-admins. */
  permissions: Permission[];
  /** student_profiles.academic_year; null for non-students or before onboarding. */
  academicYear: number | null;
  sessionCreatedAt: Date;
};

/** Hono environment shared by every route: `c.var.user` is null for visitors. */
export type AppEnv = { Variables: { user: SessionUser | null } };
