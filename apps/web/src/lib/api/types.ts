import type { CreateOpportunityPayload, Opportunity, OpportunityType } from '@/types';
import type { CourseLockedReason } from '@mhq/contracts';

export type CourseType = 'theoretical' | 'practical';

export type LessonType = 'video' | 'article' | 'slides' | 'file' | 'youtube' | 'link' | 'qcm';

export type EnrollmentStatus = 'not_enrolled' | 'pending_admin_approval' | 'access_granted';

export interface LessonSlide {
  title: string;
  points: string[];
  note?: string;
}

export interface LessonFileMeta {
  name: string;
  format: string;
  sizeLabel: string;
  previewSummary: string;
  highlights: string[];
}

export interface CourseSupport {
  id: string;
  title: string;
  format: string;
  sizeLabel: string;
  description: string;
  uploadedBy: string;
}

export interface CourseQuestionAnswer {
  id: string;
  courseId: string;
  lessonId?: string;
  authorName: string;
  authorYear: string;
  question: string;
  askedAt: string;
  answer?: {
    responderName: string;
    responderRole: string;
    content: string;
    answeredAt: string;
  };
}

export interface CourseReview {
  id: string;
  studentName: string;
  studentYear: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  courseId: string;
  order: number;
  title: string;
  type: LessonType;
  durationMinutes: number;
  summary: string;
  fileKey?: string;
  fileUrl?: string;
  durationSec?: number | null;
  positionSec?: number;
  completed?: boolean;
  articleBody?: string;
  externalUrl?: string;
  youtubeVideoId?: string | null;
  videoDurationLabel?: string;
  videoChapters?: Array<{ time: string; title: string }>;
  articleSections?: Array<{ heading: string; paragraphs: string[]; clinicalPearl?: string }>;
  slides?: LessonSlide[];
  fileMeta?: LessonFileMeta;
  supportIds?: string[];
}

export interface Module {
  id: string;
  courseId: string;
  order: number;
  title: string;
  description: string;
  durationMinutes: number;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  objectives: string[];
  coverUrl: string;
  academicModule: string;
  specialty: string;
  courseType: CourseType;
  academicYear: string;
  uploadedByRole: 'teacher' | 'admin';
  teacherId: string;
  teacherName: string;
  teacherTitle: string;
  teacherInstitution: string;
  teacherAvatarUrl: string;
  isFree: boolean;
  priceAmount: number;
  currency: string;
  durationMinutes: number;
  modulesCount: number;
  lessonsCount: number;
  qcmCount: number;
  publishStatus?: 'published' | 'draft' | 'pending_review' | 'refused';
  enrolledStudentsCount?: number;
  modules: Module[];
  supports: CourseSupport[];
  qna: CourseQuestionAnswer[];
  reviewsEnabled: boolean;
  reviews: CourseReview[];
  /** Detail only (GET /courses/:slug): whether this viewer may enroll and follow the course. */
  canAccess?: boolean;
  /** Detail only: why `canAccess` is false (spec §4 access matrix, §7 Paid courses). */
  lockedReason?: CourseLockedReason | null;
}

export interface Enrollment {
  id: string;
  courseId: string;
  studentId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  approvedAt?: string;
  completedLessonIds: string[];
  lastLessonId?: string;
  progressPercent: number;
}

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  quizId: string;
  order: number;
  stem: string;
  clinicalContext?: string;
  options: QuestionOption[];
  correctOptionId: string;
  explanation: string;
}

export interface QuizAttemptSummary {
  score: number;
  total: number;
  percentage: number;
  completedAt: string;
}

export interface QuizAttemptHistoryEntry extends QuizAttemptSummary {
  id: string;
  quizId: string;
  studentId?: string;
}

export interface Quiz {
  id: string;
  title: string;
  specialty: string;
  academicYear: string;
  courseId?: string;
  teacherId?: string;
  description: string;
  difficulty: 'Fondamental' | 'Intermédiaire' | 'Clinique avancé';
  estimatedMinutes: number;
  timeLimitMinutes?: number;
  questionsCount: number;
  questions: Question[];
  lastAttempt?: QuizAttemptSummary;
}

export interface QuizQuestionReview {
  questionId: string;
  order: number;
  stem: string;
  clinicalContext?: string;
  options: QuestionOption[];
  selectedOptionId?: string;
  correctOptionId: string;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizResult {
  quizId: string;
  quizTitle: string;
  score: number;
  total: number;
  percentage: number;
  completedAt: string;
  timeSpentSeconds?: number;
  timeLimitMinutes?: number;
  reviews: QuizQuestionReview[];
}

export interface CourseFilters {
  search?: string;
  academicYear?: string;
  academicModule?: string;
  specialty?: string;
  teacherId?: string;
  courseType?: CourseType | 'all';
  pricing?: 'all' | 'free' | 'paid';
  minPrice?: number;
  maxPrice?: number;
}

export interface CourseDetailResponse {
  course: Course;
  enrollment: Enrollment | null;
}

export interface LessonPlayerResponse {
  course: Course;
  enrollment: Enrollment;
  activeModule: Module;
  activeLesson: Lesson;
  previousLessonId: string | null;
  nextLessonId: string | null;
}

export interface MyLearningCourseEntry {
  course: Course;
  enrollment: Enrollment;
}

export interface MyLearningData {
  continueLearning: {
    course: Course;
    lesson: Lesson;
    moduleTitle: string;
    enrollment: Enrollment;
  } | null;
  inProgressCourses: MyLearningCourseEntry[];
  completedCourses: MyLearningCourseEntry[];
  pendingCourses: MyLearningCourseEntry[];
}

/* -------------------------------------------------------------------------- */
/* Creator / Teacher Domain Types (Brief items 37 - 47)                       */
/* -------------------------------------------------------------------------- */

export type PublicationStatus = 'published' | 'draft';

export type LiveSessionStatus = 'scheduled' | 'live' | 'completed' | 'cancelled';

export interface LiveSession {
  id: string;
  title: string;
  specialty: string;
  academicYear: string;
  courseId?: string;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  maxParticipants: number;
  registeredCount: number;
  meetingUrl: string;
  description: string;
  status: LiveSessionStatus;
  teacherId: string;
  teacherName: string;
}

export interface BookPublication {
  id: string;
  title: string;
  subtitle: string;
  specialty: string;
  academicYear: string;
  format: 'PDF' | 'ePub' | 'Print & PDF';
  pagesCount: number;
  isbn: string;
  summary: string;
  coverUrl?: string;
  isFree: boolean;
  priceAmount: number;
  currency: string;
  status: PublicationStatus;
  salesCount: number;
  teacherId: string;
  teacherName: string;
  publishedAt: string;
}

export interface PracticalTraining {
  id: string;
  title: string;
  specialty: string;
  academicYear: string;
  location: string;
  sessionDate: string;
  durationHours: number;
  seatsTotal: number;
  seatsBooked: number;
  isFree: boolean;
  priceAmount: number;
  currency: string;
  objectives: string;
  status: PublicationStatus;
  teacherId: string;
  teacherName: string;
}

export interface ProfessionalTraining {
  id: string;
  title: string;
  specialty: string;
  targetAudience: string;
  format: 'Présentiel' | 'Hybride' | 'E-learning';
  cmeCreditsHours: number;
  durationHours: number;
  isFree: boolean;
  priceAmount: number;
  currency: string;
  summary: string;
  enrolledCount: number;
  status: PublicationStatus;
  teacherId: string;
  teacherName: string;
}

export interface CreatorQuestionThread extends CourseQuestionAnswer {
  courseTitle: string;
  courseSpecialty: string;
}

export interface MonthlyRevenuePoint {
  month: string;
  coursesRevenue: number;
  trainingsRevenue: number;
  booksRevenue: number;
  total: number;
}

export interface RevenueTransaction {
  id: string;
  date: string;
  itemTitle: string;
  itemType: 'course' | 'book' | 'practical' | 'professional';
  buyerName: string;
  grossAmount: number;
  netAmount: number;
  status: 'paid' | 'pending';
}

export interface PayoutRecord {
  id: string;
  requestedAt: string;
  amount: number;
  methodLabel: string;
  reference: string;
  status: 'completed' | 'processing';
}

export interface CreatorRevenueSummary {
  grossRevenue: number;
  netRevenue: number;
  monthRevenue: number;
  availableBalance: number;
  pendingBalance: number;
  salesCount: number;
  monthlySeries: MonthlyRevenuePoint[];
  transactions: RevenueTransaction[];
  payouts: PayoutRecord[];
}

export interface LessonRetentionPoint {
  lessonId: string;
  order: number;
  title: string;
  retentionPercent: number;
  cumulativeProgramPercent: number;
  durationMinutes: number;
}

export interface CourseCompletionStat {
  courseId: string;
  courseTitle: string;
  enrolledCount: number;
  completedCount: number;
  lessonsCount: number;
  completionRatePercent: number | null;
  dropOffLessonTitle: string | null;
  dropOffLessonOrder: number | null;
  dropOffRetentionPercent: number | null;
  lessonRetentionSeries: LessonRetentionPoint[];
}

export interface QuizPerformanceStat {
  quizId: string;
  title: string;
  specialty: string;
  attemptsCount: number;
  retakesCount: number;
  averageScorePercent: number | null;
  retakeRatePercent: number | null;
}

export interface QuizAttemptTimelinePoint {
  id: string;
  label: string;
  quizTitle: string;
  scorePercent: number;
  retakeRatePercent: number;
  completedAt: string;
}

export interface RatingBucketStat {
  label: string;
  count: number;
  percent: number;
}

export interface CreatorCourseReviewSummary {
  id: string;
  courseId: string;
  courseTitle: string;
  studentName: string;
  studentYear: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface CreatorOverviewAnalytics {
  completion: {
    activeEnrollmentsCount: number;
    completedCount: number;
    pendingEnrollmentsCount: number;
    totalLessonsCompletedCount: number;
    totalLessonsExpectedCount: number;
    averageCompletionPercent: number | null;
    courses: CourseCompletionStat[];
  };
  quizzes: {
    totalAttemptsCount: number;
    retakesCount: number;
    averageScorePercent: number | null;
    retakeRatePercent: number | null;
    retakenQuizzesCount: number;
    items: QuizPerformanceStat[];
    timeline: QuizAttemptTimelinePoint[];
  };
  satisfaction: {
    averageRating: number | null;
    totalReviewsCount: number;
    positiveSharePercent: number | null;
    ratedCoursesCount: number;
    breakdown: RatingBucketStat[];
    recentReviews: CreatorCourseReviewSummary[];
  };
}

export interface CreatorOverviewData {
  publishedCoursesCount: number;
  draftCoursesCount: number;
  totalLearnersCount: number;
  unansweredQuestionsCount: number;
  upcomingLiveSessionsCount: number;
  quizzesCount: number;
  publicationsCount: number;
  monthRevenue: number;
  availableBalance: number;
  recentCourses: Course[];
  upcomingSessions: LiveSession[];
  pendingQuestions: CreatorQuestionThread[];
  analytics?: CreatorOverviewAnalytics;
}

export interface CourseUpsertPayload {
  title: string;
  subtitle: string;
  description: string;
  academicModule: string;
  specialty: string;
  courseType: CourseType;
  academicYear: string;
  isFree: boolean;
  priceAmount: number;
  objectives: string[];
  coverUrl?: string;
  publishStatus?: PublicationStatus;
  reviewsEnabled?: boolean;
}

export interface ModuleUpsertPayload {
  title: string;
  description: string;
}

export interface LessonUpsertPayload {
  title: string;
  type: LessonType;
  durationMinutes: number;
  summary: string;
  fileKey?: string;
  videoDurationLabel?: string;
  videoChapters?: Array<{ time: string; title: string }>;
  articleSections?: Array<{ heading: string; paragraphs: string[]; clinicalPearl?: string }>;
  slides?: LessonSlide[];
  fileMeta?: LessonFileMeta;
}

export interface QuizUpsertPayload {
  title: string;
  specialty: string;
  academicYear: string;
  courseId?: string;
  description: string;
  difficulty: Quiz['difficulty'];
  estimatedMinutes: number;
  timeLimitMinutes?: number;
  questions: Array<{
    id?: string;
    clinicalContext?: string;
    stem: string;
    options: QuestionOption[];
    correctOptionId: string;
    explanation: string;
  }>;
}

export type { Opportunity, OpportunityType, CreateOpportunityPayload };
