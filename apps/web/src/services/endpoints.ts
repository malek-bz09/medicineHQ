/**
 * Centralized REST API Endpoints
 * All paths are relative to BASE_URL (/api)
 */
export const API_ENDPOINTS = {
  AUTH: {
    SIGN_UP: '/auth/sign-up/email',
    SIGN_IN: '/auth/sign-in/email',
    VERIFY_EMAIL: '/auth/verify-email',
    RESEND_VERIFICATION: '/auth/send-verification-email',
    FORGOT_PASSWORD: '/auth/request-password-reset',
    RESET_PASSWORD: '/auth/reset-password',
    ME: '/auth/get-session',
    SIGN_OUT: '/auth/sign-out',
  },
  CATALOG: {
    FIELDS: '/fields',
    COURSES: '/courses',
    COURSE_BY_SLUG: (slug: string) => `/courses/${slug}`,
    TEACHER_BY_ID: (id: string) => `/teachers/${id}`,
  },
  ONBOARDING: {
    PROFILE: '/me/onboarding',
    UPLOAD_DOCUMENT: '/uploads',
  },
  LANDING: {
    CATEGORIES: '/fields',
    OPPORTUNITIES: '/opportunities',
    TESTIMONIALS: '/public/testimonials',
    TEACHERS: '/public/teachers',
  },
  CREATOR: {
    OVERVIEW: '/teacher/overview',
    COURSES: '/teacher/courses',
    COURSE_BY_ID: (courseId: string) => `/teacher/courses/${courseId}`,
    COURSE_MODULES: (courseId: string) => `/teacher/courses/${courseId}/modules`,
    MODULE_BY_ID: (courseId: string, moduleId: string) =>
      `/teacher/courses/${courseId}/modules/${moduleId}`,
    MODULE_LESSONS: (courseId: string, moduleId: string) =>
      `/teacher/courses/${courseId}/modules/${moduleId}/lessons`,
    LESSON_BY_ID: (courseId: string, moduleId: string, lessonId: string) =>
      `/teacher/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`,
    COURSE_SUPPORTS: (courseId: string) => `/teacher/courses/${courseId}/supports`,
    LIVE_SESSIONS: '/teacher/live-sessions',
    LIVE_SESSION_BY_ID: (sessionId: string) => `/teacher/live-sessions/${sessionId}`,
    QUESTIONS: '/teacher/questions',
    QUESTION_REPLY: (questionId: string) => `/teacher/questions/${questionId}/reply`,
    BOOKS: '/teacher/books',
    BOOK_BY_ID: (bookId: string) => `/teacher/books/${bookId}`,
    PRACTICAL_TRAININGS: '/teacher/practical-trainings',
    PRACTICAL_TRAINING_BY_ID: (trainingId: string) =>
      `/teacher/practical-trainings/${trainingId}`,
    PROFESSIONAL_TRAININGS: '/teacher/professional-trainings',
    PROFESSIONAL_TRAINING_BY_ID: (trainingId: string) =>
      `/teacher/professional-trainings/${trainingId}`,
    QUIZZES: '/teacher/quizzes',
    QUIZ_BY_ID: (quizId: string) => `/teacher/quizzes/${quizId}`,
    REVENUE: '/teacher/revenue',
    PAYOUTS: '/teacher/revenue/payouts',
  },
} as const;
