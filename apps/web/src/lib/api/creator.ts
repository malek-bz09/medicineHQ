import { apiRequest, USE_MOCKS } from '@/services/apiClient';
import { API_ENDPOINTS } from '@/services/endpoints';
import {
  loadStoredBooks,
  loadStoredCourseQuestions,
  loadStoredCourses,
  loadStoredLiveSessions,
  loadStoredPracticalTrainings,
  loadStoredProfessionalTrainings,
  loadStoredQuizzes,
  loadStoredRevenueState,
  mockDelay,
  saveStoredBooks,
  saveStoredCourses,
  saveStoredLiveSessions,
  saveStoredPracticalTrainings,
  saveStoredProfessionalTrainings,
  saveStoredQuestionReply,
  saveStoredQuizzes,
  saveStoredRevenueState,
} from './mockStore';
import type {
  BookPublication,
  Course,
  CourseSupport,
  CourseUpsertPayload,
  CreatorOverviewData,
  CreatorQuestionThread,
  CreatorRevenueSummary,
  Lesson,
  LessonUpsertPayload,
  LiveSession,
  LiveSessionStatus,
  Module,
  ModuleUpsertPayload,
  PayoutRecord,
  PracticalTraining,
  ProfessionalTraining,
  PublicationStatus,
  Quiz,
  QuizUpsertPayload,
} from './types';

export interface TeacherIdentity {
  id: string;
  name: string;
  title?: string;
  institution?: string;
  avatarUrl?: string;
  specialty?: string;
}

const DEFAULT_COVER_BY_SPECIALTY: Record<string, string> = {
  Cardiologie: '/src/assets/images/category_featured_cardiology_1794661802726.jpg',
  Neurologie: '/src/assets/images/category_neurology_1794668368656.jpg',
  Anatomie: '/src/assets/images/category_anatomy_1794668368498.jpg',
  Pharmacologie: '/src/assets/images/category_pharmacology_1794668367414.jpg',
  'Urgences & Réanimation': '/src/assets/images/category_emergencies_1794668369000.jpg',
  Pédiatrie: '/src/assets/images/category_pediatrics_1794668369178.jpg',
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function recalculateCourseMetrics(course: Course): Course {
  const modules = course.modules.map((mod, mIdx) => {
    const lessons = mod.lessons.map((les, lIdx) => ({
      ...les,
      order: lIdx + 1,
      moduleId: mod.id,
      courseId: course.id,
    }));
    const modDuration = lessons.reduce((acc, item) => acc + (item.durationMinutes || 0), 0);
    return {
      ...mod,
      order: mIdx + 1,
      courseId: course.id,
      durationMinutes: modDuration,
      lessons,
    };
  });

  const lessonsCount = modules.reduce((acc, mod) => acc + mod.lessons.length, 0);
  const durationMinutes = modules.reduce((acc, mod) => acc + mod.durationMinutes, 0);

  return {
    ...course,
    modules,
    modulesCount: modules.length,
    lessonsCount,
    durationMinutes,
  };
}

function getTeacherOwnedCourses(courses: Course[], teacherId: string): Course[] {
  const owned = courses.filter((c) => c.teacherId === teacherId);
  return owned.length > 0 ? owned : courses.filter((c) => c.uploadedByRole === 'teacher');
}

function getAllTeacherQuestions(teacherId: string): CreatorQuestionThread[] {
  const teacherCourses = getTeacherOwnedCourses(loadStoredCourses(), teacherId);
  const threads: CreatorQuestionThread[] = [];

  teacherCourses.forEach((course) => {
    const items = loadStoredCourseQuestions(course.id);
    items.forEach((q) => {
      threads.push({
        ...q,
        courseTitle: course.title,
        courseSpecialty: course.specialty,
      });
    });
  });

  return threads.sort((a, b) => {
    const aPending = a.answer ? 1 : 0;
    const bPending = b.answer ? 1 : 0;
    return aPending - bPending;
  });
}

function computeRevenueSummary(): CreatorRevenueSummary {
  const stored = loadStoredRevenueState();
  const paidTx = stored.transactions.filter((t) => t.status === 'paid');
  const pendingTx = stored.transactions.filter((t) => t.status === 'pending');

  const baseMonthlyGross = stored.monthlySeries.reduce((sum, pt) => sum + pt.total, 0);
  const extraTxGross = paidTx.reduce((sum, tx) => sum + tx.grossAmount, 0);
  const grossRevenue = Math.round(baseMonthlyGross + extraTxGross * 0.25);
  const netRevenue = Math.round(grossRevenue * 0.85);
  const monthRevenue = stored.monthlySeries[stored.monthlySeries.length - 1]?.total ?? 0;

  const totalPaidOut = stored.payouts.reduce((sum, p) => sum + p.amount, 0);
  const pendingBalance = Math.round(pendingTx.reduce((sum, tx) => sum + tx.netAmount, 0));
  const availableBalance = Math.max(0, netRevenue - totalPaidOut - pendingBalance);

  return {
    grossRevenue,
    netRevenue,
    monthRevenue,
    availableBalance,
    pendingBalance,
    salesCount: stored.transactions.length + 142,
    monthlySeries: stored.monthlySeries,
    transactions: stored.transactions,
    payouts: stored.payouts,
  };
}

/* -------------------------------------------------------------------------- */
/* 37. Creator Overview                                                       */
/* -------------------------------------------------------------------------- */

export async function getCreatorOverview(teacherId = 'tch_01'): Promise<CreatorOverviewData> {
  if (!USE_MOCKS) {
    return apiRequest<CreatorOverviewData>(API_ENDPOINTS.CREATOR.OVERVIEW, { method: 'GET' });
  }
  await mockDelay(120);

  const teacherCourses = getTeacherOwnedCourses(loadStoredCourses(), teacherId);
  const publishedCoursesCount = teacherCourses.filter(
    (c) => (c.publishStatus ?? 'published') === 'published'
  ).length;
  const draftCoursesCount = teacherCourses.filter((c) => c.publishStatus === 'draft').length;
  const totalLearnersCount = teacherCourses.reduce(
    (sum, c) => sum + (c.enrolledStudentsCount ?? 94),
    0
  );

  const questions = getAllTeacherQuestions(teacherId);
  const pendingQuestions = questions.filter((q) => !q.answer);

  const sessions = loadStoredLiveSessions().filter((s) => s.teacherId === teacherId);
  const upcomingSessions = sessions.filter(
    (s) => s.status === 'scheduled' || s.status === 'live'
  );

  const books = loadStoredBooks().filter((b) => b.teacherId === teacherId);
  const practical = loadStoredPracticalTrainings().filter((p) => p.teacherId === teacherId);
  const professional = loadStoredProfessionalTrainings().filter((p) => p.teacherId === teacherId);
  const quizzes = loadStoredQuizzes().filter(
    (q) => q.teacherId === teacherId || q.courseId === 'crs_cardio_ecg'
  );
  const revenue = computeRevenueSummary();

  return {
    publishedCoursesCount,
    draftCoursesCount,
    totalLearnersCount,
    unansweredQuestionsCount: pendingQuestions.length,
    upcomingLiveSessionsCount: upcomingSessions.length,
    quizzesCount: quizzes.length,
    publicationsCount: books.length + practical.length + professional.length,
    monthRevenue: revenue.monthRevenue,
    availableBalance: revenue.availableBalance,
    recentCourses: teacherCourses.slice(0, 4),
    upcomingSessions: upcomingSessions.slice(0, 3),
    pendingQuestions: pendingQuestions.slice(0, 4),
  };
}

/* -------------------------------------------------------------------------- */
/* 38, 39, 40. Courses, Modules, Lessons & Supports                           */
/* -------------------------------------------------------------------------- */

export async function getCreatorCourses(teacherId = 'tch_01'): Promise<Course[]> {
  if (!USE_MOCKS) {
    return apiRequest<Course[]>(API_ENDPOINTS.CREATOR.COURSES, { method: 'GET' });
  }
  await mockDelay(100);
  return getTeacherOwnedCourses(loadStoredCourses(), teacherId).map((course) => ({
    ...course,
    qna: loadStoredCourseQuestions(course.id),
  }));
}

export async function createCreatorCourse(
  payload: CourseUpsertPayload,
  teacher: TeacherIdentity
): Promise<Course> {
  if (!USE_MOCKS) {
    return apiRequest<Course>(API_ENDPOINTS.CREATOR.COURSES, {
      method: 'POST',
      body: payload,
    });
  }
  await mockDelay(160);

  const id = `crs_${Date.now()}`;
  const coverUrl =
    payload.coverUrl?.trim() ||
    DEFAULT_COVER_BY_SPECIALTY[payload.specialty] ||
    '/src/assets/images/category_featured_cardiology_1794661802726.jpg';

  const starterModuleId = `mod_${Date.now()}`;
  const newCourse: Course = recalculateCourseMetrics({
    id,
    slug: slugify(payload.title) || id,
    title: payload.title.trim(),
    subtitle: payload.subtitle.trim(),
    description: payload.description.trim(),
    objectives: payload.objectives.filter((o) => o.trim().length > 0),
    coverUrl,
    academicModule: payload.academicModule.trim(),
    specialty: payload.specialty.trim(),
    courseType: payload.courseType,
    academicYear: payload.academicYear,
    uploadedByRole: 'teacher',
    teacherId: teacher.id,
    teacherName: teacher.name,
    teacherTitle: teacher.title || 'Professeur · PU-PH',
    teacherInstitution: teacher.institution || 'CHU Partenaire MedHQ',
    teacherAvatarUrl:
      teacher.avatarUrl || '/src/assets/images/teacher_portrait_1_1794670962193.jpg',
    isFree: payload.isFree,
    priceAmount: payload.isFree ? 0 : Math.max(0, payload.priceAmount),
    currency: '€',
    durationMinutes: 0,
    modulesCount: 1,
    lessonsCount: 0,
    qcmCount: 0,
    publishStatus: payload.publishStatus ?? 'published',
    enrolledStudentsCount: 12,
    modules: [
      {
        id: starterModuleId,
        courseId: id,
        order: 1,
        title: 'Module 1 · Fondamentaux & mise en situation',
        description: 'Premier module du programme pédagogique.',
        durationMinutes: 0,
        lessons: [],
      },
    ],
    supports: [],
    qna: [],
    reviewsEnabled: payload.reviewsEnabled ?? true,
    reviews: [],
  });

  const all = loadStoredCourses();
  saveStoredCourses([newCourse, ...all]);
  return newCourse;
}

export async function updateCreatorCourse(
  courseId: string,
  payload: Partial<CourseUpsertPayload>
): Promise<Course> {
  if (!USE_MOCKS) {
    return apiRequest<Course>(API_ENDPOINTS.CREATOR.COURSE_BY_ID(courseId), {
      method: 'PATCH',
      body: payload,
    });
  }
  await mockDelay(140);

  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    updated = recalculateCourseMetrics({
      ...c,
      title: payload.title !== undefined ? payload.title.trim() : c.title,
      subtitle: payload.subtitle !== undefined ? payload.subtitle.trim() : c.subtitle,
      description: payload.description !== undefined ? payload.description.trim() : c.description,
      academicModule:
        payload.academicModule !== undefined ? payload.academicModule.trim() : c.academicModule,
      specialty: payload.specialty !== undefined ? payload.specialty.trim() : c.specialty,
      courseType: payload.courseType ?? c.courseType,
      academicYear: payload.academicYear ?? c.academicYear,
      isFree: payload.isFree ?? c.isFree,
      priceAmount:
        payload.isFree === true
          ? 0
          : payload.priceAmount !== undefined
            ? Math.max(0, payload.priceAmount)
            : c.priceAmount,
      objectives:
        payload.objectives !== undefined
          ? payload.objectives.filter((o) => o.trim().length > 0)
          : c.objectives,
      coverUrl: payload.coverUrl !== undefined && payload.coverUrl.trim() ? payload.coverUrl : c.coverUrl,
      publishStatus: payload.publishStatus ?? c.publishStatus ?? 'published',
      reviewsEnabled: payload.reviewsEnabled ?? c.reviewsEnabled,
    });
    return updated;
  });

  if (!updated) throw new Error('Cours introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function deleteCreatorCourse(courseId: string): Promise<void> {
  if (!USE_MOCKS) {
    await apiRequest<void>(API_ENDPOINTS.CREATOR.COURSE_BY_ID(courseId), { method: 'DELETE' });
    return;
  }
  await mockDelay(100);
  const all = loadStoredCourses();
  saveStoredCourses(all.filter((c) => c.id !== courseId));
}

export async function addCourseModule(
  courseId: string,
  payload: ModuleUpsertPayload
): Promise<Course> {
  if (!USE_MOCKS) {
    return apiRequest<Course>(API_ENDPOINTS.CREATOR.COURSE_MODULES(courseId), {
      method: 'POST',
      body: payload,
    });
  }
  await mockDelay(100);

  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    const newMod: Module = {
      id: `mod_${Date.now()}`,
      courseId,
      order: c.modules.length + 1,
      title: payload.title.trim(),
      description: payload.description.trim(),
      durationMinutes: 0,
      lessons: [],
    };
    updated = recalculateCourseMetrics({
      ...c,
      modules: [...c.modules, newMod],
    });
    return updated;
  });

  if (!updated) throw new Error('Cours introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function updateCourseModule(
  courseId: string,
  moduleId: string,
  payload: ModuleUpsertPayload
): Promise<Course> {
  if (!USE_MOCKS) {
    return apiRequest<Course>(API_ENDPOINTS.CREATOR.MODULE_BY_ID(courseId, moduleId), {
      method: 'PATCH',
      body: payload,
    });
  }
  await mockDelay(80);

  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    updated = recalculateCourseMetrics({
      ...c,
      modules: c.modules.map((m) =>
        m.id === moduleId
          ? { ...m, title: payload.title.trim(), description: payload.description.trim() }
          : m
      ),
    });
    return updated;
  });

  if (!updated) throw new Error('Module introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function deleteCourseModule(courseId: string, moduleId: string): Promise<Course> {
  if (!USE_MOCKS) {
    return apiRequest<Course>(API_ENDPOINTS.CREATOR.MODULE_BY_ID(courseId, moduleId), {
      method: 'DELETE',
    });
  }
  await mockDelay(80);

  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    updated = recalculateCourseMetrics({
      ...c,
      modules: c.modules.filter((m) => m.id !== moduleId),
    });
    return updated;
  });

  if (!updated) throw new Error('Cours introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function reorderCourseModule(
  courseId: string,
  moduleId: string,
  direction: 'up' | 'down'
): Promise<Course> {
  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    const idx = c.modules.findIndex((m) => m.id === moduleId);
    if (idx === -1) return c;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= c.modules.length) {
      updated = c;
      return c;
    }
    const copy = [...c.modules];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    updated = recalculateCourseMetrics({ ...c, modules: copy });
    return updated;
  });

  if (!updated) throw new Error('Module introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function addModuleLesson(
  courseId: string,
  moduleId: string,
  payload: LessonUpsertPayload
): Promise<Course> {
  if (!USE_MOCKS) {
    return apiRequest<Course>(API_ENDPOINTS.CREATOR.MODULE_LESSONS(courseId, moduleId), {
      method: 'POST',
      body: payload,
    });
  }
  await mockDelay(100);

  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    updated = recalculateCourseMetrics({
      ...c,
      modules: c.modules.map((m) => {
        if (m.id !== moduleId) return m;
        const lesson: Lesson = {
          id: `les_${Date.now()}`,
          moduleId,
          courseId,
          order: m.lessons.length + 1,
          title: payload.title.trim(),
          type: payload.type,
          durationMinutes: Math.max(1, payload.durationMinutes),
          summary: payload.summary.trim(),
          videoDurationLabel:
            payload.type === 'video'
              ? payload.videoDurationLabel || `${payload.durationMinutes} min · HD`
              : undefined,
          videoChapters: payload.videoChapters,
          articleSections: payload.articleSections,
          slides: payload.slides,
          fileMeta: payload.fileMeta,
        };
        return { ...m, lessons: [...m.lessons, lesson] };
      }),
    });
    return updated;
  });

  if (!updated) throw new Error('Cours ou module introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function updateModuleLesson(
  courseId: string,
  moduleId: string,
  lessonId: string,
  payload: LessonUpsertPayload
): Promise<Course> {
  if (!USE_MOCKS) {
    return apiRequest<Course>(
      API_ENDPOINTS.CREATOR.LESSON_BY_ID(courseId, moduleId, lessonId),
      { method: 'PATCH', body: payload }
    );
  }
  await mockDelay(100);

  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    updated = recalculateCourseMetrics({
      ...c,
      modules: c.modules.map((m) => {
        if (m.id !== moduleId) return m;
        return {
          ...m,
          lessons: m.lessons.map((l) =>
            l.id === lessonId
              ? {
                  ...l,
                  title: payload.title.trim(),
                  type: payload.type,
                  durationMinutes: Math.max(1, payload.durationMinutes),
                  summary: payload.summary.trim(),
                  videoDurationLabel:
                    payload.type === 'video'
                      ? payload.videoDurationLabel || `${payload.durationMinutes} min · HD`
                      : undefined,
                  videoChapters: payload.videoChapters,
                  articleSections: payload.articleSections,
                  slides: payload.slides,
                  fileMeta: payload.fileMeta,
                }
              : l
          ),
        };
      }),
    });
    return updated;
  });

  if (!updated) throw new Error('Leçon introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function deleteModuleLesson(
  courseId: string,
  moduleId: string,
  lessonId: string
): Promise<Course> {
  if (!USE_MOCKS) {
    return apiRequest<Course>(
      API_ENDPOINTS.CREATOR.LESSON_BY_ID(courseId, moduleId, lessonId),
      { method: 'DELETE' }
    );
  }
  await mockDelay(80);

  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    updated = recalculateCourseMetrics({
      ...c,
      modules: c.modules.map((m) =>
        m.id === moduleId
          ? { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) }
          : m
      ),
    });
    return updated;
  });

  if (!updated) throw new Error('Leçon introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function reorderModuleLesson(
  courseId: string,
  moduleId: string,
  lessonId: string,
  direction: 'up' | 'down'
): Promise<Course> {
  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    updated = recalculateCourseMetrics({
      ...c,
      modules: c.modules.map((m) => {
        if (m.id !== moduleId) return m;
        const idx = m.lessons.findIndex((l) => l.id === lessonId);
        if (idx === -1) return m;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= m.lessons.length) return m;
        const copy = [...m.lessons];
        const [moved] = copy.splice(idx, 1);
        copy.splice(targetIdx, 0, moved);
        return { ...m, lessons: copy };
      }),
    });
    return updated;
  });

  if (!updated) throw new Error('Leçon introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function addCourseSupport(
  courseId: string,
  payload: Omit<CourseSupport, 'id'>
): Promise<Course> {
  if (!USE_MOCKS) {
    return apiRequest<Course>(API_ENDPOINTS.CREATOR.COURSE_SUPPORTS(courseId), {
      method: 'POST',
      body: payload,
    });
  }
  await mockDelay(80);

  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    const support: CourseSupport = {
      id: `sup_${Date.now()}`,
      ...payload,
    };
    updated = {
      ...c,
      supports: [...c.supports, support],
    };
    return updated;
  });

  if (!updated) throw new Error('Cours introuvable.');
  saveStoredCourses(next);
  return updated;
}

export async function deleteCourseSupport(courseId: string, supportId: string): Promise<Course> {
  await mockDelay(60);
  const all = loadStoredCourses();
  let updated: Course | null = null;
  const next = all.map((c) => {
    if (c.id !== courseId) return c;
    updated = {
      ...c,
      supports: c.supports.filter((s) => s.id !== supportId),
    };
    return updated;
  });

  if (!updated) throw new Error('Cours introuvable.');
  saveStoredCourses(next);
  return updated;
}

/* -------------------------------------------------------------------------- */
/* 41. Live Sessions Management                                               */
/* -------------------------------------------------------------------------- */

export async function getCreatorLiveSessions(teacherId = 'tch_01'): Promise<LiveSession[]> {
  if (!USE_MOCKS) {
    return apiRequest<LiveSession[]>(API_ENDPOINTS.CREATOR.LIVE_SESSIONS, { method: 'GET' });
  }
  await mockDelay(90);
  return loadStoredLiveSessions().filter((s) => s.teacherId === teacherId);
}

export async function createLiveSession(
  payload: Omit<LiveSession, 'id' | 'registeredCount' | 'teacherId' | 'teacherName'>,
  teacher: TeacherIdentity
): Promise<LiveSession> {
  if (!USE_MOCKS) {
    return apiRequest<LiveSession>(API_ENDPOINTS.CREATOR.LIVE_SESSIONS, {
      method: 'POST',
      body: payload,
    });
  }
  await mockDelay(120);

  const created: LiveSession = {
    ...payload,
    id: `live_${Date.now()}`,
    registeredCount: 0,
    teacherId: teacher.id,
    teacherName: teacher.name,
  };
  const current = loadStoredLiveSessions();
  saveStoredLiveSessions([created, ...current]);
  return created;
}

export async function updateLiveSession(
  sessionId: string,
  payload: Partial<Omit<LiveSession, 'id' | 'teacherId' | 'teacherName'>>
): Promise<LiveSession> {
  if (!USE_MOCKS) {
    return apiRequest<LiveSession>(API_ENDPOINTS.CREATOR.LIVE_SESSION_BY_ID(sessionId), {
      method: 'PATCH',
      body: payload,
    });
  }
  await mockDelay(100);

  const current = loadStoredLiveSessions();
  let updated: LiveSession | null = null;
  const next = current.map((s) => {
    if (s.id !== sessionId) return s;
    updated = { ...s, ...payload };
    return updated;
  });
  if (!updated) throw new Error('Session live introuvable.');
  saveStoredLiveSessions(next);
  return updated;
}

export async function updateLiveSessionStatus(
  sessionId: string,
  status: LiveSessionStatus
): Promise<LiveSession> {
  return updateLiveSession(sessionId, { status });
}

export async function deleteLiveSession(sessionId: string): Promise<void> {
  if (!USE_MOCKS) {
    await apiRequest<void>(API_ENDPOINTS.CREATOR.LIVE_SESSION_BY_ID(sessionId), {
      method: 'DELETE',
    });
    return;
  }
  await mockDelay(80);
  const current = loadStoredLiveSessions();
  saveStoredLiveSessions(current.filter((s) => s.id !== sessionId));
}

/* -------------------------------------------------------------------------- */
/* 42. Student Questions Inbox                                                */
/* -------------------------------------------------------------------------- */

export async function getCreatorQuestions(teacherId = 'tch_01'): Promise<CreatorQuestionThread[]> {
  if (!USE_MOCKS) {
    return apiRequest<CreatorQuestionThread[]>(API_ENDPOINTS.CREATOR.QUESTIONS, { method: 'GET' });
  }
  await mockDelay(90);
  return getAllTeacherQuestions(teacherId);
}

export async function replyToStudentQuestion(
  questionId: string,
  content: string,
  teacher: TeacherIdentity
): Promise<NonNullable<CreatorQuestionThread['answer']>> {
  const trimmed = content.trim();
  if (trimmed.length < 4) {
    throw new Error('La réponse doit contenir au moins 4 caractères.');
  }

  if (!USE_MOCKS) {
    return apiRequest<NonNullable<CreatorQuestionThread['answer']>>(
      API_ENDPOINTS.CREATOR.QUESTION_REPLY(questionId),
      { method: 'POST', body: { content: trimmed } }
    );
  }
  await mockDelay(120);

  const answer = {
    responderName: teacher.name,
    responderRole: `Enseignant · ${teacher.specialty || 'Faculté partenaire'}`,
    content: trimmed,
    answeredAt: 'À l’instant',
  };
  saveStoredQuestionReply(questionId, answer);
  return answer;
}

/* -------------------------------------------------------------------------- */
/* 43. Book Publishing                                                        */
/* -------------------------------------------------------------------------- */

export async function getCreatorBooks(teacherId = 'tch_01'): Promise<BookPublication[]> {
  if (!USE_MOCKS) {
    return apiRequest<BookPublication[]>(API_ENDPOINTS.CREATOR.BOOKS, { method: 'GET' });
  }
  await mockDelay(90);
  return loadStoredBooks().filter((b) => b.teacherId === teacherId);
}

export async function createBookPublication(
  payload: Omit<BookPublication, 'id' | 'salesCount' | 'teacherId' | 'teacherName' | 'publishedAt'>,
  teacher: TeacherIdentity
): Promise<BookPublication> {
  if (!USE_MOCKS) {
    return apiRequest<BookPublication>(API_ENDPOINTS.CREATOR.BOOKS, {
      method: 'POST',
      body: payload,
    });
  }
  await mockDelay(120);

  const created: BookPublication = {
    ...payload,
    id: `book_${Date.now()}`,
    priceAmount: payload.isFree ? 0 : Math.max(0, payload.priceAmount),
    salesCount: 0,
    teacherId: teacher.id,
    teacherName: teacher.name,
    publishedAt: new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  };
  const current = loadStoredBooks();
  saveStoredBooks([created, ...current]);
  return created;
}

export async function updateBookPublication(
  bookId: string,
  payload: Partial<Omit<BookPublication, 'id' | 'teacherId' | 'teacherName'>>
): Promise<BookPublication> {
  if (!USE_MOCKS) {
    return apiRequest<BookPublication>(API_ENDPOINTS.CREATOR.BOOK_BY_ID(bookId), {
      method: 'PATCH',
      body: payload,
    });
  }
  await mockDelay(90);

  const current = loadStoredBooks();
  let updated: BookPublication | null = null;
  const next = current.map((b) => {
    if (b.id !== bookId) return b;
    updated = {
      ...b,
      ...payload,
      priceAmount:
        payload.isFree === true
          ? 0
          : payload.priceAmount !== undefined
            ? Math.max(0, payload.priceAmount)
            : b.priceAmount,
    };
    return updated;
  });
  if (!updated) throw new Error('Ouvrage introuvable.');
  saveStoredBooks(next);
  return updated;
}

export async function deleteBookPublication(bookId: string): Promise<void> {
  if (!USE_MOCKS) {
    await apiRequest<void>(API_ENDPOINTS.CREATOR.BOOK_BY_ID(bookId), { method: 'DELETE' });
    return;
  }
  await mockDelay(80);
  saveStoredBooks(loadStoredBooks().filter((b) => b.id !== bookId));
}

/* -------------------------------------------------------------------------- */
/* 44. Practical Trainings Publishing                                         */
/* -------------------------------------------------------------------------- */

export async function getCreatorPracticalTrainings(
  teacherId = 'tch_01'
): Promise<PracticalTraining[]> {
  if (!USE_MOCKS) {
    return apiRequest<PracticalTraining[]>(API_ENDPOINTS.CREATOR.PRACTICAL_TRAININGS, {
      method: 'GET',
    });
  }
  await mockDelay(90);
  return loadStoredPracticalTrainings().filter((p) => p.teacherId === teacherId);
}

export async function createPracticalTraining(
  payload: Omit<PracticalTraining, 'id' | 'seatsBooked' | 'teacherId' | 'teacherName'>,
  teacher: TeacherIdentity
): Promise<PracticalTraining> {
  if (!USE_MOCKS) {
    return apiRequest<PracticalTraining>(API_ENDPOINTS.CREATOR.PRACTICAL_TRAININGS, {
      method: 'POST',
      body: payload,
    });
  }
  await mockDelay(120);

  const created: PracticalTraining = {
    ...payload,
    id: `prac_${Date.now()}`,
    priceAmount: payload.isFree ? 0 : Math.max(0, payload.priceAmount),
    seatsBooked: 0,
    teacherId: teacher.id,
    teacherName: teacher.name,
  };
  const current = loadStoredPracticalTrainings();
  saveStoredPracticalTrainings([created, ...current]);
  return created;
}

export async function updatePracticalTraining(
  trainingId: string,
  payload: Partial<Omit<PracticalTraining, 'id' | 'teacherId' | 'teacherName'>>
): Promise<PracticalTraining> {
  if (!USE_MOCKS) {
    return apiRequest<PracticalTraining>(
      API_ENDPOINTS.CREATOR.PRACTICAL_TRAINING_BY_ID(trainingId),
      { method: 'PATCH', body: payload }
    );
  }
  await mockDelay(90);

  const current = loadStoredPracticalTrainings();
  let updated: PracticalTraining | null = null;
  const next = current.map((p) => {
    if (p.id !== trainingId) return p;
    updated = {
      ...p,
      ...payload,
      priceAmount:
        payload.isFree === true
          ? 0
          : payload.priceAmount !== undefined
            ? Math.max(0, payload.priceAmount)
            : p.priceAmount,
    };
    return updated;
  });
  if (!updated) throw new Error('Formation pratique introuvable.');
  saveStoredPracticalTrainings(next);
  return updated;
}

export async function deletePracticalTraining(trainingId: string): Promise<void> {
  if (!USE_MOCKS) {
    await apiRequest<void>(API_ENDPOINTS.CREATOR.PRACTICAL_TRAINING_BY_ID(trainingId), {
      method: 'DELETE',
    });
    return;
  }
  await mockDelay(80);
  saveStoredPracticalTrainings(
    loadStoredPracticalTrainings().filter((p) => p.id !== trainingId)
  );
}

/* -------------------------------------------------------------------------- */
/* 45. Professional Trainings Publishing                                      */
/* -------------------------------------------------------------------------- */

export async function getCreatorProfessionalTrainings(
  teacherId = 'tch_01'
): Promise<ProfessionalTraining[]> {
  if (!USE_MOCKS) {
    return apiRequest<ProfessionalTraining[]>(API_ENDPOINTS.CREATOR.PROFESSIONAL_TRAININGS, {
      method: 'GET',
    });
  }
  await mockDelay(90);
  return loadStoredProfessionalTrainings().filter((p) => p.teacherId === teacherId);
}

export async function createProfessionalTraining(
  payload: Omit<ProfessionalTraining, 'id' | 'enrolledCount' | 'teacherId' | 'teacherName'>,
  teacher: TeacherIdentity
): Promise<ProfessionalTraining> {
  if (!USE_MOCKS) {
    return apiRequest<ProfessionalTraining>(API_ENDPOINTS.CREATOR.PROFESSIONAL_TRAININGS, {
      method: 'POST',
      body: payload,
    });
  }
  await mockDelay(120);

  const created: ProfessionalTraining = {
    ...payload,
    id: `pro_${Date.now()}`,
    priceAmount: payload.isFree ? 0 : Math.max(0, payload.priceAmount),
    enrolledCount: 0,
    teacherId: teacher.id,
    teacherName: teacher.name,
  };
  const current = loadStoredProfessionalTrainings();
  saveStoredProfessionalTrainings([created, ...current]);
  return created;
}

export async function updateProfessionalTraining(
  trainingId: string,
  payload: Partial<Omit<ProfessionalTraining, 'id' | 'teacherId' | 'teacherName'>>
): Promise<ProfessionalTraining> {
  if (!USE_MOCKS) {
    return apiRequest<ProfessionalTraining>(
      API_ENDPOINTS.CREATOR.PROFESSIONAL_TRAINING_BY_ID(trainingId),
      { method: 'PATCH', body: payload }
    );
  }
  await mockDelay(90);

  const current = loadStoredProfessionalTrainings();
  let updated: ProfessionalTraining | null = null;
  const next = current.map((p) => {
    if (p.id !== trainingId) return p;
    updated = {
      ...p,
      ...payload,
      priceAmount:
        payload.isFree === true
          ? 0
          : payload.priceAmount !== undefined
            ? Math.max(0, payload.priceAmount)
            : p.priceAmount,
    };
    return updated;
  });
  if (!updated) throw new Error('Formation professionnelle introuvable.');
  saveStoredProfessionalTrainings(next);
  return updated;
}

export async function deleteProfessionalTraining(trainingId: string): Promise<void> {
  if (!USE_MOCKS) {
    await apiRequest<void>(API_ENDPOINTS.CREATOR.PROFESSIONAL_TRAINING_BY_ID(trainingId), {
      method: 'DELETE',
    });
    return;
  }
  await mockDelay(80);
  saveStoredProfessionalTrainings(
    loadStoredProfessionalTrainings().filter((p) => p.id !== trainingId)
  );
}

/* -------------------------------------------------------------------------- */
/* 46. QCM Creation Studio                                                    */
/* -------------------------------------------------------------------------- */

export async function getCreatorQuizzes(teacherId = 'tch_01'): Promise<Quiz[]> {
  if (!USE_MOCKS) {
    return apiRequest<Quiz[]>(API_ENDPOINTS.CREATOR.QUIZZES, { method: 'GET' });
  }
  await mockDelay(90);
  const all = loadStoredQuizzes();
  const mine = all.filter((q) => q.teacherId === teacherId);
  return mine.length > 0 ? mine : all;
}

export async function createCreatorQuiz(
  payload: QuizUpsertPayload,
  teacher: TeacherIdentity
): Promise<Quiz> {
  if (!USE_MOCKS) {
    return apiRequest<Quiz>(API_ENDPOINTS.CREATOR.QUIZZES, {
      method: 'POST',
      body: payload,
    });
  }
  await mockDelay(140);

  const quizId = `quiz_${Date.now()}`;
  const created: Quiz = {
    id: quizId,
    title: payload.title.trim(),
    specialty: payload.specialty.trim(),
    academicYear: payload.academicYear,
    courseId: payload.courseId || undefined,
    teacherId: teacher.id,
    description: payload.description.trim(),
    difficulty: payload.difficulty,
    estimatedMinutes: Math.max(2, payload.estimatedMinutes),
    questionsCount: payload.questions.length,
    questions: payload.questions.map((q, idx) => ({
      id: q.id || `q_${Date.now()}_${idx}`,
      quizId,
      order: idx + 1,
      clinicalContext: q.clinicalContext?.trim() || undefined,
      stem: q.stem.trim(),
      options: q.options,
      correctOptionId: q.correctOptionId,
      explanation: q.explanation.trim(),
    })),
  };

  const current = loadStoredQuizzes();
  saveStoredQuizzes([created, ...current]);
  return created;
}

export async function updateCreatorQuiz(
  quizId: string,
  payload: QuizUpsertPayload
): Promise<Quiz> {
  if (!USE_MOCKS) {
    return apiRequest<Quiz>(API_ENDPOINTS.CREATOR.QUIZ_BY_ID(quizId), {
      method: 'PATCH',
      body: payload,
    });
  }
  await mockDelay(120);

  const current = loadStoredQuizzes();
  let updated: Quiz | null = null;
  const next = current.map((q) => {
    if (q.id !== quizId) return q;
    updated = {
      ...q,
      title: payload.title.trim(),
      specialty: payload.specialty.trim(),
      academicYear: payload.academicYear,
      courseId: payload.courseId || undefined,
      description: payload.description.trim(),
      difficulty: payload.difficulty,
      estimatedMinutes: Math.max(2, payload.estimatedMinutes),
      questionsCount: payload.questions.length,
      questions: payload.questions.map((question, idx) => ({
        id: question.id || `q_${Date.now()}_${idx}`,
        quizId,
        order: idx + 1,
        clinicalContext: question.clinicalContext?.trim() || undefined,
        stem: question.stem.trim(),
        options: question.options,
        correctOptionId: question.correctOptionId,
        explanation: question.explanation.trim(),
      })),
    };
    return updated;
  });

  if (!updated) throw new Error('Série QCM introuvable.');
  saveStoredQuizzes(next);
  return updated;
}

export async function deleteCreatorQuiz(quizId: string): Promise<void> {
  if (!USE_MOCKS) {
    await apiRequest<void>(API_ENDPOINTS.CREATOR.QUIZ_BY_ID(quizId), { method: 'DELETE' });
    return;
  }
  await mockDelay(80);
  saveStoredQuizzes(loadStoredQuizzes().filter((q) => q.id !== quizId));
}

/* -------------------------------------------------------------------------- */
/* 47. Revenue Dashboard & Payouts                                            */
/* -------------------------------------------------------------------------- */

export async function getCreatorRevenue(): Promise<CreatorRevenueSummary> {
  if (!USE_MOCKS) {
    return apiRequest<CreatorRevenueSummary>(API_ENDPOINTS.CREATOR.REVENUE, { method: 'GET' });
  }
  await mockDelay(100);
  return computeRevenueSummary();
}

export async function requestCreatorPayout(
  amount: number,
  methodLabel = 'Virement SEPA · FR76 •••• 4829'
): Promise<PayoutRecord> {
  if (!USE_MOCKS) {
    return apiRequest<PayoutRecord>(API_ENDPOINTS.CREATOR.PAYOUTS, {
      method: 'POST',
      body: { amount, methodLabel },
    });
  }
  await mockDelay(160);

  const summary = computeRevenueSummary();
  if (amount <= 0 || amount > summary.availableBalance) {
    throw new Error('Le montant demandé dépasse votre solde disponible.');
  }

  const state = loadStoredRevenueState();
  const payout: PayoutRecord = {
    id: `pay_${Date.now()}`,
    requestedAt: new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    amount: Math.round(amount * 100) / 100,
    methodLabel,
    reference: `VIR-MHQ-${Date.now().toString().slice(-6)}`,
    status: 'processing',
  };

  saveStoredRevenueState({
    ...state,
    payouts: [payout, ...state.payouts],
  });

  return payout;
}

export async function togglePublicationStatus(
  kind: 'course' | 'book' | 'practical' | 'professional',
  id: string,
  status: PublicationStatus
): Promise<void> {
  if (kind === 'course') {
    await updateCreatorCourse(id, { publishStatus: status });
  } else if (kind === 'book') {
    await updateBookPublication(id, { status });
  } else if (kind === 'practical') {
    await updatePracticalTraining(id, { status });
  } else {
    await updateProfessionalTraining(id, { status });
  }
}
