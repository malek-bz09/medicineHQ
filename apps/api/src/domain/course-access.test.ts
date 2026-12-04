import { describe, expect, it } from 'vitest';
import { AppError } from '../errors';
import { assertCourseAccess, getCourseAccess, type CourseAccessViewer } from './course-access';

const theoretical = { category: 'theoretical', academicYear: null, priceDzd: 0 } as const;
// Practical courses are always paid (D-27): year-rule tests pass a grant.
const practicalYear3 = { category: 'practical', academicYear: 3, priceDzd: 2500 } as const;
const paidTheoretical = { category: 'theoretical', academicYear: null, priceDzd: 1200 } as const;
const granted = { isAuthor: false, hasGrant: true } as const;
const author = { isAuthor: true, hasGrant: false } as const;

const student = (
  status: NonNullable<CourseAccessViewer>['status'],
  academicYear: number | null,
): CourseAccessViewer => ({ role: 'student', status, academicYear });

describe('getCourseAccess (spec §4 access matrix, §7 year rule)', () => {
  it('locks every course for visitors', () => {
    expect(getCourseAccess(null, theoretical)).toEqual({
      canAccess: false,
      lockedReason: 'UNAUTHENTICATED',
    });
    expect(getCourseAccess(null, practicalYear3).lockedReason).toBe('UNAUTHENTICATED');
  });

  it.each(['admin', 'super_admin'] as const)('lets %s into any course', (role) => {
    const viewer = { role, status: 'validated', academicYear: null } as const;
    expect(getCourseAccess(viewer, theoretical)).toEqual({ canAccess: true, lockedReason: null });
    expect(getCourseAccess(viewer, practicalYear3)).toEqual({
      canAccess: true,
      lockedReason: null,
    });
  });

  it('lets validated teachers into any course, year rule bypassed (D-26)', () => {
    const viewer = { role: 'teacher', status: 'validated', academicYear: null } as const;
    expect(getCourseAccess(viewer, theoretical)).toEqual({ canAccess: true, lockedReason: null });
    expect(getCourseAccess(viewer, practicalYear3, granted)).toEqual({
      canAccess: true,
      lockedReason: null,
    });
  });

  it.each([
    ['pending', 'ACCOUNT_PENDING'],
    ['refused', 'ACCOUNT_REFUSED'],
  ] as const)('locks every course for %s students and teachers (D-25)', (status, reason) => {
    expect(getCourseAccess(student(status, 7), theoretical)).toEqual({
      canAccess: false,
      lockedReason: reason,
    });
    const teacher = { role: 'teacher', status, academicYear: null } as const;
    expect(getCourseAccess(teacher, theoretical).lockedReason).toBe(reason);
  });

  it('asks incomplete students to finish onboarding', () => {
    expect(getCourseAccess(student('incomplete', null), theoretical).lockedReason).toBe(
      'ONBOARDING_REQUIRED',
    );
  });

  it('forbids suspended students', () => {
    expect(getCourseAccess(student('suspended', 7), theoretical).lockedReason).toBe('FORBIDDEN');
  });

  it('opens theoretical courses to validated students of any year', () => {
    expect(getCourseAccess(student('validated', 1), theoretical)).toEqual({
      canAccess: true,
      lockedReason: null,
    });
  });

  it('locks a Year 3 practical course for a Year 2 student', () => {
    expect(getCourseAccess(student('validated', 2), practicalYear3, granted)).toEqual({
      canAccess: false,
      lockedReason: 'YEAR_REQUIRED',
    });
  });

  it.each([3, 4, 7])('opens a Year 3 practical course to a Year %i student', (year) => {
    expect(getCourseAccess(student('validated', year), practicalYear3, granted)).toEqual({
      canAccess: true,
      lockedReason: null,
    });
  });

  it('locks practical courses for a student without a declared year', () => {
    expect(getCourseAccess(student('validated', null), practicalYear3, granted).lockedReason).toBe(
      'YEAR_REQUIRED',
    );
  });

  it('fails closed on a practical course that names no year', () => {
    const broken = { category: 'practical', academicYear: null, priceDzd: 2500 } as const;
    expect(getCourseAccess(student('validated', 7), broken, granted).lockedReason).toBe(
      'YEAR_REQUIRED',
    );
  });
});

describe('getCourseAccess paid rule (spec §7 Paid courses, D-27)', () => {
  const teacher = { role: 'teacher', status: 'validated', academicYear: null } as const;
  const locked = { canAccess: false, lockedReason: 'PAYMENT_REQUIRED' };
  const open = { canAccess: true, lockedReason: null };

  it('defaults to no author and no grant', () => {
    expect(getCourseAccess(student('validated', 3), practicalYear3)).toEqual(locked);
  });

  it('locks a paid course without a grant for validated students and teachers', () => {
    expect(
      getCourseAccess(student('validated', 3), practicalYear3, {
        isAuthor: false,
        hasGrant: false,
      }),
    ).toEqual(locked);
    expect(getCourseAccess(student('validated', 1), paidTheoretical)).toEqual(locked);
    expect(getCourseAccess(teacher, paidTheoretical)).toEqual(locked);
    expect(getCourseAccess(teacher, practicalYear3)).toEqual(locked);
  });

  it('opens a paid course with a grant', () => {
    expect(getCourseAccess(student('validated', 3), practicalYear3, granted)).toEqual(open);
    expect(getCourseAccess(student('validated', 1), paidTheoretical, granted)).toEqual(open);
    expect(getCourseAccess(teacher, paidTheoretical, granted)).toEqual(open);
  });

  it('checks the year rule before the paid rule', () => {
    expect(getCourseAccess(student('validated', 2), practicalYear3).lockedReason).toBe(
      'YEAR_REQUIRED',
    );
  });

  it('checks the account status before the paid rule, even with a grant or for the author', () => {
    expect(getCourseAccess(student('pending', 3), practicalYear3, granted).lockedReason).toBe(
      'ACCOUNT_PENDING',
    );
    expect(getCourseAccess(student('suspended', 3), paidTheoretical, granted).lockedReason).toBe(
      'FORBIDDEN',
    );
    const pendingTeacher = { ...teacher, status: 'pending' } as const;
    expect(getCourseAccess(pendingTeacher, paidTheoretical, author).lockedReason).toBe(
      'ACCOUNT_PENDING',
    );
  });

  it('lets the author bypass the year and paid rules', () => {
    expect(getCourseAccess(teacher, practicalYear3, author)).toEqual(open);
    expect(getCourseAccess(teacher, paidTheoretical, author)).toEqual(open);
    // The rule is about authorship, not role: a (hypothetical) student author also passes.
    expect(getCourseAccess(student('validated', 1), practicalYear3, author)).toEqual(open);
  });

  it.each(['admin', 'super_admin'] as const)(
    'lets %s into paid courses without a grant',
    (role) => {
      const viewer = { role, status: 'validated', academicYear: null } as const;
      expect(getCourseAccess(viewer, practicalYear3)).toEqual(open);
      expect(getCourseAccess(viewer, paidTheoretical)).toEqual(open);
    },
  );

  it('never asks for payment on a free course', () => {
    expect(getCourseAccess(student('validated', 1), theoretical)).toEqual(open);
    expect(getCourseAccess(teacher, theoretical)).toEqual(open);
  });

  it('maps PAYMENT_REQUIRED to a 403 AppError', () => {
    let caught: unknown;
    try {
      assertCourseAccess(student('validated', 3), practicalYear3);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AppError);
    expect(caught).toMatchObject({ code: 'PAYMENT_REQUIRED', statusCode: 403 });
    expect(() =>
      assertCourseAccess(student('validated', 3), practicalYear3, granted),
    ).not.toThrow();
  });
});
