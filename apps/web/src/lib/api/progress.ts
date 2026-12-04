import type { Role } from '@/types';
import type { Course } from './types';

export interface CourseProgressStats {
  completedCount: number;
  totalCount: number;
  percentage: number;
}

/**
 * Single helper function for computing course progress from completed lesson IDs.
 * Can be replaced directly with an API-provided percentage later.
 */
export function computeCourseProgress(
  completedLessonIds: string[],
  totalLessonsCount: number
): CourseProgressStats {
  if (totalLessonsCount <= 0) {
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }

  const uniqueCompleted = new Set(completedLessonIds);
  const completedCount = Math.min(uniqueCompleted.size, totalLessonsCount);
  const percentage = Math.round((completedCount / totalLessonsCount) * 100);

  return {
    completedCount,
    totalCount: totalLessonsCount,
    percentage,
  };
}

/**
 * Practical courses can only be unlocked by students in the matching academic year.
 * Theoretical courses are accessible across academic years.
 * Teachers have full access to all practical courses regardless of academic year.
 */
export function isCourseUnlockedForYear(
  course: Pick<Course, 'courseType' | 'academicYear'>,
  studentAcademicYear?: string | null,
  userRole?: Role | null
): boolean {
  if (userRole === 'teacher') {
    return true;
  }
  if (course.courseType !== 'practical') {
    return true;
  }
  if (!studentAcademicYear) {
    return false;
  }
  return course.academicYear === studentAcademicYear;
}
