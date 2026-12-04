import {
  apiErrorSchema,
  courseDetailSchema,
  courseListSchema,
  fieldListSchema,
  teacherProfileSchema,
} from '@mhq/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { inArray } from 'drizzle-orm';
import { db } from '../../db/client';
import {
  courseAccessGrants,
  courses,
  fields,
  lessons,
  modules,
  qcmOptions,
  qcmQuestions,
  teacherProfiles,
  user,
} from '../../db/schema';
import { runSeed } from '../../db/seed';
import { SYSTEM_TEACHER_ID } from '../../db/system-teacher';
import { app } from '../../index';
import { hasTestDatabase } from '../../test/db';
import { createTestUser } from '../../test/users';
import { getCourseDetail } from './service';

const TEACHER_ID = 'catalog-test-teacher';
const STUDENT_ID = 'catalog-test-student';
const SECRET = {
  videoId: 'catalogSecretVideoId',
  fileKey: 'catalog/secret-file-key.pdf',
  article: 'Catalog secret article body',
  question: 'Catalog secret question text?',
  option: 'Catalog secret option',
};

let fieldA = '';
let fieldB = '';
/** A pending student: browsing needs an onboarded user, not a validated one (D-24). */
let browser = { id: '', cookie: '' };

async function getJson(path: string, cookie: string | null = browser.cookie) {
  const response = await app.request(path, { headers: cookie ? { cookie } : {} });
  const text = await response.text();
  return { status: response.status, text, body: JSON.parse(text) as unknown };
}

// Test files share one database: seed with the same super admin as
// db/schema.test.ts and remove every fixture afterwards.
const seedOptions = {
  superAdminEmail: 'super@example.com',
  superAdminPassword: 'test-password-123',
};
const COURSE_SLUGS = [
  'catalog-anatomie',
  'catalog-cardio-pratique',
  'catalog-draft',
  'catalog-pending',
];

async function removeCatalogFixtures() {
  // Modules, lessons and QCM rows cascade from their course.
  await db.delete(courses).where(inArray(courses.slug, COURSE_SLUGS));
  await db.delete(user).where(inArray(user.id, [TEACHER_ID, STUDENT_ID, browser.id]));
  await db.delete(fields).where(inArray(fields.slug, ['catalog-test-a', 'catalog-test-b']));
}

async function seedCatalogFixtures() {
  await runSeed(db, seedOptions);
  browser = await createTestUser({ status: 'pending', academicYear: 2 });

  const insertedFields = await db
    .insert(fields)
    .values([
      { slug: 'catalog-test-a', nameFr: 'Champ A', nameAr: 'أ' },
      { slug: 'catalog-test-b', nameFr: 'Champ B', nameAr: 'ب' },
    ])
    .returning({ id: fields.id });
  fieldA = insertedFields[0]!.id;
  fieldB = insertedFields[1]!.id;

  await db.insert(user).values([
    {
      id: TEACHER_ID,
      name: 'Dr Catalog',
      email: 'catalog-teacher@example.com',
      emailVerified: true,
      role: 'teacher',
      status: 'validated',
    },
    {
      id: STUDENT_ID,
      name: 'Student Catalog',
      email: 'catalog-student@example.com',
      emailVerified: true,
      role: 'student',
      status: 'validated',
    },
  ]);
  await db.insert(teacherProfiles).values({
    userId: TEACHER_ID,
    credentialType: 'professional_number',
    professionalNumber: 'CAT-1',
    specialty: 'Cardiologie',
    bio: 'Bio publique',
  });

  const base = { authorId: TEACHER_ID, format: 'mixed' as const };
  const [theoretical, practical] = await db
    .insert(courses)
    .values([
      {
        ...base,
        slug: 'catalog-anatomie',
        title: 'Anatomie générale',
        description: 'Les os et les muscles',
        fieldId: fieldA,
        category: 'theoretical',
        status: 'published',
        publishedAt: new Date('2026-11-01T10:00:00Z'),
      },
      {
        ...base,
        slug: 'catalog-cardio-pratique',
        title: 'Cardiologie pratique 100%_réel',
        description: "Lecture d'ECG",
        objectives: ['Interpréter un ECG'],
        fieldId: fieldB,
        category: 'practical',
        academicYear: 3,
        priceDzd: 2500,
        format: 'video',
        status: 'published',
        publishedAt: new Date('2026-11-05T10:00:00Z'),
      },
      {
        ...base,
        slug: 'catalog-draft',
        title: 'Brouillon anatomie',
        description: 'Not published yet',
        fieldId: fieldA,
        category: 'theoretical',
        status: 'draft',
      },
      {
        ...base,
        slug: 'catalog-pending',
        title: 'En attente anatomie',
        description: 'Waiting for review',
        fieldId: fieldA,
        category: 'theoretical',
        status: 'pending_review',
      },
    ])
    .returning({ id: courses.id });

  const [moduleTwo, moduleOne] = await db
    .insert(modules)
    .values([
      { courseId: theoretical!.id, title: 'Module 2', position: 1 },
      { courseId: theoretical!.id, title: 'Module 1', position: 0 },
    ])
    .returning({ id: modules.id });
  await db.insert(modules).values({ courseId: practical!.id, title: 'ECG', position: 0 });

  const [, , qcmLesson] = await db
    .insert(lessons)
    .values([
      {
        moduleId: moduleOne!.id,
        title: 'Vidéo',
        type: 'youtube',
        position: 1,
        youtubeVideoId: SECRET.videoId,
        durationSec: 600,
      },
      {
        moduleId: moduleOne!.id,
        title: 'Article',
        type: 'article',
        position: 0,
        articleBody: SECRET.article,
      },
      { moduleId: moduleTwo!.id, title: 'QCM', type: 'qcm', position: 1 },
      {
        moduleId: moduleTwo!.id,
        title: 'Fichier',
        type: 'file',
        position: 0,
        fileKey: SECRET.fileKey,
      },
    ])
    .returning({ id: lessons.id });

  const [question] = await db
    .insert(qcmQuestions)
    .values({
      lessonId: qcmLesson!.id,
      position: 0,
      text: SECRET.question,
      kind: 'single',
      explanation: 'why',
    })
    .returning({ id: qcmQuestions.id });
  await db
    .insert(qcmOptions)
    .values({ questionId: question!.id, position: 0, text: SECRET.option, isCorrect: true });
}

const studentViewer = (academicYear: number) =>
  ({ id: STUDENT_ID, role: 'student', status: 'validated', academicYear }) as const;

describe.skipIf(!hasTestDatabase)('catalogue API (spec §6 Catalogue, §7)', () => {
  beforeAll(seedCatalogFixtures);
  afterAll(removeCatalogFixtures);

  describe('who can browse (spec v3 §6, D-24)', () => {
    const browsePaths = () => [
      '/api/courses',
      '/api/courses/catalog-anatomie',
      `/api/teachers/${TEACHER_ID}`,
    ];

    it('answers 401 UNAUTHENTICATED to visitors', async () => {
      for (const path of browsePaths()) {
        const { status, body } = await getJson(path, null);
        expect(status, path).toBe(401);
        expect(apiErrorSchema.parse(body).code).toBe('UNAUTHENTICATED');
      }
    });

    it('answers 403 ONBOARDING_REQUIRED to incomplete users', async () => {
      const incomplete = await createTestUser({ status: 'incomplete' });
      try {
        for (const path of browsePaths()) {
          const { status, body } = await getJson(path, incomplete.cookie);
          expect(status, path).toBe(403);
          expect(apiErrorSchema.parse(body).code).toBe('ONBOARDING_REQUIRED');
        }
      } finally {
        await db.delete(user).where(inArray(user.id, [incomplete.id]));
      }
    });

    it('keeps the fields reference list public', async () => {
      expect((await getJson('/api/fields', null)).status).toBe(200);
    });
  });

  describe('GET /api/fields', () => {
    it('lists fields', async () => {
      const { status, body } = await getJson('/api/fields');
      expect(status).toBe(200);
      const slugs = fieldListSchema.parse(body).map((field) => field.slug);
      expect(slugs).toEqual(expect.arrayContaining(['catalog-test-a', 'catalog-test-b']));
    });
  });

  describe('GET /api/courses', () => {
    it('lists published courses only, newest first, with the pagination shape', async () => {
      const { status, body } = await getJson(`/api/courses?authorId=${TEACHER_ID}`);
      expect(status).toBe(200);
      const list = courseListSchema.parse(body);
      expect(list).toMatchObject({ total: 2, page: 1, pageSize: 20 });
      expect(list.items.map((course) => course.slug)).toEqual([
        'catalog-cardio-pratique',
        'catalog-anatomie',
      ]);
      expect(list.items[1]).toMatchObject({
        category: 'theoretical',
        academicYear: null,
        source: 'teacher',
        field: { id: fieldA, slug: 'catalog-test-a', nameFr: 'Champ A', nameAr: 'أ' },
        author: { id: TEACHER_ID, name: 'Dr Catalog' },
        lessonCount: 4,
        publishedAt: '2026-11-01T10:00:00.000Z',
      });
    });

    it('never returns draft or pending courses, even when searched for', async () => {
      const { text, body } = await getJson('/api/courses?q=anatomie&pageSize=100');
      const slugs = courseListSchema.parse(body).items.map((course) => course.slug);
      expect(slugs).toContain('catalog-anatomie');
      expect(text).not.toContain('catalog-draft');
      expect(text).not.toContain('catalog-pending');
    });

    it('sorts newest first explicitly', async () => {
      const { body } = await getJson(`/api/courses?authorId=${TEACHER_ID}&sort=newest`);
      expect(courseListSchema.parse(body).items[0]!.slug).toBe('catalog-cardio-pratique');
    });

    it('shows the price on every card (D-27)', async () => {
      const { body } = await getJson(`/api/courses?authorId=${TEACHER_ID}`);
      const prices = courseListSchema.parse(body).items.map((c) => [c.slug, c.priceDzd]);
      expect(prices).toEqual([
        ['catalog-cardio-pratique', 2500],
        ['catalog-anatomie', 0],
      ]);
    });

    it.each([
      ['paid=true', ['catalog-cardio-pratique']],
      ['paid=false', ['catalog-anatomie']],
      ['category=practical', ['catalog-cardio-pratique']],
      ['category=theoretical', ['catalog-anatomie']],
      ['academicYear=3', ['catalog-cardio-pratique']],
      ['academicYear=4', []],
      ['format=video', ['catalog-cardio-pratique']],
      ['q=ECG', ['catalog-cardio-pratique']],
      ['q=ANATOMIE', ['catalog-anatomie']],
      ['q=100%25_', ['catalog-cardio-pratique']],
      ['q=%25', ['catalog-cardio-pratique']],
      ['q=1_0', []],
    ])('filters with %s', async (filter, expected) => {
      const { body } = await getJson(`/api/courses?authorId=${TEACHER_ID}&${filter}`);
      expect(courseListSchema.parse(body).items.map((course) => course.slug)).toEqual(expected);
    });

    it('filters by fieldId', async () => {
      const { body } = await getJson(`/api/courses?fieldId=${fieldB}`);
      const list = courseListSchema.parse(body);
      expect(list.total).toBe(1);
      expect(list.items[0]!.slug).toBe('catalog-cardio-pratique');
    });

    it('paginates', async () => {
      const first = courseListSchema.parse(
        (await getJson(`/api/courses?authorId=${TEACHER_ID}&page=1&pageSize=1`)).body,
      );
      const second = courseListSchema.parse(
        (await getJson(`/api/courses?authorId=${TEACHER_ID}&page=2&pageSize=1`)).body,
      );
      const third = courseListSchema.parse(
        (await getJson(`/api/courses?authorId=${TEACHER_ID}&page=3&pageSize=1`)).body,
      );
      expect(first).toMatchObject({ total: 2, page: 1, pageSize: 1 });
      expect(first.items.map((c) => c.slug)).toEqual(['catalog-cardio-pratique']);
      expect(second.items.map((c) => c.slug)).toEqual(['catalog-anatomie']);
      expect(third).toMatchObject({ items: [], total: 2, page: 3 });
    });

    it.each([
      'category=clinical',
      'academicYear=8',
      'academicYear=abc',
      'fieldId=not-a-uuid',
      'format=podcast',
      'sort=oldest',
      'page=0',
      'pageSize=500',
      'paid=yes',
    ])('rejects the invalid filter %s with 400 VALIDATION', async (filter) => {
      const { status, body } = await getJson(`/api/courses?${filter}`);
      expect(status).toBe(400);
      expect(apiErrorSchema.parse(body)).toMatchObject({ statusCode: 400, code: 'VALIDATION' });
    });
  });

  describe('GET /api/courses/:slug', () => {
    it('returns the curriculum in order, without lesson content; a pending viewer cannot learn', async () => {
      const { status, text, body } = await getJson('/api/courses/catalog-anatomie');
      expect(status).toBe(200);
      const detail = courseDetailSchema.parse(body);
      expect(detail.modules.map((m) => m.title)).toEqual(['Module 1', 'Module 2']);
      expect(detail.modules[0]!.lessons).toEqual([
        expect.objectContaining({ title: 'Article', type: 'article', durationSec: null }),
        expect.objectContaining({ title: 'Vidéo', type: 'youtube', durationSec: 600 }),
      ]);
      expect(detail.modules[1]!.lessons.map((l) => l.type)).toEqual(['file', 'qcm']);

      expect(detail).toMatchObject({ canAccess: false, lockedReason: 'ACCOUNT_PENDING' });
      for (const forbidden of [
        'youtubeVideoId',
        'fileKey',
        'articleBody',
        'questions',
        'isCorrect',
        'explanation',
        SECRET.videoId,
        SECRET.fileKey,
        SECRET.article,
        SECRET.question,
        SECRET.option,
      ]) {
        expect(text).not.toContain(forbidden);
      }
    });

    it('answers 404 NOT_FOUND for draft, pending and missing courses', async () => {
      for (const slug of ['catalog-draft', 'catalog-pending', 'does-not-exist']) {
        const { status, body } = await getJson(`/api/courses/${slug}`);
        expect(status).toBe(404);
        expect(apiErrorSchema.parse(body).code).toBe('NOT_FOUND');
      }
    });

    it('locks a Year 3 practical course for a Year 2 student', async () => {
      const detail = await getCourseDetail('catalog-cardio-pratique', studentViewer(2));
      expect(courseDetailSchema.parse(detail)).toMatchObject({
        category: 'practical',
        academicYear: 3,
        objectives: ['Interpréter un ECG'],
        canAccess: false,
        lockedReason: 'YEAR_REQUIRED',
      });
    });

    it('asks a Year 3 student without a grant to pay, and opens the course once granted', async () => {
      const locked = await getCourseDetail('catalog-cardio-pratique', studentViewer(3));
      expect(courseDetailSchema.parse(locked)).toMatchObject({
        priceDzd: 2500,
        canAccess: false,
        lockedReason: 'PAYMENT_REQUIRED',
      });

      const [course] = await db
        .select({ id: courses.id })
        .from(courses)
        .where(inArray(courses.slug, ['catalog-cardio-pratique']));
      await db.insert(courseAccessGrants).values({ userId: STUDENT_ID, courseId: course!.id });
      const open = await getCourseDetail('catalog-cardio-pratique', studentViewer(3));
      expect(courseDetailSchema.parse(open)).toMatchObject({ canAccess: true, lockedReason: null });
      // Users cascade to their grants: removeCatalogFixtures cleans this row up.
    });

    it('opens a paid course to its author and to admins without a grant', async () => {
      const authorView = await getCourseDetail('catalog-cardio-pratique', {
        id: TEACHER_ID,
        role: 'teacher',
        status: 'validated',
        academicYear: null,
      });
      expect(authorView).toMatchObject({ canAccess: true, lockedReason: null });

      const otherTeacher = await getCourseDetail('catalog-cardio-pratique', {
        id: 'catalog-other-teacher',
        role: 'teacher',
        status: 'validated',
        academicYear: null,
      });
      expect(otherTeacher).toMatchObject({ canAccess: false, lockedReason: 'PAYMENT_REQUIRED' });

      const admin = await getCourseDetail('catalog-cardio-pratique', {
        id: 'catalog-admin',
        role: 'admin',
        status: 'validated',
        academicYear: null,
      });
      expect(admin).toMatchObject({ canAccess: true, lockedReason: null });
    });

    it('opens a free theoretical course to a validated student without a grant', async () => {
      const detail = await getCourseDetail('catalog-anatomie', studentViewer(1));
      expect(courseDetailSchema.parse(detail)).toMatchObject({
        priceDzd: 0,
        canAccess: true,
        lockedReason: null,
      });
    });

    it('omits access fields for a visitor', async () => {
      const detail = await getCourseDetail('catalog-cardio-pratique', null);
      expect(detail).not.toHaveProperty('canAccess');
      expect(detail).not.toHaveProperty('lockedReason');
    });
  });

  describe('GET /api/teachers/:id', () => {
    it('returns the public profile with published courses only', async () => {
      const { status, text, body } = await getJson(`/api/teachers/${TEACHER_ID}`);
      expect(status).toBe(200);
      const profile = teacherProfileSchema.parse(body);
      expect(profile).toMatchObject({
        id: TEACHER_ID,
        name: 'Dr Catalog',
        specialty: 'Cardiologie',
        bio: 'Bio publique',
      });
      expect(profile.courses.map((c) => c.slug)).toEqual([
        'catalog-cardio-pratique',
        'catalog-anatomie',
      ]);
      expect(text).not.toContain('catalog-draft');
      expect(text).not.toContain('catalog-pending');
      expect(text).not.toContain('catalog-teacher@example.com');
      expect(text).not.toContain('CAT-1');
    });

    it('treats the system teacher as a teacher', async () => {
      const { status, body } = await getJson(`/api/teachers/${SYSTEM_TEACHER_ID}`);
      expect(status).toBe(200);
      const profile = teacherProfileSchema.parse(body);
      expect(profile.name).toBe('Medecine HQ Algeria');
      expect(profile.courses.every((c) => c.author.id === SYSTEM_TEACHER_ID)).toBe(true);
    });

    it.each([STUDENT_ID, 'nobody'])('answers 404 NOT_FOUND for %s', async (id) => {
      const { status, body } = await getJson(`/api/teachers/${id}`);
      expect(status).toBe(404);
      expect(apiErrorSchema.parse(body).code).toBe('NOT_FOUND');
    });
  });
});
