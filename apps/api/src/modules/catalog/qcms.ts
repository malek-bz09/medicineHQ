import type { QcmBankItem, QcmBankList, QcmBankQuery } from '@mhq/contracts';
import { and, asc, eq, gt, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client';
import { courses, fields, lessons, modules, qcmQuestions } from '../../db/schema';
import { likePattern } from './service';

/**
 * QCM bank (spec §7 QCM bank): every QCM lesson of a published course, listed
 * on its own. Explicit column selection only, so question text, options,
 * answers and explanations can never be serialised. Taking a QCM still goes
 * through enrolment and the lesson access rules; the API never auto-enrols.
 */

const questionCount = sql<number>`(
  select count(*)::int from ${qcmQuestions}
  where ${qcmQuestions.lessonId} = ${lessons.id}
)`;

const bankColumns = {
  lessonId: lessons.id,
  title: lessons.title,
  questionCount,
  courseId: courses.id,
  courseSlug: courses.slug,
  courseTitle: courses.title,
  category: courses.category,
  academicYear: courses.academicYear,
  priceDzd: courses.priceDzd,
  fieldId: fields.id,
  fieldSlug: fields.slug,
  fieldNameFr: fields.nameFr,
  fieldNameAr: fields.nameAr,
};

function filtersFor(query: QcmBankQuery): SQL | undefined {
  return and(
    eq(lessons.type, 'qcm'),
    eq(courses.status, 'published'),
    // A QCM without questions cannot be taken: keep it out of the bank.
    gt(questionCount, 0),
    query.fieldId ? eq(courses.fieldId, query.fieldId) : undefined,
    query.category ? eq(courses.category, query.category) : undefined,
    query.academicYear ? eq(courses.academicYear, query.academicYear) : undefined,
    query.q
      ? or(ilike(lessons.title, likePattern(query.q)), ilike(courses.title, likePattern(query.q)))
      : undefined,
  );
}

function selectBank() {
  return db
    .select(bankColumns)
    .from(lessons)
    .innerJoin(modules, eq(modules.id, lessons.moduleId))
    .innerJoin(courses, eq(courses.id, modules.courseId))
    .innerJoin(fields, eq(fields.id, courses.fieldId));
}

type BankRow = Awaited<ReturnType<typeof selectBank>>[number];

function toItem(row: BankRow): QcmBankItem {
  return {
    lessonId: row.lessonId,
    title: row.title,
    questionCount: row.questionCount,
    course: {
      id: row.courseId,
      slug: row.courseSlug,
      title: row.courseTitle,
      category: row.category,
      academicYear: row.academicYear,
      priceDzd: row.priceDzd,
      field: {
        id: row.fieldId,
        slug: row.fieldSlug,
        nameFr: row.fieldNameFr,
        nameAr: row.fieldNameAr,
      },
    },
  };
}

/** GET /qcms: newest published course first, then curriculum order. */
export async function listQcmBank(query: QcmBankQuery): Promise<QcmBankList> {
  const where = filtersFor(query);
  const [rows, [count]] = await Promise.all([
    selectBank()
      .where(where)
      .orderBy(
        sql`${courses.publishedAt} desc nulls last`,
        asc(courses.id),
        asc(modules.position),
        asc(lessons.position),
        asc(lessons.id),
      )
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(lessons)
      .innerJoin(modules, eq(modules.id, lessons.moduleId))
      .innerJoin(courses, eq(courses.id, modules.courseId))
      .where(where),
  ]);

  return {
    items: rows.map(toItem),
    total: count?.total ?? 0,
    page: query.page,
    pageSize: query.pageSize,
  };
}
