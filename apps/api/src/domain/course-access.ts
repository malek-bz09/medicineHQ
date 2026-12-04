import type { CourseCategory, CourseLockedReason } from '@mhq/contracts';
import { AppError } from '../errors';
import type { SessionUser } from '../types';

export type CourseAccessViewer = Pick<SessionUser, 'role' | 'status' | 'academicYear'> | null;
export type CourseAccessTarget = {
  category: CourseCategory;
  academicYear: number | null;
  priceDzd: number;
};
/**
 * What the pure rule cannot know by itself: whether the viewer wrote the
 * course and whether an admin granted them access to it (spec §7 Paid
 * courses). Load it with `loadCourseAccessContext` (modules/learning).
 */
export type CourseAccessContext = { isAuthor: boolean; hasGrant: boolean };
export type CourseAccess =
  { canAccess: true; lockedReason: null } | { canAccess: false; lockedReason: CourseLockedReason };

const allowed: CourseAccess = { canAccess: true, lockedReason: null };
const locked = (lockedReason: CourseLockedReason): CourseAccess => ({
  canAccess: false,
  lockedReason,
});

const noContext: CourseAccessContext = { isAuthor: false, hasGrant: false };

/**
 * Who may enroll in and follow a course (spec §4 access matrix, §7 year rule,
 * §7 paid rule). Order: status → year rule → paid rule. Admins bypass
 * everything; the course author bypasses the year and paid rules. Pure: the
 * catalogue uses it to show `canAccess`, and enrollment, lessons, progress and
 * QCM attempts reuse it through `assertCourseAccess`.
 */
export function getCourseAccess(
  viewer: CourseAccessViewer,
  course: CourseAccessTarget,
  ctx: CourseAccessContext = noContext,
): CourseAccess {
  if (!viewer) return locked('UNAUTHENTICATED');
  if (viewer.role === 'admin' || viewer.role === 'super_admin') return allowed;

  // Learners are validated students and teachers (spec v3 §4, D-25, D-26).
  switch (viewer.status) {
    case 'incomplete':
      return locked('ONBOARDING_REQUIRED');
    case 'pending':
      return locked('ACCOUNT_PENDING');
    case 'refused':
      return locked('ACCOUNT_REFUSED');
    case 'suspended':
      return locked('FORBIDDEN');
    case 'validated':
      break;
  }

  if (ctx.isAuthor) return allowed;

  // Teachers have no academic year and bypass the year rule (D-26).
  const passesYearRule =
    viewer.role === 'teacher' ||
    course.category === 'theoretical' ||
    (viewer.academicYear !== null &&
      course.academicYear !== null &&
      viewer.academicYear >= course.academicYear);
  if (!passesYearRule) return locked('YEAR_REQUIRED');

  // Paid rule (D-27): a paid course needs an admin grant.
  if (course.priceDzd > 0 && !ctx.hasGrant) return locked('PAYMENT_REQUIRED');
  return allowed;
}

const lockedErrors: Record<CourseLockedReason, { status: 401 | 403; message: string }> = {
  UNAUTHENTICATED: { status: 401, message: 'Sign in required' },
  ONBOARDING_REQUIRED: { status: 403, message: 'Complete onboarding first' },
  ACCOUNT_PENDING: { status: 403, message: 'Account not validated yet' },
  ACCOUNT_REFUSED: { status: 403, message: 'Account refused' },
  YEAR_REQUIRED: { status: 403, message: 'This practical course needs a higher academic year' },
  PAYMENT_REQUIRED: {
    status: 403,
    message: 'This course is paid: contact the admin to unlock it',
  },
  FORBIDDEN: { status: 403, message: 'Not allowed to follow courses' },
};

/**
 * Throws the `AppError` matching `getCourseAccess`'s locked reason. Reused by
 * enrollment, lesson content, progress and QCM attempt routes (spec §7).
 */
export function assertCourseAccess(
  viewer: CourseAccessViewer,
  course: CourseAccessTarget,
  ctx: CourseAccessContext = noContext,
): void {
  const access = getCourseAccess(viewer, course, ctx);
  if (access.canAccess) return;
  const { status, message } = lockedErrors[access.lockedReason];
  throw new AppError(access.lockedReason, status, message);
}
