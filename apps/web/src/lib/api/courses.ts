import type {
  CourseCard as ApiCourseCard,
  CourseDetail as ApiCourseDetail,
  CourseList as ApiCourseList,
  CourseListQuery,
  Enrollment as ApiEnrollment,
  EnrollmentResult,
  Field as ApiField,
  TeacherProfile,
} from '@mhq/contracts';
import { api } from '@/lib/api';
import { apiRequest, USE_MOCKS } from '@/services/apiClient';
import { API_ENDPOINTS } from '@/services/endpoints';
import { mapApiCourse } from './courseMappers';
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

const API_COURSE_PAGE_SIZE = 100;

function parseAcademicYear(value?: string): number | undefined {
  const match = value?.match(/\((\d+)(?:e|re|ème)\s+année\)/i);
  if (match) return Number(match[1]);
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric >= 1 && numeric <= 7
    ? numeric
    : undefined;
}

function findField(fields: ApiField[], value?: string): ApiField | undefined {
  const normalized = value?.trim().toLocaleLowerCase();
  if (!normalized || normalized === 'all') return undefined;
  return fields.find(
    (field) =>
      field.nameFr.toLocaleLowerCase() === normalized ||
      field.nameAr.toLocaleLowerCase() === normalized ||
      field.slug.toLocaleLowerCase() === normalized
  );
}

async function getApiCourseCards(filters: CourseFilters = {}) {
  const fields = await apiRequest<ApiField[]>(API_ENDPOINTS.CATALOG.FIELDS);
  const fieldFilter = findField(fields, filters.specialty) ??
    findField(fields, filters.academicModule);
  if (
    (filters.specialty && filters.specialty !== 'all' ||
      filters.academicModule && filters.academicModule !== 'all') &&
    !fieldFilter
  ) {
    return [];
  }

  const query = new URLSearchParams({
    page: '1',
    pageSize: String(API_COURSE_PAGE_SIZE),
  });
  if (filters.courseType && filters.courseType !== 'all') {
    query.set('category', filters.courseType);
  }
  if (filters.pricing === 'free') query.set('paid', 'false');
  if (filters.pricing === 'paid') query.set('paid', 'true');
  if (filters.teacherId && filters.teacherId !== 'all') {
    query.set('authorId', filters.teacherId);
  }
  const academicYear = parseAcademicYear(filters.academicYear);
  if (academicYear) query.set('academicYear', String(academicYear));
  if (fieldFilter) query.set('fieldId', fieldFilter.id);

  const cards: ApiCourseCard[] = [];
  let page = 1;
  let total = Number.POSITIVE_INFINITY;
  while (cards.length < total) {
    query.set('page', String(page));
    const response = await apiRequest<ApiCourseList>(
      `${API_ENDPOINTS.CATALOG.COURSES}?${query.toString()}`
    );
    cards.push(...response.items);
    total = response.total;
    page += 1;
    if (response.items.length === 0) break;
  }

  const search = filters.search?.trim().toLocaleLowerCase();
  return cards
    .map((card) => mapApiCourse(card))
    .filter((course) => {
      if (search) {
        const haystack = [
          course.title,
          course.subtitle,
          course.academicModule,
          course.specialty,
          course.teacherName,
          course.academicYear,
        ]
          .join(' ')
          .toLocaleLowerCase();
        if (!haystack.includes(search)) return false;
      }
      if (filters.pricing === 'paid') {
        if (typeof filters.minPrice === 'number' && course.priceAmount < filters.minPrice) {
          return false;
        }
        if (typeof filters.maxPrice === 'number' && course.priceAmount > filters.maxPrice) {
          return false;
        }
      }
      return true;
    });
}

function mapApiEnrollment(enrollment: ApiEnrollment): Enrollment {
  return {
    id: enrollment.course.id,
    courseId: enrollment.course.id,
    studentId: '',
    status: 'access_granted',
    enrolledAt: enrollment.enrolledAt,
    approvedAt: enrollment.enrolledAt,
    completedLessonIds: [],
    progressPercent: enrollment.progress.percent,
  };
}

export async function getCourses(filters: CourseFilters = {}): Promise<Course[]> {
  if (!USE_MOCKS) return getApiCourseCards(filters);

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

export async function getCourseFilterOptions(courses?: Course[]): Promise<{
  academicYears: string[];
  academicModules: string[];
  specialties: string[];
  teachers: Array<{ id: string; name: string }>;
  priceBounds: { min: number; max: number };
}> {
  if (!USE_MOCKS) {
    const allCourses = courses ?? await getApiCourseCards();
    const academicYears = Array.from(
      new Set(allCourses.map((course) => course.academicYear).filter(Boolean))
    );
    const academicModules = Array.from(
      new Set(allCourses.map((course) => course.academicModule).filter(Boolean))
    );
    const specialties = Array.from(
      new Set(allCourses.map((course) => course.specialty).filter(Boolean))
    );
    const teachers = Array.from(
      new Map(allCourses.map((course) => [course.teacherId, course.teacherName])).entries()
    ).map(([id, name]) => ({ id, name }));
    const paidPrices = allCourses
      .filter((course) => !course.isFree)
      .map((course) => course.priceAmount);
    return {
      academicYears,
      academicModules,
      specialties,
      teachers,
      priceBounds: {
        min: paidPrices.length ? Math.min(...paidPrices) : 0,
        max: paidPrices.length ? Math.max(...paidPrices) : 100,
      },
    };
  }

  if (!courses) await mockDelay(80);

  const allCourses =
    courses ?? loadStoredCourses().filter((c) => c.publishStatus !== 'draft');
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
  if (!USE_MOCKS) {
    const enrollments = await apiRequest<ApiEnrollment[]>(
      API_ENDPOINTS.LEARNING.ENROLLMENTS
    );
    return enrollments.map(mapApiEnrollment);
  }
  await mockDelay(120);
  return loadStoredEnrollments();
}

export async function getCourseById(
  courseId: string,
  knownEnrollments?: Enrollment[]
): Promise<CourseDetailResponse> {
  if (!USE_MOCKS) {
    const course = await apiRequest<ApiCourseDetail>(
      API_ENDPOINTS.CATALOG.COURSE_BY_SLUG(encodeURIComponent(courseId))
    );
    const enrollment = (knownEnrollments ?? await getEnrollments()).find(
      (item) => item.courseId === course.id
    );
    return {
      course: mapApiCourse(course),
      enrollment: enrollment ?? null,
    };
  }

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

  const enrollments = knownEnrollments ?? loadStoredEnrollments();
  const enrollment = enrollments.find((e) => e.courseId === course.id) || null;

  return { course, enrollment };
}

export async function enrollInFreeCourse(
  courseId: string,
  studentId = 'usr_approved_04',
  studentAcademicYear = 'DFASM2 (5e année)',
  userRole?: 'student' | 'teacher' | 'admin' | 'super_admin' | null
): Promise<Enrollment> {
  if (!USE_MOCKS) {
    const result = await apiRequest<EnrollmentResult>(
      API_ENDPOINTS.LEARNING.ENROLL(courseId),
      { method: 'POST', body: {} }
    );
    const enrollment = (await getEnrollments()).find(
      (item) => item.courseId === result.courseId
    );
    if (enrollment) return enrollment;
    return {
      id: result.courseId,
      courseId: result.courseId,
      studentId,
      status: 'access_granted',
      enrolledAt: result.enrolledAt,
      approvedAt: result.enrolledAt,
      completedLessonIds: [],
      progressPercent: 0,
    };
  }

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
  if (!USE_MOCKS) {
    return enrollInFreeCourse(courseId, studentId, studentAcademicYear, userRole);
  }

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

export interface StudentQuestionItem {
  id: string;
  courseId: string;
  courseTitle: string;
  courseSpecialty?: string;
  lessonId?: string;
  lessonTitle?: string;
  question: string;
  askedAt: string;
  status: 'waiting' | 'answered';
  answer?: {
    responderName: string;
    responderRole: string;
    content: string;
    answeredAt: string;
  };
  isDemo?: boolean;
}

export async function getStudentQuestions(): Promise<StudentQuestionItem[]> {
  await mockDelay(150);
  const courses = loadStoredCourses();
  const allItems: StudentQuestionItem[] = [];

  courses.forEach((course) => {
    const questions = loadStoredCourseQuestions(course.id);
    questions.forEach((q) => {
      let lessonTitle: string | undefined;
      if (q.lessonId) {
        course.modules.forEach((mod) => {
          const les = mod.lessons.find((l) => l.id === q.lessonId);
          if (les) lessonTitle = les.title;
        });
      }

      allItems.push({
        id: q.id,
        courseId: course.id,
        courseTitle: course.title,
        courseSpecialty: course.specialty,
        lessonId: q.lessonId,
        lessonTitle,
        question: q.question,
        askedAt: q.askedAt || 'Récemment',
        status: q.answer ? 'answered' : 'waiting',
        answer: q.answer,
        isDemo: true,
      });
    });
  });

  return allItems;
}

// Real-API helpers (C-40): they use the `api` wrapper, so callers get an
// `ApiClientError` with the `ErrorCode`.

/** Catalogue page size (`GET /courses`). */
export const CATALOGUE_PAGE_SIZE = 12;

/** GET /fields: the field filter (public reference list). */
export async function getFields(): Promise<ApiField[]> {
  return api<ApiField[]>('/fields');
}

/** GET /courses with the API's own filters and pagination (spec §6 Catalogue). */
export async function listCatalogueCourses(query: Partial<CourseListQuery>): Promise<ApiCourseList> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const search = params.toString();
  return api<ApiCourseList>(`/courses${search ? `?${search}` : ''}`);
}

/** GET /courses/:slug: detail, curriculum and the viewer's `canAccess` / `lockedReason`. */
export async function getCourseDetail(slug: string): Promise<ApiCourseDetail> {
  return api<ApiCourseDetail>(`/courses/${encodeURIComponent(slug)}`);
}

/** GET /teachers/:id: public profile and published courses (404 `NOT_FOUND` otherwise, D-12). */
export async function getTeacherProfile(id: string): Promise<TeacherProfile> {
  return api<TeacherProfile>(`/teachers/${encodeURIComponent(id)}`);
}
