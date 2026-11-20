import {
  loadStoredCourseQuestions,
  loadStoredCourses,
  loadStoredEnrollments,
  mockDelay,
  saveStoredCourseQuestion,
  saveStoredEnrollments,
} from './mockStore';
import { isCourseUnlockedForYear } from './progress';
import type {
  Course,
  CourseDetailResponse,
  CourseFilters,
  CourseQuestionAnswer,
  Enrollment,
} from './types';

export async function getCourses(filters: CourseFilters = {}): Promise<Course[]> {
  await mockDelay(220);

  const query = filters.search?.trim().toLowerCase() || '';
  const publishedCourses = loadStoredCourses().filter(
    (c) => c.publishStatus !== 'draft'
  );

  return publishedCourses.filter((course) => {
    if (query) {
      const haystack = [
        course.title,
        course.subtitle,
        course.academicModule,
        course.specialty,
        course.teacherName,
        course.academicYear,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.academicYear && filters.academicYear !== 'all') {
      if (course.academicYear !== filters.academicYear) return false;
    }

    if (filters.academicModule && filters.academicModule !== 'all') {
      if (course.academicModule !== filters.academicModule) return false;
    }

    if (filters.specialty && filters.specialty !== 'all') {
      if (course.specialty !== filters.specialty) return false;
    }

    if (filters.teacherId && filters.teacherId !== 'all') {
      if (course.teacherId !== filters.teacherId) return false;
    }

    if (filters.courseType && filters.courseType !== 'all') {
      if (course.courseType !== filters.courseType) return false;
    }

    if (filters.pricing && filters.pricing !== 'all') {
      if (filters.pricing === 'free' && !course.isFree) return false;
      if (filters.pricing === 'paid') {
        if (course.isFree) return false;
        if (typeof filters.minPrice === 'number' && course.priceAmount < filters.minPrice) {
          return false;
        }
        if (typeof filters.maxPrice === 'number' && course.priceAmount > filters.maxPrice) {
          return false;
        }
      }
    }

    return true;
  });
}

export async function getCourseFilterOptions(): Promise<{
  academicYears: string[];
  academicModules: string[];
  specialties: string[];
  teachers: Array<{ id: string; name: string }>;
  priceBounds: { min: number; max: number };
}> {
  await mockDelay(80);

  const allCourses = loadStoredCourses().filter((c) => c.publishStatus !== 'draft');
  const academicYears = Array.from(new Set(allCourses.map((c) => c.academicYear)));
  const academicModules = Array.from(new Set(allCourses.map((c) => c.academicModule)));
  const specialties = Array.from(new Set(allCourses.map((c) => c.specialty)));

  const teacherMap = new Map<string, string>();
  allCourses.forEach((c) => {
    if (!teacherMap.has(c.teacherId)) {
      teacherMap.set(c.teacherId, c.teacherName);
    }
  });

  const teachers = Array.from(teacherMap.entries()).map(([id, name]) => ({
    id,
    name,
  }));

  const paidPrices = allCourses.filter((c) => !c.isFree).map((c) => c.priceAmount);
  const minPaid = paidPrices.length > 0 ? Math.min(...paidPrices) : 0;
  const maxPaid = paidPrices.length > 0 ? Math.max(...paidPrices) : 100;

  return {
    academicYears,
    academicModules,
    specialties,
    teachers,
    priceBounds: {
      min: Math.max(0, Math.floor(minPaid / 10) * 10),
      max: Math.ceil(maxPaid / 10) * 10,
    },
  };
}

export async function getEnrollments(): Promise<Enrollment[]> {
  await mockDelay(120);
  return loadStoredEnrollments();
}

export async function getCourseById(courseId: string): Promise<CourseDetailResponse> {
  await mockDelay(200);

  const storedCourse = loadStoredCourses().find(
    (c) => c.id === courseId || c.slug === courseId
  );
  if (!storedCourse) {
    throw new Error('Ce cours est introuvable ou n’est plus disponible.');
  }

  const course: Course = {
    ...storedCourse,
    qna: loadStoredCourseQuestions(storedCourse.id),
  };

  const enrollments = loadStoredEnrollments();
  const enrollment = enrollments.find((e) => e.courseId === course.id) || null;

  return { course, enrollment };
}

export async function enrollInFreeCourse(
  courseId: string,
  studentId = 'usr_approved_04',
  studentAcademicYear = 'DFASM2 (5e année)',
  userRole?: 'student' | 'teacher' | 'admin' | 'super_admin' | null
): Promise<Enrollment> {
  await mockDelay(240);

  const course = loadStoredCourses().find((c) => c.id === courseId);
  if (!course) {
    throw new Error('Cours introuvable.');
  }
  if (!isCourseUnlockedForYear(course, studentAcademicYear, userRole)) {
    throw new Error(
      `Ce cours pratique n’est pas encore débloquable : il est réservé aux étudiants en ${course.academicYear}.`
    );
  }
  if (!course.isFree && userRole !== 'teacher') {
    throw new Error('Ce cours payant nécessite une demande d’accès auprès de l’administrateur.');
  }

  const enrollments = loadStoredEnrollments();
  const existing = enrollments.find((e) => e.courseId === course.id);
  if (existing && existing.status === 'access_granted') {
    return existing;
  }

  const firstLessonId = course.modules[0]?.lessons[0]?.id;
  const now = new Date().toISOString();
  const nextEnrollment: Enrollment = {
    id: existing?.id || `enr_${Date.now()}`,
    courseId: course.id,
    studentId,
    status: 'access_granted',
    enrolledAt: existing?.enrolledAt || now,
    approvedAt: now,
    completedLessonIds: existing?.completedLessonIds || [],
    lastLessonId: existing?.lastLessonId || firstLessonId,
    progressPercent: existing?.progressPercent || 0,
  };

  const filtered = enrollments.filter((e) => e.courseId !== course.id);
  saveStoredEnrollments([nextEnrollment, ...filtered]);
  return nextEnrollment;
}

export async function requestCourseAccess(
  courseId: string,
  studentId = 'usr_approved_04',
  studentAcademicYear = 'DFASM2 (5e année)',
  userRole?: 'student' | 'teacher' | 'admin' | 'super_admin' | null
): Promise<Enrollment> {
  await mockDelay(240);

  const course = loadStoredCourses().find((c) => c.id === courseId);
  if (!course) {
    throw new Error('Cours introuvable.');
  }
  if (!isCourseUnlockedForYear(course, studentAcademicYear, userRole)) {
    throw new Error(
      `Ce cours pratique n’est pas encore débloquable : il est réservé aux étudiants en ${course.academicYear}.`
    );
  }

  const enrollments = loadStoredEnrollments();
  const existing = enrollments.find((e) => e.courseId === course.id);
  if (existing && existing.status === 'access_granted') {
    return existing;
  }

  const nextEnrollment: Enrollment = {
    id: existing?.id || `enr_${Date.now()}`,
    courseId: course.id,
    studentId,
    status: 'pending_admin_approval',
    enrolledAt: existing?.enrolledAt || new Date().toISOString(),
    completedLessonIds: existing?.completedLessonIds || [],
    lastLessonId: existing?.lastLessonId || course.modules[0]?.lessons[0]?.id,
    progressPercent: existing?.progressPercent || 0,
  };

  const filtered = enrollments.filter((e) => e.courseId !== course.id);
  saveStoredEnrollments([nextEnrollment, ...filtered]);
  return nextEnrollment;
}

export async function approveCourseAccessMock(courseId: string): Promise<Enrollment> {
  await mockDelay(200);

  const course = loadStoredCourses().find((c) => c.id === courseId);
  if (!course) {
    throw new Error('Cours introuvable.');
  }

  const enrollments = loadStoredEnrollments();
  const existing = enrollments.find((e) => e.courseId === course.id);
  const firstLessonId = course.modules[0]?.lessons[0]?.id;
  const now = new Date().toISOString();

  const updated: Enrollment = {
    id: existing?.id || `enr_${Date.now()}`,
    courseId: course.id,
    studentId: existing?.studentId || 'usr_approved_04',
    status: 'access_granted',
    enrolledAt: existing?.enrolledAt || now,
    approvedAt: now,
    completedLessonIds: existing?.completedLessonIds || [],
    lastLessonId: existing?.lastLessonId || firstLessonId,
    progressPercent: existing?.progressPercent || 0,
  };

  const filtered = enrollments.filter((e) => e.courseId !== course.id);
  saveStoredEnrollments([updated, ...filtered]);
  return updated;
}

export async function askCourseQuestion(payload: {
  courseId: string;
  lessonId?: string;
  authorName: string;
  authorYear: string;
  question: string;
}): Promise<CourseQuestionAnswer> {
  await mockDelay(180);

  const trimmed = payload.question.trim();
  if (trimmed.length < 8) {
    throw new Error('Votre question doit contenir au moins 8 caractères.');
  }

  const entry: CourseQuestionAnswer = {
    id: `qna_${Date.now()}`,
    courseId: payload.courseId,
    lessonId: payload.lessonId,
    authorName: payload.authorName,
    authorYear: payload.authorYear,
    question: trimmed,
    askedAt: 'À l’instant',
  };

  saveStoredCourseQuestion(entry);
  return entry;
}
