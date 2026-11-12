import { eq, sql as drizzleSql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { auth } from '../lib/auth';
import { hasTestDatabase } from '../test/db';
import { db } from './client';
import { courses, fields, opportunityLabels, qcmQuestions, user } from './schema';
import { runSeed } from './seed';
import { SAMPLE_COURSE } from './seed-data';
import { SYSTEM_TEACHER_ID } from './system-teacher';

const seedOptions = {
  superAdminEmail: 'super@example.com',
  superAdminPassword: 'test-password-123',
};

const tablesInSpec = [
  'user',
  'session',
  'account',
  'verification',
  'universities',
  'majors',
  'student_profiles',
  'teacher_profiles',
  'admin_permissions',
  'account_reviews',
  'fields',
  'courses',
  'course_reviews',
  'course_access_grants',
  'modules',
  'lessons',
  'qcm_questions',
  'qcm_options',
  'qcm_attempts',
  'enrollments',
  'lesson_progress',
  'opportunity_labels',
  'opportunities',
];

async function countRows(table: string): Promise<number> {
  const result = await db.execute<{ count: number }>(
    drizzleSql`select count(*)::int as count from ${drizzleSql.identifier(table)}`,
  );
  return result[0]!.count;
}

describe.skipIf(!hasTestDatabase)('database schema and seed (spec §5)', () => {
  it('creates every table of spec §5 after migrating', async () => {
    const rows = await db.execute<{ table_name: string }>(
      drizzleSql`select table_name from information_schema.tables where table_schema = 'public'`,
    );
    const names = rows.map((row) => row.table_name);
    expect(names).toEqual(expect.arrayContaining(tablesInSpec));
  });

  it('seeds once and duplicates nothing on a second run', async () => {
    await runSeed(db, seedOptions);
    const firstCounts = await Promise.all(tablesInSpec.map(countRows));
    await runSeed(db, seedOptions);
    const secondCounts = await Promise.all(tablesInSpec.map(countRows));

    expect(secondCounts).toEqual(firstCounts);
    expect(await countRows('opportunity_labels')).toBe(6);
    expect((await db.select().from(opportunityLabels)).map((l) => l.slug).sort()).toEqual([
      'conference',
      'freelance',
      'internship',
      'job',
      'seminar',
      'volunteering',
    ]);
  });

  it('seeds a published sample course with an article and a 5-question QCM', async () => {
    const [course] = await db.select().from(courses).where(eq(courses.slug, SAMPLE_COURSE.slug));
    expect(course).toMatchObject({ status: 'published', category: 'theoretical' });
    expect(await db.$count(qcmQuestions)).toBe(5);
  });

  it('lets the seeded super admin sign in as a validated super_admin', async () => {
    const result = await auth.api.signInEmail({
      body: { email: seedOptions.superAdminEmail, password: seedOptions.superAdminPassword },
    });
    expect(result.user.email).toBe(seedOptions.superAdminEmail);

    const [row] = await db.select().from(user).where(eq(user.id, result.user.id));
    expect(row).toMatchObject({ role: 'super_admin', status: 'validated', emailVerified: true });
  });

  it('rejects a practical course without an academic year', async () => {
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    const insert = db.insert(courses).values({
      slug: 'practical-without-year',
      title: 'Practical',
      description: '-',
      fieldId: field!.id,
      category: 'practical',
      priceDzd: 1500,
      format: 'mixed',
      authorId: SYSTEM_TEACHER_ID,
    });

    await expect(insert).rejects.toMatchObject({
      cause: expect.objectContaining({ constraint_name: 'courses_practical_requires_year' }),
    });
  });

  it('accepts a practical course with a year', async () => {
    const [field] = await db.select({ id: fields.id }).from(fields).limit(1);
    const [course] = await db
      .insert(courses)
      .values({
        slug: 'practical-year-3',
        title: 'Practical Y3',
        description: '-',
        fieldId: field!.id,
        category: 'practical',
        priceDzd: 1500,
        academicYear: 3,
        format: 'mixed',
        authorId: SYSTEM_TEACHER_ID,
      })
      .returning();
    expect(course).toMatchObject({ category: 'practical', academicYear: 3, status: 'draft' });
  });
});
