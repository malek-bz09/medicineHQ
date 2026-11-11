import { describe, expect, it } from 'vitest';
import { getCourseAccess, type CourseAccessViewer } from './course-access';

const theoretical = { category: 'theoretical', academicYear: null } as const;
const practicalYear3 = { category: 'practical', academicYear: 3 } as const;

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
    expect(getCourseAccess(viewer, practicalYear3)).toEqual({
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
    expect(getCourseAccess(student('validated', 2), practicalYear3)).toEqual({
      canAccess: false,
      lockedReason: 'YEAR_REQUIRED',
    });
  });

  it.each([3, 4, 7])('opens a Year 3 practical course to a Year %i student', (year) => {
    expect(getCourseAccess(student('validated', year), practicalYear3)).toEqual({
      canAccess: true,
      lockedReason: null,
    });
  });

  it('locks practical courses for a student without a declared year', () => {
    expect(getCourseAccess(student('validated', null), practicalYear3).lockedReason).toBe(
      'YEAR_REQUIRED',
    );
  });

  it('fails closed on a practical course that names no year', () => {
    const broken = { category: 'practical', academicYear: null } as const;
    expect(getCourseAccess(student('validated', 7), broken).lockedReason).toBe('YEAR_REQUIRED');
  });
});
