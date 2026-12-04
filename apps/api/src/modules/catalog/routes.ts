import {
  courseListQuerySchema,
  qcmBankQuerySchema,
  slugParamSchema,
  teacherIdParamSchema,
} from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireOnboarded } from '../../middleware/require-onboarded';
import type { AppEnv } from '../../types';
import { listQcmBank } from './qcms';
import {
  getCourseDetail,
  getTeacherProfile,
  listCourses,
  listFields,
  listMajors,
  listUniversities,
} from './service';

/**
 * Catalogue routes (spec §6 Catalogue), mounted at /api. Courses and teacher
 * profiles and the QCM bank need an onboarded user (spec v3, D-24); the reference lists stay
 * public. Validation only; all logic and database access live in service.ts.
 */
export const catalogRoutes = new Hono<AppEnv>()
  .get('/fields', async (c) => c.json(await listFields()))
  .get('/courses', requireOnboarded, validate('query', courseListQuerySchema), async (c) =>
    c.json(await listCourses(c.req.valid('query'))),
  )
  .get('/courses/:slug', requireOnboarded, validate('param', slugParamSchema), async (c) => {
    const viewer = c.get('user') ?? null;
    return c.json(await getCourseDetail(c.req.valid('param').slug, viewer));
  })
  .get('/teachers/:id', requireOnboarded, validate('param', teacherIdParamSchema), async (c) =>
    c.json(await getTeacherProfile(c.req.valid('param').id)),
  )
  // QCM bank (spec §7): QCM lessons of published courses, never their questions.
  .get('/qcms', requireOnboarded, validate('query', qcmBankQuerySchema), async (c) =>
    c.json(await listQcmBank(c.req.valid('query'))),
  )
  // Reference lists for the onboarding selects (#9).
  .get('/universities', async (c) => c.json(await listUniversities()))
  .get('/majors', async (c) => c.json(await listMajors()));
