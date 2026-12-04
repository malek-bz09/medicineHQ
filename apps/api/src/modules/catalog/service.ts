import type {
  CourseCard,
  CourseDetail,
  CourseList,
  CourseListQuery,
  CurriculumModule,
  Field,
  Major,
  TeacherProfile,
  University,
} from '@mhq/contracts';
import { and, asc, desc, eq, gt, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client';
import {
  courses,
  fields,
  lessons,
  majors,
  modules,
  teacherProfiles,
  universities,
  user,
} from '../../db/schema';
import { getCourseAccess, type CourseAccessViewer } from '../../domain/course-access';
import { errors } from '../../errors';
import { loadCourseAccessContext } from '../learning/access-context';

/**
 * Public catalogue (spec §6 Catalogue). Only published courses are visible.
 * Every response is built by explicit column selection, so lesson content,
 * file keys and QCM content can never leak (spec §7). Cards carry `priceDzd`
 * so the web app can show the "Paid" / "Free" badge (D-27).
 */

const lessonCount = sql<number>`(
  select count(*)::int from ${lessons}
  inner join ${modules} on ${modules.id} = ${lessons.moduleId}
  where ${modules.courseId} = ${courses.id}
)`;

/** Card columns and `toCard` are reused by "My learning" (modules/learning). */
export const cardColumns = {
  id: courses.id,
  slug: courses.slug,
  title: courses.title,
  description: courses.description,
  category: courses.category,
  academicYear: courses.academicYear,
  format: courses.format,
  source: courses.source,
  priceDzd: courses.priceDzd,
  publishedAt: courses.publishedAt,
  createdAt: courses.createdAt,
  fieldId: fields.id,
  fieldSlug: fields.slug,
  fieldNameFr: fields.nameFr,
  fieldNameAr: fields.nameAr,
  authorId: user.id,
  authorName: user.name,
  lessonCount,
};

const isPublished = eq(courses.status, 'published');
// Newest first; a published course always has published_at, nulls last just in case.
const newestFirst = [
  sql`${courses.publishedAt} desc nulls last`,
  desc(courses.createdAt),
  asc(courses.id),
];

function selectCards() {
  return db
    .select(cardColumns)
    .from(courses)
    .innerJoin(fields, eq(fields.id, courses.fieldId))
    .innerJoin(user, eq(user.id, courses.authorId));
}

export type CardRow = Awaited<ReturnType<typeof selectCards>>[number];

export function toCard(row: CardRow): CourseCard {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category,
    academicYear: row.academicYear,
    format: row.format,
    source: row.source,
    priceDzd: row.priceDzd,
    field: {
      id: row.fieldId,
      slug: row.fieldSlug,
      nameFr: row.fieldNameFr,
      nameAr: row.fieldNameAr,
    },
    author: { id: row.authorId, name: row.authorName },
    lessonCount: row.lessonCount,
    // Publishing always sets published_at; created_at only guards legacy rows.
    publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
  };
}

/** Escapes LIKE wildcards so `q` matches literally (also used by the QCM bank). */
export function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

export async function listFields(): Promise<Field[]> {
  return db
    .select({ id: fields.id, slug: fields.slug, nameFr: fields.nameFr, nameAr: fields.nameAr })
    .from(fields)
    .orderBy(asc(fields.nameFr));
}

export async function listCourses(query: CourseListQuery): Promise<CourseList> {
  const filters: (SQL | undefined)[] = [
    isPublished,
    query.category ? eq(courses.category, query.category) : undefined,
    query.paid === undefined
      ? undefined
      : query.paid
        ? gt(courses.priceDzd, 0)
        : eq(courses.priceDzd, 0),
    query.fieldId ? eq(courses.fieldId, query.fieldId) : undefined,
    query.format ? eq(courses.format, query.format) : undefined,
    query.academicYear ? eq(courses.academicYear, query.academicYear) : undefined,
    query.authorId ? eq(courses.authorId, query.authorId) : undefined,
    query.q
      ? or(
          ilike(courses.title, likePattern(query.q)),
          ilike(courses.description, likePattern(query.q)),
        )
      : undefined,
  ];
  const where = and(...filters);

  // `sort=newest` is the only order and also the default.
  const [rows, total] = await Promise.all([
    selectCards()
      .where(where)
      .orderBy(...newestFirst)
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.$count(courses, where),
  ]);

  return { items: rows.map(toCard), total, page: query.page, pageSize: query.pageSize };
}

/** The catalogue needs the viewer's id to look up authorship and grants. */
export type CatalogViewer = (NonNullable<CourseAccessViewer> & { id: string }) | null;

/**
 * Course detail with its curriculum. `canAccess` / `lockedReason` are added
 * only for a signed-in viewer (spec §6), including `PAYMENT_REQUIRED` for a
 * paid course without a grant (spec §7 Paid courses).
 */
export async function getCourseDetail(slug: string, viewer: CatalogViewer): Promise<CourseDetail> {
  const [row] = await selectCards()
    .where(and(isPublished, eq(courses.slug, slug)))
    .limit(1);
  if (!row) throw errors.notFound('Course not found');

  const [moduleRows, lessonRows, courseContent] = await Promise.all([
    db
      .select({ id: modules.id, title: modules.title, position: modules.position })
      .from(modules)
      .where(eq(modules.courseId, row.id))
      .orderBy(asc(modules.position), asc(modules.id)),
    db
      .select({
        id: lessons.id,
        moduleId: lessons.moduleId,
        title: lessons.title,
        type: lessons.type,
        position: lessons.position,
        durationSec: lessons.durationSec,
      })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .where(eq(modules.courseId, row.id))
      .orderBy(asc(lessons.position), asc(lessons.id)),
    db
      .select({ objectives: courses.objectives })
      .from(courses)
      .where(eq(courses.id, row.id))
      .limit(1),
  ]);

  const curriculum: CurriculumModule[] = moduleRows.map((module) => ({
    id: module.id,
    title: module.title,
    position: module.position,
    lessons: lessonRows
      .filter((lesson) => lesson.moduleId === module.id)
      .map(({ id, title, type, position, durationSec }) => ({
        id,
        title,
        type,
        position,
        durationSec,
      })),
  }));

  const detail: CourseDetail = {
    ...toCard(row),
    modules: curriculum,
    objectives: courseContent[0]?.objectives ?? [],
  };
  if (!viewer) return detail;

  const ctx = await loadCourseAccessContext(db, viewer.id, { id: row.id, authorId: row.authorId });
  const { canAccess, lockedReason } = getCourseAccess(viewer, row, ctx);
  return { ...detail, canAccess, lockedReason };
}

/**
 * Public teacher profile with published courses, newest first. Anyone who is
 * not a teacher with a teacher profile is reported as missing.
 */
export async function getTeacherProfile(id: string): Promise<TeacherProfile> {
  const [teacher] = await db
    .select({
      id: user.id,
      name: user.name,
      specialty: teacherProfiles.specialty,
      bio: teacherProfiles.bio,
    })
    .from(user)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, user.id))
    .where(and(eq(user.id, id), eq(user.role, 'teacher')))
    .limit(1);
  if (!teacher) throw errors.notFound('Teacher not found');

  const rows = await selectCards()
    .where(and(isPublished, eq(courses.authorId, teacher.id)))
    .orderBy(...newestFirst);

  return { ...teacher, courses: rows.map(toCard) };
}

/** GET /universities: reference list for the onboarding select (#9). */
export async function listUniversities(): Promise<University[]> {
  return db
    .select({
      id: universities.id,
      slug: universities.slug,
      nameFr: universities.nameFr,
      nameAr: universities.nameAr,
    })
    .from(universities)
    .orderBy(asc(universities.nameFr));
}

/** GET /majors: reference list for the onboarding select (#9). */
export async function listMajors(): Promise<Major[]> {
  return db
    .select({ id: majors.id, slug: majors.slug, nameFr: majors.nameFr, nameAr: majors.nameAr })
    .from(majors)
    .orderBy(asc(majors.nameFr));
}
