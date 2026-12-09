/** Every TanStack Query key lives here (spec §9). */
export const queryKeys = {
  me: ['me'] as const,
  fields: ['fields'] as const,
  universities: ['universities'] as const,
  majors: ['majors'] as const,
  opportunityLabels: ['opportunity-labels'] as const,
  qcms: (filters?: Record<string, unknown>) => ['qcms', filters] as const,
  courses: (filters?: Record<string, unknown>) => ['courses', filters] as const,
  course: (slug: string) => ['courses', slug] as const,
  teacher: (id: string) => ['teachers', id] as const,
  enrollments: ['me', 'enrollments'] as const,
  continueLearning: ['me', 'continue'] as const,
  lesson: (id: string) => ['lessons', id] as const,
  qcmAttempts: (lessonId: string) => ['lessons', lessonId, 'qcm-attempts'] as const,
  qcmCourseLink: (courseId: string) => ['me', 'enrollments', 'course-link', courseId] as const,
  teacherCourses: ['teacher', 'courses'] as const,
  teacherCourse: (id: string) => ['teacher', 'courses', id] as const,
  opportunities: (filters?: Record<string, unknown>) => ['opportunities', filters] as const,
  myOpportunities: ['me', 'opportunities'] as const,
  admin: {
    stats: ['admin', 'stats'] as const,
    accounts: (filters?: Record<string, unknown>) => ['admin', 'accounts', filters] as const,
    courses: (filters?: Record<string, unknown>) => ['admin', 'courses', filters] as const,
    opportunities: (filters?: Record<string, unknown>) =>
      ['admin', 'opportunities', filters] as const,
    admins: ['super', 'admins'] as const,
    // Detail keys sit outside the list prefixes, so a decision can refresh the
    // lists without refetching (and re-signing) the detail it just received.
    account: (id: string) => ['admin', 'account', id] as const,
    course: (id: string) => ['admin', 'course', id] as const,
    opportunity: (id: string) => ['admin', 'opportunity', id] as const,
    channelPlaylists: ['admin', 'youtube', 'playlists'] as const,
  },
  /**
   * Lessons the player saw completed in this session, per course (the API has
   * no per-lesson completion list for a course); client-only cache.
   */
  lessonCompletions: (courseId: string) => ['learn', 'completed', courseId] as const,
  // QCM builder (#30): the author's lesson (answers included) and the raw
  // GET /teacher/courses/:id response, under the `teacherCourses` prefix.
  teacherLesson: (id: string) => ['teacher', 'lessons', id] as const,
  teacherCourseDetail: (id: string) => ['teacher', 'courses', id, 'detail'] as const,
};
