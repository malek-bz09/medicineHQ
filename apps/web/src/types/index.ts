/**
 * MedHQ Domain Types
 * Aligned with the REST API schema being built on the backend.
 */

export type Role = 'student' | 'teacher' | 'admin' | 'super_admin';

export type AccountStatus =
  | 'unverified'
  | 'onboarding_required'
  | 'pending'
  | 'approved'
  | 'refused'
  | 'suspended';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  status: AccountStatus;
  avatarUrl?: string;
  university?: string;
  major?: string;
  specialty?: string;
  academicLevel?: string;
  professionalSerialNumber?: string;
  documents?: UploadedDocumentMeta[];
  statusReason?: string;
  permissions?: string[];
  createdAt: string;
}

export interface UploadedDocumentMeta {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  category: 'student_card' | 'teaching_credential' | 'identity' | 'other';
  uploadedAt: string;
}

export interface OnboardingProfile {
  userId: string;
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  university: string;
  faculty: string;
  academicLevel: string;
  specialty: string;
  registrationNumber: string;
  motivation?: string;
  documents: UploadedDocumentMeta[];
  submittedAt: string;
}

export type {
  BookPublication,
  Course,
  CourseCompletionStat,
  CourseDetailResponse,
  CourseFilters,
  CourseQuestionAnswer,
  CourseReview,
  CourseSupport,
  CourseType,
  CourseUpsertPayload,
  CreatorCourseReviewSummary,
  CreatorOverviewAnalytics,
  CreatorOverviewData,
  CreatorQuestionThread,
  CreatorRevenueSummary,
  Enrollment,
  EnrollmentStatus,
  Lesson,
  LessonFileMeta,
  LessonPlayerResponse,
  LessonRetentionPoint,
  LessonSlide,
  LessonType,
  LessonUpsertPayload,
  LiveSession,
  LiveSessionStatus,
  Module,
  ModuleUpsertPayload,
  MonthlyRevenuePoint,
  MyLearningCourseEntry,
  MyLearningData,
  PayoutRecord,
  PracticalTraining,
  ProfessionalTraining,
  PublicationStatus,
  Question,
  QuestionOption,
  Quiz,
  QuizAttemptHistoryEntry,
  QuizAttemptSummary,
  QuizAttemptTimelinePoint,
  QuizPerformanceStat,
  QuizQuestionReview,
  QuizResult,
  QuizUpsertPayload,
  RatingBucketStat,
  RevenueTransaction,
} from '@/lib/api/types';

export interface MedicalCategory {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  courseCount: number;
  qcmCount: number;
  featured?: boolean;
  imageUrl?: string;
}

export interface ServicePoint {
  title: string;
  description: string;
}

export interface ServicePillar {
  id: string;
  slug: 'education' | 'carriere';
  indexLabel: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  points?: ServicePoint[];
  imageUrl?: string;
  imageAlt?: string;
}

export type OpportunityType = 'stage' | 'recherche' | 'mentorat' | 'congres';

export interface Opportunity {
  id: string;
  title: string;
  type: OpportunityType;
  organization: string;
  location: string;
  specialty: string;
  authorName: string;
  authorRole: 'teacher' | 'student';
  publishedAt: string;
  status: 'open' | 'closed';
  summary: string;
  imageUrl?: string;
  details?: string[];
  requirements?: string[];
  deadline?: string;
  contactEmail?: string;
}

export interface CreateOpportunityPayload {
  title: string;
  type: OpportunityType;
  organization: string;
  location: string;
  specialty: string;
  summary: string;
  deadline?: string;
  contactEmail?: string;
}

export interface Testimonial {
  id: string;
  authorName: string;
  roleLabel: string;
  userType: 'student' | 'teacher';
  institution: string;
  specialty: string;
  quote: string;
  outcomeMetric: string;
}

export interface JoinedTeacher {
  id: string;
  fullName: string;
  academicTitle: string;
  specialty: string;
  institution: string;
  avatarUrl: string;
}

export interface SignUpPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: 'student' | 'teacher';
  acceptTerms: boolean;
  university?: string;
  major?: string;
  academicYear?: string;
  studentCard?: UploadedDocumentMeta;
  specialty?: string;
  professionalSerialNumber?: string;
  diploma?: UploadedDocumentMeta;
}

export interface SignInPayload {
  email: string;
  password: string;
}

export interface VerifyEmailPayload {
  email: string;
  code: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ApiErrorPayload {
  message: string;
  status: number;
  fieldErrors?: Record<string, string>;
}
