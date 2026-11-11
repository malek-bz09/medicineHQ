import type { CourseCategory } from '@mhq/contracts';
import { AppError } from '../errors';
import type { SessionUser } from '../types';

export type CourseAccessViewer = Pick<SessionUser, 'role' | 'status' | 'academicYear'> | null;
export type CourseAccessTarget = { category: CourseCategory; academicYear: number | null };
export type CourseAccess =
  | { canAccess: true; lockedReason: null }
  | {
      canAccess: false;
      lockedReason:
        | 'YEAR_REQUIRED'
        | 'UNAUTHENTICATED'
        | 'ONBOARDING_REQUIRED'
        | 'ACCOUNT_PENDING'
        | 'ACCOUNT_REFUSED'
        | 'FORBIDDEN';
    };

const allowed: CourseAccess = { canAccess: true, lockedReason: null };
const locked = (lockedReason: Exclude<CourseAccess['lockedReason'], null>): CourseAccess => ({
  canAccess: false,
  lockedReason,
});

/**
 * Who may enroll in and follow a course (spec §4 access matrix, §7 year rule).
 * Pure: the catalogue uses it to show `canAccess`, and enrollment, lessons,
 * progress and QCM attempts reuse it through `assertCourseAccess`.
 */
export function getCourseAccess(
  viewer: CourseAccessViewer,
  course: CourseAccessTarget,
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

  // Teachers have no academic year and bypass the year rule (D-26).
  if (viewer.role === 'teacher' || course.category === 'theoretical') return allowed;

  if (
    viewer.academicYear !== null &&
    course.academicYear !== null &&
    viewer.academicYear >= course.academicYear
  ) {
    return allowed;
  }
  return locked('YEAR_REQUIRED');
}

type LockedReason = Exclude<CourseAccess['lockedReason'], null>;

const lockedErrors: Record<LockedReason, { status: 401 | 403; message: string }> = {
  UNAUTHENTICATED: { status: 401, message: 'Sign in required' },
  ONBOARDING_REQUIRED: { status: 403, message: 'Complete onboarding first' },
  ACCOUNT_PENDING: { status: 403, message: 'Account not validated yet' },
  ACCOUNT_REFUSED: { status: 403, message: 'Account refused' },
  YEAR_REQUIRED: { status: 403, message: 'This practical course needs a higher academic year' },
  FORBIDDEN: { status: 403, message: 'Not allowed to follow courses' },
};

/**
 * Throws the `AppError` matching `getCourseAccess`'s locked reason. Reused by
 * enrollment, lesson content, progress and QCM attempt routes (spec §7).
 */
export function assertCourseAccess(viewer: CourseAccessViewer, course: CourseAccessTarget): void {
  const access = getCourseAccess(viewer, course);
  if (access.canAccess) return;
  const { status, message } = lockedErrors[access.lockedReason];
  throw new AppError(access.lockedReason, status, message);
}
