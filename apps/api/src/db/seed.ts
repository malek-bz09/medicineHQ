import { and, eq, inArray, notExists, sql as drizzleSql } from 'drizzle-orm';
import { pathToFileURL } from 'node:url';
import { env } from '../env';
import { auth } from '../lib/auth';
import { db, sql, type Database } from './client';
import {
  courses,
  fields,
  lessons,
  majors,
  modules,
  opportunities,
  opportunityLabels,
  qcmOptions,
  qcmQuestions,
  teacherProfiles,
  universities,
  user,
} from './schema';
import {
  RETIRED_OPPORTUNITY_LABEL_SLUGS,
  SAMPLE_COURSE,
  SAMPLE_PAID_COURSE,
  SEED_FIELDS,
  SEED_MAJORS,
  SEED_OPPORTUNITY_LABELS,
  SEED_UNIVERSITIES,
} from './seed-data';
import { SYSTEM_TEACHER_EMAIL, SYSTEM_TEACHER_ID, SYSTEM_TEACHER_NAME } from './system-teacher';

type SeedOptions = { superAdminEmail: string; superAdminPassword: string };

/**
 * Idempotent seed (spec §5): running it twice creates nothing new.
 * Reference rows upsert by slug; users and the sample course are created only if absent.
 */
export async function runSeed(database: Database, options: SeedOptions): Promise<void> {
  await seedReferenceData(database);
  await seedSuperAdmin(database, options);
  await seedSystemTeacher(database);
  await seedSampleCourse(database);
  await seedSamplePaidCourse(database);
}

async function seedReferenceData(database: Database) {
  for (const [table, rows] of [
    [fields, SEED_FIELDS],
    [universities, SEED_UNIVERSITIES],
    [majors, SEED_MAJORS],
    [opportunityLabels, SEED_OPPORTUNITY_LABELS],
  ] as const) {
    await database
      .insert(table)
      .values(rows)
      .onConflictDoUpdate({
        target: table.slug,
        set: { nameFr: drizzleSql`excluded.name_fr`, nameAr: drizzleSql`excluded.name_ar` },
      });
  }
  await retireOpportunityLabels(database);
}

/**
 * Deletes the labels spec v3 dropped (D-30) unless an opportunity still uses
 * them: those are kept, and reported so an admin can relabel the posts.
 */
async function retireOpportunityLabels(database: Database) {
  const retired = inArray(opportunityLabels.slug, [...RETIRED_OPPORTUNITY_LABEL_SLUGS]);
  await database
    .delete(opportunityLabels)
    .where(
      and(
        retired,
        notExists(
          database
            .select({ id: opportunities.id })
            .from(opportunities)
            .where(eq(opportunities.labelId, opportunityLabels.id)),
        ),
      ),
    );

  const kept = await database
    .select({ slug: opportunityLabels.slug })
    .from(opportunityLabels)
    .where(retired);
  for (const { slug } of kept) {
    console.warn(`Seed: kept retired opportunity label "${slug}": opportunities still use it.`);
  }
}

async function seedSuperAdmin(
  database: Database,
  { superAdminEmail, superAdminPassword }: SeedOptions,
) {
  const email = superAdminEmail.toLowerCase();
  const [existing] = await database.select({ id: user.id }).from(user).where(eq(user.email, email));

  if (!existing) {
    // Created through Better Auth so the password is hashed its way (spec §5).
    await auth.api.signUpEmail({
      body: { name: 'Super admin', email, password: superAdminPassword },
    });
  }

  await database
    .update(user)
    .set({ role: 'super_admin', status: 'validated', emailVerified: true })
    .where(eq(user.email, email));
}

async function seedSystemTeacher(database: Database) {
  await database
    .insert(user)
    .values({
      id: SYSTEM_TEACHER_ID,
      name: SYSTEM_TEACHER_NAME,
      email: SYSTEM_TEACHER_EMAIL,
      emailVerified: true,
      role: 'teacher',
      status: 'validated',
    })
    .onConflictDoNothing({ target: user.id });

  await database
    .insert(teacherProfiles)
    .values({
      userId: SYSTEM_TEACHER_ID,
      credentialType: 'professional_number',
      professionalNumber: 'SYSTEM',
      specialty: 'Medecine HQ Algeria',
    })
    .onConflictDoNothing({ target: teacherProfiles.userId });
}

async function seedSampleCourse(database: Database) {
  const [existing] = await database
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.slug, SAMPLE_COURSE.slug));
  if (existing) return;

  const [field] = await database
    .select({ id: fields.id })
    .from(fields)
    .where(eq(fields.slug, SAMPLE_COURSE.fieldSlug));
  if (!field) throw new Error(`Seed field ${SAMPLE_COURSE.fieldSlug} is missing`);

  await database.transaction(async (tx) => {
    const [course] = await tx
      .insert(courses)
      .values({
        slug: SAMPLE_COURSE.slug,
        title: SAMPLE_COURSE.title,
        description: SAMPLE_COURSE.description,
        fieldId: field.id,
        category: 'theoretical',
        format: 'mixed',
        authorId: SYSTEM_TEACHER_ID,
        source: 'teacher',
        status: 'published',
        publishedAt: new Date(),
      })
      .returning({ id: courses.id });

    const [module] = await tx
      .insert(modules)
      .values({ courseId: course!.id, title: 'Module 1', position: 0 })
      .returning({ id: modules.id });

    await tx.insert(lessons).values({
      moduleId: module!.id,
      title: SAMPLE_COURSE.article.title,
      type: 'article',
      position: 0,
      articleBody: SAMPLE_COURSE.article.body,
    });

    const [qcmLesson] = await tx
      .insert(lessons)
      .values({ moduleId: module!.id, title: SAMPLE_COURSE.qcmTitle, type: 'qcm', position: 1 })
      .returning({ id: lessons.id });

    for (const [questionIndex, question] of SAMPLE_COURSE.questions.entries()) {
      const [row] = await tx
        .insert(qcmQuestions)
        .values({
          lessonId: qcmLesson!.id,
          position: questionIndex,
          text: question.text,
          kind: question.kind,
          explanation: question.explanation,
        })
        .returning({ id: qcmQuestions.id });

      await tx.insert(qcmOptions).values(
        question.options.map((option, optionIndex) => ({
          questionId: row!.id,
          position: optionIndex,
          text: option.text,
          isCorrect: option.isCorrect,
        })),
      );
    }
  });
}

/** Paid practical demo course (D-27), created only if absent. */
async function seedSamplePaidCourse(database: Database) {
  const sample = SAMPLE_PAID_COURSE;
  const [existing] = await database
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.slug, sample.slug));
  if (existing) return;

  const [field] = await database
    .select({ id: fields.id })
    .from(fields)
    .where(eq(fields.slug, sample.fieldSlug));
  if (!field) throw new Error(`Seed field ${sample.fieldSlug} is missing`);

  await database.transaction(async (tx) => {
    const [course] = await tx
      .insert(courses)
      .values({
        slug: sample.slug,
        title: sample.title,
        description: sample.description,
        fieldId: field.id,
        category: 'practical',
        academicYear: sample.academicYear,
        priceDzd: sample.priceDzd,
        format: 'mixed',
        authorId: SYSTEM_TEACHER_ID,
        source: 'teacher',
        status: 'published',
        publishedAt: new Date(),
      })
      .returning({ id: courses.id });

    const [module] = await tx
      .insert(modules)
      .values({ courseId: course!.id, title: 'Module 1', position: 0 })
      .returning({ id: modules.id });

    await tx.insert(lessons).values({
      moduleId: module!.id,
      title: sample.article.title,
      type: 'article',
      position: 0,
      articleBody: sample.article.body,
    });
  });
}

// Run as a script: `pnpm --filter @mhq/api db:seed`.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  runSeed(db, {
    superAdminEmail: env.SEED_SUPER_ADMIN_EMAIL,
    superAdminPassword: env.SEED_SUPER_ADMIN_PASSWORD,
  })
    .then(async () => {
      console.log('Seed complete.');
      await sql.end();
    })
    .catch(async (error: unknown) => {
      console.error('Seed failed', error);
      await sql.end();
      process.exit(1);
    });
}
