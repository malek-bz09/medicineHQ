import { apiRequest, USE_MOCKS } from '@/services/apiClient';
import { API_ENDPOINTS } from '@/services/endpoints';
import {
  UPLOAD_RULES,
  type CreateUploadResponse,
  type Field,
  type TeacherCourseDetail,
  type TeacherCourseList,
} from '@mhq/contracts';
import {
  loadQuizAttemptHistory,
  loadStoredBooks,
  loadStoredCourseQuestions,
  loadStoredCourses,
  loadStoredEnrollments,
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
import { mapApiCourse } from './courseMappers';
import type {
  BookPublication,
  Course,
  CourseCompletionStat,
  CourseSupport,
  CourseUpsertPayload,
  CreatorCourseReviewSummary,
  CreatorOverviewAnalytics,
  CreatorOverviewData,
  CreatorQuestionThread,
  CreatorRevenueSummary,
  Enrollment,
  Lesson,
  LessonRetentionPoint,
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
  QuizAttemptHistoryEntry,
  QuizAttemptTimelinePoint,
  QuizPerformanceStat,
  QuizUpsertPayload,
  RatingBucketStat,
} from './types';

export interface TeacherIdentity {
  id: string;
  name: string;
  title?: string;
  institution?: string;
  avatarUrl?: string;
  specialty?: string;
}

const COURSE_COVER_RULE = UPLOAD_RULES.cover;
const COURSE_COVER_TYPES = new Set(Object.keys(COURSE_COVER_RULE.contentTypes));
const LESSON_UPLOADS = {
  video: UPLOAD_RULES.lesson_video,
  slides: UPLOAD_RULES.lesson_file_slides,
  file: UPLOAD_RULES.lesson_file,
} as const;

export async function uploadCourseLessonFile(
  file: File,
  courseId: string,
  lessonType: 'video' | 'slides' | 'file'
): Promise<string> {
  const rule = LESSON_UPLOADS[lessonType];
  if (!Object.hasOwn(rule.contentTypes, file.type)) {
    throw new Error(
      lessonType === 'video'
        ? 'Choisissez une vidéo MP4.'
        : lessonType === 'slides'
          ? 'Choisissez un diaporama PDF.'
          : 'Choisissez un fichier pris en charge.'
    );
  }
  if (file.size === 0 || file.size > rule.maxBytes) {
    throw new Error(
      `Le fichier dépasse la limite de ${Math.floor(rule.maxBytes / (1024 * 1024))} Mo.`
    );
  }
  if (USE_MOCKS) {
    throw new Error('Désactivez le mode démonstration pour téléverser ce fichier.');
  }

  const upload = await apiRequest<CreateUploadResponse>(API_ENDPOINTS.UPLOADS, {
    method: 'POST',
    body: {
      purpose:
        lessonType === 'video'
          ? 'lesson_video'
          : lessonType === 'slides'
            ? 'lesson_file_slides'
            : 'lesson_file',
      courseId,
      contentType: file.type,
      size: file.size,
    },
  });
  const response = await fetch(upload.url, {
    method: upload.method,
    headers: upload.headers,
    body: file,
  });
  if (!response.ok) {
    throw new Error(response.statusText || 'Échec du téléversement du fichier de cours.');
  }
  return upload.key;
}

async function getTeacherFields(): Promise<Field[]> {
  return apiRequest<Field[]>(API_ENDPOINTS.CATALOG.FIELDS);
}

async function getTeacherCourse(
  courseId: string,
  teacher?: TeacherIdentity,
  fields?: Field[]
): Promise<Course> {
  const [detail, courseFields] = await Promise.all([
    apiRequest<TeacherCourseDetail>(API_ENDPOINTS.CREATOR.COURSE_BY_ID(courseId)),
    fields ? Promise.resolve(fields) : getTeacherFields(),
  ]);
  return mapApiCourse(detail, courseFields, teacher);
}

export async function uploadCourseCover(file: File, courseId: string): Promise<string> {
  if (!COURSE_COVER_TYPES.has(file.type)) {
    throw new Error('Choisissez une image JPEG, PNG ou WebP.');
  }
  if (file.size === 0 || file.size > COURSE_COVER_RULE.maxBytes) {
    throw new Error('La couverture doit peser 2 Mo maximum.');
  }

  if (USE_MOCKS) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Impossible de lire le fichier de couverture.'));
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          reject(new Error('Impossible de lire le fichier de couverture.'));
          return;
        }
        resolve(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  if (!process.env.NEXT_PUBLIC_ASSET_BASE_URL?.trim()) {
    throw new Error('Configurez NEXT_PUBLIC_ASSET_BASE_URL pour publier les couvertures.');
  }

  const upload = await apiRequest<CreateUploadResponse>(API_ENDPOINTS.UPLOADS, {
    method: 'POST',
    body: {
      purpose: 'cover',
      courseId,
      contentType: file.type,
      size: file.size,
    },
  });
  const response = await fetch(upload.url, {
    method: upload.method,
    headers: upload.headers,
    body: file,
  });
  if (!response.ok) {
    throw new Error(response.statusText || 'Échec du téléversement de la couverture.');
  }
  return upload.key;
}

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
/* 37. Creator Overview & Real Analytics Computation                          */
/* -------------------------------------------------------------------------- */

export function computeCreatorAnalytics(
  teacherCourses: Course[],
  quizzes: Quiz[],
  enrollments: Enrollment[],
  attemptHistory: QuizAttemptHistoryEntry[]
): CreatorOverviewAnalytics {
  // 1. Course completion & lesson drop-off analysis
  const allEnrollmentPercentages: number[] = [];
  let totalCompletedEnrollments = 0;
  let pendingEnrollmentsCount = 0;
  let totalLessonsCompletedCount = 0;
  let totalLessonsExpectedCount = 0;

  const courseStats: CourseCompletionStat[] = teacherCourses
    .map((course) => {
      const courseEnrollments = enrollments.filter((e) => e.courseId === course.id);
      pendingEnrollmentsCount += courseEnrollments.filter(
        (e) => e.status === 'pending_admin_approval'
      ).length;

      const activeEnrollments = courseEnrollments.filter(
        (e) => e.status === 'access_granted'
      );
      const orderedLessons = course.modules
        .slice()
        .sort((a, b) => a.order - b.order)
        .flatMap((mod) => mod.lessons.slice().sort((a, b) => a.order - b.order));
      const lessonsCount = orderedLessons.length || course.lessonsCount;
      const totalCourseDuration = orderedLessons.reduce(
        (sum, lesson) => sum + Math.max(1, lesson.durationMinutes || 1),
        0
      );

      let elapsedDuration = 0;
      const baseRetentionSeries: LessonRetentionPoint[] = orderedLessons.map((lesson, idx) => {
        elapsedDuration += Math.max(1, lesson.durationMinutes || 1);
        const cumulativeProgramPercent =
          totalCourseDuration > 0
            ? Math.round((elapsedDuration / totalCourseDuration) * 100)
            : Math.round(((idx + 1) / Math.max(1, orderedLessons.length)) * 100);

        if (activeEnrollments.length === 0) {
          return {
            lessonId: lesson.id,
            order: idx + 1,
            title: lesson.title,
            retentionPercent: 0,
            cumulativeProgramPercent,
            durationMinutes: lesson.durationMinutes,
          };
        }

        const completedLessonUsers = activeEnrollments.filter((e) =>
          e.completedLessonIds.includes(lesson.id)
        ).length;
        return {
          lessonId: lesson.id,
          order: idx + 1,
          title: lesson.title,
          retentionPercent: Math.round((completedLessonUsers / activeEnrollments.length) * 100),
          cumulativeProgramPercent,
          durationMinutes: lesson.durationMinutes,
        };
      });

      if (activeEnrollments.length === 0) {
        return {
          courseId: course.id,
          courseTitle: course.title,
          enrolledCount: 0,
          completedCount: 0,
          lessonsCount,
          completionRatePercent: null,
          dropOffLessonTitle: null,
          dropOffLessonOrder: null,
          dropOffRetentionPercent: null,
          lessonRetentionSeries: baseRetentionSeries,
        };
      }

      const coursePercentages = activeEnrollments.map((enrollment) => {
        if (orderedLessons.length > 0) {
          const completedSet = new Set(enrollment.completedLessonIds);
          const doneCount = orderedLessons.filter((lesson) => completedSet.has(lesson.id)).length;
          totalLessonsCompletedCount += doneCount;
          totalLessonsExpectedCount += orderedLessons.length;
          return Math.round((doneCount / orderedLessons.length) * 100);
        }
        return Math.max(0, Math.min(100, Math.round(enrollment.progressPercent)));
      });

      coursePercentages.forEach((pct) => allEnrollmentPercentages.push(pct));
      const completedCount = coursePercentages.filter((pct) => pct >= 100).length;
      totalCompletedEnrollments += completedCount;

      const completionRatePercent = Math.round(
        coursePercentages.reduce((sum, pct) => sum + pct, 0) / coursePercentages.length
      );

      let dropOffLessonTitle: string | null = null;
      let dropOffLessonOrder: number | null = null;
      let dropOffRetentionPercent: number | null = null;

      if (baseRetentionSeries.length > 0) {
        let maxDrop = 0;
        let dropIdx = -1;
        baseRetentionSeries.forEach((point, idx) => {
          const previousRetention =
            idx === 0 ? 100 : baseRetentionSeries[idx - 1].retentionPercent;
          const drop = previousRetention - point.retentionPercent;
          if (drop > maxDrop) {
            maxDrop = drop;
            dropIdx = idx;
          }
        });

        if (dropIdx >= 0) {
          dropOffLessonTitle = baseRetentionSeries[dropIdx].title;
          dropOffLessonOrder = baseRetentionSeries[dropIdx].order;
          dropOffRetentionPercent = baseRetentionSeries[dropIdx].retentionPercent;
        }
      }

      return {
        courseId: course.id,
        courseTitle: course.title,
        enrolledCount: activeEnrollments.length,
        completedCount,
        lessonsCount,
        completionRatePercent,
        dropOffLessonTitle,
        dropOffLessonOrder,
        dropOffRetentionPercent,
        lessonRetentionSeries: baseRetentionSeries,
      };
    })
    .sort((a, b) => b.enrolledCount - a.enrolledCount);

  const averageCompletionPercent =
    allEnrollmentPercentages.length > 0
      ? Math.round(
          allEnrollmentPercentages.reduce((sum, pct) => sum + pct, 0) /
            allEnrollmentPercentages.length
        )
      : null;

  // 2. QCM scores, retake rates & chronological attempt timeline
  const quizById = new Map<string, Quiz>();
  quizzes.forEach((quiz) => quizById.set(quiz.id, quiz));

  const historyByQuiz = new Map<string, QuizAttemptHistoryEntry[]>();
  attemptHistory.forEach((entry) => {
    const existing = historyByQuiz.get(entry.quizId) ?? [];
    existing.push(entry);
    historyByQuiz.set(entry.quizId, existing);
  });

  let totalQuizAttemptsCount = 0;
  let totalQuizRetakesCount = 0;
  let totalQuizScoreSum = 0;
  let retakenQuizzesCount = 0;

  const collectedTeacherAttempts: QuizAttemptHistoryEntry[] = [];

  const quizItems: QuizPerformanceStat[] = quizzes
    .map((quiz) => {
      let entries = historyByQuiz.get(quiz.id) ?? [];
      if (entries.length === 0 && quiz.lastAttempt) {
        entries = [
          {
            id: `last_${quiz.id}`,
            quizId: quiz.id,
            studentId: 'current_student',
            ...quiz.lastAttempt,
          },
        ];
      }

      entries.forEach((entry) => collectedTeacherAttempts.push(entry));

      const attemptsByStudent = new Map<string, number>();
      entries.forEach((entry) => {
        const key = entry.studentId ?? 'current_student';
        attemptsByStudent.set(key, (attemptsByStudent.get(key) ?? 0) + 1);
      });

      let retakesCount = 0;
      attemptsByStudent.forEach((count) => {
        if (count > 1) retakesCount += count - 1;
      });

      const attemptsCount = entries.length;
      const scoreSum = entries.reduce((sum, entry) => sum + entry.percentage, 0);
      totalQuizAttemptsCount += attemptsCount;
      totalQuizRetakesCount += retakesCount;
      totalQuizScoreSum += scoreSum;
      if (retakesCount > 0) retakenQuizzesCount += 1;

      return {
        quizId: quiz.id,
        title: quiz.title,
        specialty: quiz.specialty,
        attemptsCount,
        retakesCount,
        averageScorePercent:
          attemptsCount > 0 ? Math.round(scoreSum / attemptsCount) : null,
        retakeRatePercent:
          attemptsCount > 0 ? Math.round((retakesCount / attemptsCount) * 100) : null,
      };
    })
    .sort((a, b) => {
      if ((b.attemptsCount > 0 ? 1 : 0) !== (a.attemptsCount > 0 ? 1 : 0)) {
        return b.attemptsCount > 0 ? 1 : -1;
      }
      if ((b.retakeRatePercent ?? -1) !== (a.retakeRatePercent ?? -1)) {
        return (b.retakeRatePercent ?? -1) - (a.retakeRatePercent ?? -1);
      }
      return (a.averageScorePercent ?? 101) - (b.averageScorePercent ?? 101);
    });

  const chronologicalAttempts = collectedTeacherAttempts
    .slice()
    .sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime());

  const seenByStudentQuiz = new Map<string, number>();
  let runningAttempts = 0;
  let runningRetakes = 0;

  const timeline: QuizAttemptTimelinePoint[] = chronologicalAttempts
    .slice(-8)
    .map((entry, idx) => {
      const key = `${entry.quizId}:${entry.studentId ?? 'current_student'}`;
      const priorCount = seenByStudentQuiz.get(key) ?? 0;
      seenByStudentQuiz.set(key, priorCount + 1);
      runningAttempts += 1;
      if (priorCount >= 1) runningRetakes += 1;

      const retakeRatePercent = Math.round((runningRetakes / runningAttempts) * 100);
      const quizTitle = quizById.get(entry.quizId)?.title ?? 'QCM';

      return {
        id: entry.id,
        label: `Essai ${idx + 1}`,
        quizTitle,
        scorePercent: entry.percentage,
        retakeRatePercent,
        completedAt: entry.completedAt,
      };
    });

  // 3. Course ratings & student satisfaction reviews
  const allReviews: CreatorCourseReviewSummary[] = [];
  let ratedCoursesCount = 0;

  teacherCourses.forEach((course) => {
    const courseReviews = course.reviews ?? [];
    if (courseReviews.length > 0 && (course.reviewsEnabled || courseReviews.length > 0)) {
      ratedCoursesCount += 1;
      courseReviews.forEach((review) => {
        allReviews.push({
          id: review.id,
          courseId: course.id,
          courseTitle: course.title,
          studentName: review.studentName,
          studentYear: review.studentYear,
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt,
        });
      });
    }
  });

  const totalReviewsCount = allReviews.length;
  const averageRating =
    totalReviewsCount > 0
      ? Number(
          (
            allReviews.reduce((sum, review) => sum + review.rating, 0) / totalReviewsCount
          ).toFixed(1)
        )
      : null;
  const positiveSharePercent =
    totalReviewsCount > 0
      ? Math.round(
          (allReviews.filter((review) => review.rating >= 4).length / totalReviewsCount) * 100
        )
      : null;

  const fiveStarCount = allReviews.filter((r) => r.rating >= 5).length;
  const fourStarCount = allReviews.filter((r) => r.rating === 4).length;
  const lowStarCount = allReviews.filter((r) => r.rating <= 3).length;

  const breakdown: RatingBucketStat[] = [
    {
      label: '5 étoiles',
      count: fiveStarCount,
      percent: totalReviewsCount > 0 ? Math.round((fiveStarCount / totalReviewsCount) * 100) : 0,
    },
    {
      label: '4 étoiles',
      count: fourStarCount,
      percent: totalReviewsCount > 0 ? Math.round((fourStarCount / totalReviewsCount) * 100) : 0,
    },
    {
      label: '≤ 3 étoiles',
      count: lowStarCount,
      percent: totalReviewsCount > 0 ? Math.round((lowStarCount / totalReviewsCount) * 100) : 0,
    },
  ];

  return {
    completion: {
      activeEnrollmentsCount: allEnrollmentPercentages.length,
      completedCount: totalCompletedEnrollments,
      pendingEnrollmentsCount,
      totalLessonsCompletedCount,
      totalLessonsExpectedCount,
      averageCompletionPercent,
      courses: courseStats,
    },
    quizzes: {
      totalAttemptsCount: totalQuizAttemptsCount,
      retakesCount: totalQuizRetakesCount,
      averageScorePercent:
        totalQuizAttemptsCount > 0
          ? Math.round(totalQuizScoreSum / totalQuizAttemptsCount)
          : null,
      retakeRatePercent:
        totalQuizAttemptsCount > 0
          ? Math.round((totalQuizRetakesCount / totalQuizAttemptsCount) * 100)
          : null,
      retakenQuizzesCount,
      items: quizItems,
      timeline,
    },
    satisfaction: {
      averageRating,
      totalReviewsCount,
      positiveSharePercent,
      ratedCoursesCount,
      breakdown,
      recentReviews: allReviews.slice(0, 3),
    },
  };
}

export async function getCreatorOverview(teacherId = 'tch_01'): Promise<CreatorOverviewData> {
  if (!USE_MOCKS) {
    return apiRequest<CreatorOverviewData>(API_ENDPOINTS.CREATOR.OVERVIEW, { method: 'GET' });
  }
  await mockDelay(120);

  const teacherCourses = getTeacherOwnedCourses(loadStoredCourses(), teacherId);
  const teacherCourseIds = new Set(teacherCourses.map((c) => c.id));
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
    (q) => q.teacherId === teacherId || (q.courseId ? teacherCourseIds.has(q.courseId) : false)
  );
  const revenue = computeRevenueSummary();
  const enrollments = loadStoredEnrollments();
  const attemptHistory = loadQuizAttemptHistory();
  const analytics = computeCreatorAnalytics(
    teacherCourses,
    quizzes,
    enrollments,
    attemptHistory
  );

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
    analytics,
  };
}

export async function submitCreatorCourse(courseId: string): Promise<Course> {
  if (!USE_MOCKS) {
    const [submitted, fields] = await Promise.all([
      apiRequest<TeacherCourseDetail>(API_ENDPOINTS.CREATOR.COURSE_SUBMIT(courseId), {
        method: 'POST',
      }),
      getTeacherFields(),
    ]);
    return mapApiCourse(submitted, fields);
  }
  return updateCreatorCourse(courseId, { publishStatus: 'published' });
}

/* -------------------------------------------------------------------------- */
/* 38, 39, 40. Courses, Modules, Lessons & Supports                           */
/* -------------------------------------------------------------------------- */

function findTeacherField(fields: Field[], value: string): Field | undefined {
  const normalized = value.trim().toLocaleLowerCase();
  return fields.find(
    (field) =>
      field.nameFr.toLocaleLowerCase() === normalized ||
      field.nameAr.toLocaleLowerCase() === normalized ||
      field.slug.toLocaleLowerCase() === normalized
  );
}

function parseCourseAcademicYear(value: string): number | null {
  const match = value.match(/\((\d+)(?:e|re|ème)\s+année\)/i);
  if (match) return Number(match[1]);
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric >= 1 && numeric <= 7 ? numeric : null;
}

export async function getCreatorCourses(
  teacherId = 'tch_01',
  teacher?: TeacherIdentity
): Promise<Course[]> {
  if (!USE_MOCKS) {
    const [courseList, fields] = await Promise.all([
      apiRequest<TeacherCourseList>(API_ENDPOINTS.CREATOR.COURSES, { method: 'GET' }),
      getTeacherFields(),
    ]);
    const teacherIdentity = teacher ?? { id: teacherId, name: '' };
    return Promise.all(
      courseList.map(async (course) => {
        const detail = await apiRequest<TeacherCourseDetail>(
          API_ENDPOINTS.CREATOR.COURSE_BY_ID(course.id),
          { method: 'GET' }
        );
        return mapApiCourse(detail, fields, teacherIdentity);
      })
    );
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
    const fields = await getTeacherFields();
    const field = findTeacherField(fields, payload.specialty) ??
      findTeacherField(fields, payload.academicModule);
    if (!field) {
      throw new Error('La spécialité choisie ne correspond à aucun domaine du catalogue.');
    }
    const academicYear = parseCourseAcademicYear(payload.academicYear);
    const priceDzd = payload.isFree ? 0 : Math.round(payload.priceAmount);
    if (payload.courseType === 'practical' && (academicYear === null || priceDzd <= 0)) {
      throw new Error('Un cours pratique doit préciser une année et un tarif positif.');
    }
    const created = await apiRequest<TeacherCourseDetail>(API_ENDPOINTS.CREATOR.COURSES, {
      method: 'POST',
      body: {
        title: payload.title.trim(),
        description: [payload.subtitle.trim(), payload.description.trim()]
          .filter((part, index, parts) => Boolean(part) && parts.indexOf(part) === index)
          .join('\n\n'),
        objectives: payload.objectives,
        fieldId: field.id,
        format: 'mixed',
        category: payload.courseType,
        academicYear,
        priceDzd,
      },
    });
    return mapApiCourse(created, fields, teacher);
  }
  await mockDelay(160);

  const id = `crs_${Date.now()}`;
  const newCourse: Course = recalculateCourseMetrics({
    id,
    slug: slugify(payload.title) || id,
    title: payload.title.trim(),
    subtitle: payload.subtitle.trim(),
    description: payload.description.trim(),
    objectives: payload.objectives.filter((o) => o.trim().length > 0),
    coverUrl: payload.coverUrl?.trim() || '',
    academicModule: payload.academicModule.trim(),
    specialty: payload.specialty.trim(),
    courseType: payload.courseType,
    academicYear: payload.academicYear,
    uploadedByRole: 'teacher',
    teacherId: teacher.id,
    teacherName: teacher.name,
    teacherTitle: teacher.title || '',
    teacherInstitution: teacher.institution || '',
    teacherAvatarUrl: teacher.avatarUrl || '',
    isFree: payload.isFree,
    priceAmount: payload.isFree ? 0 : Math.max(0, payload.priceAmount),
    currency: '€',
    durationMinutes: 0,
    modulesCount: 0,
    lessonsCount: 0,
    qcmCount: 0,
    publishStatus: payload.publishStatus ?? 'published',
    enrolledStudentsCount: 0,
    modules: [],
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
    const fields = await getTeacherFields();
    const requestBody: Record<string, unknown> = {};
    if (payload.title !== undefined) requestBody.title = payload.title.trim();
    if (payload.subtitle !== undefined || payload.description !== undefined) {
      const current =
        payload.subtitle === undefined || payload.description === undefined
          ? await getTeacherCourse(courseId, undefined, fields)
          : undefined;
      requestBody.description = [
        payload.subtitle ?? current?.subtitle,
        payload.description ?? current?.description,
      ]
        .map((part) => part?.trim())
        .filter((part, index, parts) => Boolean(part) && parts.indexOf(part) === index)
        .join('\n\n');
    }
    if (payload.objectives !== undefined) requestBody.objectives = payload.objectives;
    if (payload.courseType !== undefined) requestBody.category = payload.courseType;
    if (payload.academicYear !== undefined) {
      requestBody.academicYear = parseCourseAcademicYear(payload.academicYear);
    }
    if (payload.isFree !== undefined || payload.priceAmount !== undefined) {
      requestBody.priceDzd = payload.isFree
        ? 0
        : Math.round(payload.priceAmount ?? 0);
    }
    if (payload.specialty !== undefined || payload.academicModule !== undefined) {
      const field = findTeacherField(
        fields,
        payload.specialty ?? payload.academicModule ?? ''
      );
      if (!field) throw new Error('La spécialité choisie ne correspond à aucun domaine.');
      requestBody.fieldId = field.id;
    }
    if (payload.coverUrl !== undefined) {
      if (payload.coverUrl.startsWith('covers/')) {
        requestBody.coverKey = payload.coverUrl;
      } else if (!payload.coverUrl.trim()) {
        requestBody.coverKey = null;
      }
    }
    if (Object.keys(requestBody).length === 0) {
      throw new Error('Aucune modification de cours à enregistrer.');
    }
    await apiRequest<TeacherCourseDetail>(
      API_ENDPOINTS.CREATOR.COURSE_BY_ID(courseId),
      { method: 'PATCH', body: requestBody }
    );
    return getTeacherCourse(courseId, undefined, fields);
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
      coverUrl: payload.coverUrl !== undefined ? payload.coverUrl.trim() : c.coverUrl,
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
    await apiRequest(API_ENDPOINTS.CREATOR.COURSE_MODULES(courseId), {
      method: 'POST',
      body: payload,
    });
    return getTeacherCourse(courseId);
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
    await apiRequest(API_ENDPOINTS.CREATOR.MODULE_BY_ID(courseId, moduleId), {
      method: 'PATCH',
      body: payload,
    });
    return getTeacherCourse(courseId);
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
    await apiRequest<void>(API_ENDPOINTS.CREATOR.MODULE_BY_ID(courseId, moduleId), {
      method: 'DELETE',
    });
    return getTeacherCourse(courseId);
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
  if (!USE_MOCKS) {
    const course = await getTeacherCourse(courseId);
    const from = course.modules.findIndex((module) => module.id === moduleId);
    const to = direction === 'up' ? from - 1 : from + 1;
    if (from < 0) throw new Error('Module introuvable.');
    if (to < 0 || to >= course.modules.length) return course;
    const modules = [...course.modules];
    const [moved] = modules.splice(from, 1);
    modules.splice(to, 0, moved);
    await apiRequest(API_ENDPOINTS.CREATOR.COURSE_ORDER(courseId), {
      method: 'PUT',
      body: {
        modules: modules.map((module) => ({
          id: module.id,
          lessonIds: module.lessons.map((lesson) => lesson.id),
        })),
      },
    });
    return getTeacherCourse(courseId);
  }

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

function teacherLessonPayload(
  payload: LessonUpsertPayload,
  includeType: boolean
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    title: payload.title.trim(),
    description: payload.summary.trim() || null,
  };
  if (includeType) body.type = payload.type;

  if (payload.fileKey !== undefined) body.fileKey = payload.fileKey;
  switch (payload.type) {
    case 'video':
      body.durationSec = Math.max(0, Math.round(payload.durationMinutes * 60));
      break;
    case 'article': {
      const articleBody = payload.articleSections
        ?.flatMap((section) => [
          `## ${section.heading}`,
          ...section.paragraphs,
          ...(section.clinicalPearl ? [`Point clinique : ${section.clinicalPearl}`] : []),
        ])
        .join('\n\n');
      body.articleBody = articleBody || payload.summary.trim();
      break;
    }
    case 'slides':
    case 'file':
      break;
    default:
      throw new Error(`Le format « ${payload.type} » n’est pas pris en charge par cet éditeur.`);
  }
  return body;
}

export async function addModuleLesson(
  courseId: string,
  moduleId: string,
  payload: LessonUpsertPayload
): Promise<Course> {
  if (!USE_MOCKS) {
    await apiRequest(API_ENDPOINTS.CREATOR.MODULE_LESSONS(courseId, moduleId), {
      method: 'POST',
      body: teacherLessonPayload(payload, true),
    });
    return getTeacherCourse(courseId);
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
    await apiRequest(
      API_ENDPOINTS.CREATOR.LESSON_BY_ID(courseId, moduleId, lessonId),
      { method: 'PATCH', body: teacherLessonPayload(payload, false) }
    );
    return getTeacherCourse(courseId);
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
    await apiRequest<void>(
      API_ENDPOINTS.CREATOR.LESSON_BY_ID(courseId, moduleId, lessonId),
      { method: 'DELETE' }
    );
    return getTeacherCourse(courseId);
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
  if (!USE_MOCKS) {
    const course = await getTeacherCourse(courseId);
    const courseModule = course.modules.find((item) => item.id === moduleId);
    if (!courseModule) throw new Error('Module introuvable.');
    const from = courseModule.lessons.findIndex((lesson) => lesson.id === lessonId);
    if (from < 0) throw new Error('Leçon introuvable.');
    const to = direction === 'up' ? from - 1 : from + 1;
    if (to < 0 || to >= courseModule.lessons.length) return course;
    const lessons = [...courseModule.lessons];
    const [moved] = lessons.splice(from, 1);
    lessons.splice(to, 0, moved);
    await apiRequest(API_ENDPOINTS.CREATOR.COURSE_ORDER(courseId), {
      method: 'PUT',
      body: {
        modules: course.modules.map((item) => ({
          id: item.id,
          lessonIds: (item.id === moduleId ? lessons : item.lessons).map(
            (lesson) => lesson.id
          ),
        })),
      },
    });
    return getTeacherCourse(courseId);
  }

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
    estimatedMinutes: Math.max(1, payload.timeLimitMinutes || payload.estimatedMinutes),
    timeLimitMinutes: Math.max(1, payload.timeLimitMinutes || payload.estimatedMinutes),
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
      estimatedMinutes: Math.max(1, payload.timeLimitMinutes || payload.estimatedMinutes),
      timeLimitMinutes: Math.max(1, payload.timeLimitMinutes || payload.estimatedMinutes),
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
