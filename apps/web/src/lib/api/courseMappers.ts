import type {
  CourseCard as ApiCourseCard,
  CourseDetail as ApiCourseDetail,
  Field as ApiField,
  TeacherCourseDetail,
} from '@mhq/contracts';
import type { Course, Lesson, LessonType, Module } from './types';

const ACADEMIC_YEAR_LABELS = [
  'PASS / LAS (1re année)',
  'DFGSM2 (2e année)',
  'DFGSM3 (3e année)',
  'DFASM1 (4e année)',
  'DFASM2 (5e année)',
  'DFASM3 (6e année)',
  'Interne / Résident',
];

interface ApiLessonLike {
  id: string;
  moduleId?: string;
  courseId?: string;
  title: string;
  description?: string | null;
  type: LessonType;
  position: number;
  durationSec: number | null;
  fileKey?: string | null;
  articleBody?: string | null;
  externalUrl?: string | null;
}

interface ApiModuleLike {
  id: string;
  courseId?: string;
  title: string;
  description?: string | null;
  position: number;
  lessons: ApiLessonLike[];
}

type ApiCourse = ApiCourseCard | ApiCourseDetail | TeacherCourseDetail;

function academicYearLabel(year: number | null): string {
  return year === null ? '' : ACADEMIC_YEAR_LABELS[year - 1] || `${year}e année`;
}

function mapLesson(lesson: ApiLessonLike, moduleId: string, courseId: string): Lesson {
  return {
    id: lesson.id,
    moduleId: lesson.moduleId ?? moduleId,
    courseId: lesson.courseId ?? courseId,
    order: lesson.position + 1,
    title: lesson.title,
    type: lesson.type,
    durationMinutes: Math.ceil((lesson.durationSec ?? 0) / 60),
    summary: lesson.description ?? '',
    fileKey: lesson.fileKey ?? undefined,
    articleBody: lesson.articleBody ?? undefined,
    externalUrl: lesson.externalUrl ?? undefined,
  };
}

function mapModules(modules: ApiModuleLike[], courseId: string): Module[] {
  return modules.map((module) => ({
    id: module.id,
    courseId: module.courseId ?? courseId,
    order: module.position + 1,
    title: module.title,
    description: module.description ?? '',
    durationMinutes: module.lessons.reduce(
      (total, lesson) => total + Math.ceil((lesson.durationSec ?? 0) / 60),
      0
    ),
    lessons: module.lessons.map((lesson) => mapLesson(lesson, module.id, courseId)),
  }));
}

export function mapApiCourse(
  course: ApiCourse,
  fields: ApiField[] = [],
  teacher?: { id: string; name: string; specialty?: string }
): Course {
  const fieldName = 'field' in course
    ? course.field.nameFr
    : fields.find((field) => field.id === course.fieldId)?.nameFr || teacher?.specialty || '';
  const author = 'author' in course ? course.author : teacher;
  const modules = 'modules' in course ? mapModules(course.modules, course.id) : [];
  const academicYear = academicYearLabel(course.academicYear);
  const [subtitle = course.description, ...descriptionParts] = course.description.split(/\n{2,}/);
  const description = descriptionParts.join('\n\n') || subtitle;
  const priceAmount = course.priceDzd;
  const status = 'status' in course ? course.status : 'published';

  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    subtitle,
    description,
    objectives: 'objectives' in course ? course.objectives : [],
    coverUrl: 'coverKey' in course ? course.coverKey ?? '' : '',
    academicModule: fieldName,
    specialty: fieldName,
    courseType: course.category,
    academicYear,
    uploadedByRole: 'teacher',
    teacherId: author?.id ?? teacher?.id ?? '',
    teacherName: author?.name ?? teacher?.name ?? '',
    teacherTitle: '',
    teacherInstitution: '',
    teacherAvatarUrl: '',
    isFree: priceAmount === 0,
    priceAmount,
    currency: 'DZD',
    durationMinutes: modules.reduce((total, module) => total + module.durationMinutes, 0),
    modulesCount: modules.length,
    lessonsCount: modules.length ? modules.reduce((total, module) => total + module.lessons.length, 0) : course.lessonCount,
    qcmCount: modules.reduce(
      (total, module) => total + module.lessons.filter((lesson) => lesson.type === 'qcm').length,
      0
    ),
    publishStatus:
      status === 'published' ||
      status === 'pending_review' ||
      status === 'refused'
        ? status
        : 'draft',
    enrolledStudentsCount: 0,
    modules,
    supports: [],
    qna: [],
    reviewsEnabled: true,
    reviews: [],
    canAccess: 'canAccess' in course ? course.canAccess : undefined,
    lockedReason: 'lockedReason' in course ? course.lockedReason ?? null : undefined,
  };
}

/** "Payant · 2 500 DZD" / "Gratuit" (and AR) from a course price in DZD (spec §7). */
export function formatCoursePriceBadge(priceDzd: number, locale: string): string {
  const isAr = locale === 'ar';
  if (priceDzd <= 0) return isAr ? 'مجاني' : 'Gratuit';
  const amount = new Intl.NumberFormat(isAr ? 'ar-DZ' : 'fr-DZ').format(priceDzd);
  return isAr ? `مدفوع · ${amount} دج` : `Payant · ${amount} DZD`;
}

