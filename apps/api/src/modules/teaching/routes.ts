import {
  courseOrderSchema,
  createTeacherCourseSchema,
  createTeacherLessonSchema,
  createTeacherModuleSchema,
  idParamSchema,
  qcmBuilderSchema,
  updateTeacherCourseSchema,
  updateTeacherLessonSchema,
  updateTeacherModuleSchema,
} from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requireOnboarded } from '../../middleware/require-onboarded';
import { requireRole } from '../../middleware/require-role';
import { requireValidated } from '../../middleware/require-validated';
import type { AppEnv } from '../../types';
import { saveLessonQcm } from '../qcm/builder';
import {
  createTeacherCourse,
  createTeacherLesson,
  createTeacherModule,
  deleteTeacherCourse,
  deleteTeacherLesson,
  deleteTeacherModule,
  getTeacherCourse,
  getTeacherLesson,
  listTeacherCourses,
  saveCourseOrder,
  submitTeacherCourse,
  updateTeacherCourse,
  updateTeacherLesson,
  updateTeacherModule,
} from './service';

/**
 * Teacher course builder routes (spec §6 Teacher), mounted at /api/teacher.
 * Teachers who finished onboarding (pending, refused or validated; spec §4
 * access matrix "Draft courses and QCMs") only: other roles get 403
 * `FORBIDDEN`, an incomplete teacher 403 `ONBOARDING_REQUIRED`. Validation
 * only; authorship, lifecycle and database access live in service.ts.
 */
export const teachingRoutes = new Hono<AppEnv>()
  .use('*', requireRole('teacher'), requireOnboarded)
  .get('/courses', async (c) => c.json(await listTeacherCourses(requireUser(c.get('user')))))
  .post('/courses', validate('json', createTeacherCourseSchema), async (c) =>
    c.json(await createTeacherCourse(requireUser(c.get('user')), c.req.valid('json')), 201),
  )
  .get('/courses/:id', validate('param', idParamSchema), async (c) =>
    c.json(await getTeacherCourse(requireUser(c.get('user')), c.req.valid('param').id)),
  )
  .patch(
    '/courses/:id',
    validate('param', idParamSchema),
    validate('json', updateTeacherCourseSchema),
    async (c) =>
      c.json(
        await updateTeacherCourse(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
      ),
  )
  .delete('/courses/:id', validate('param', idParamSchema), async (c) => {
    await deleteTeacherCourse(requireUser(c.get('user')), c.req.valid('param').id);
    return c.body(null, 204);
  })
  // Submitting needs a validated teacher (spec §7): pending → 403 `ACCOUNT_PENDING`.
  .post('/courses/:id/submit', requireValidated, validate('param', idParamSchema), async (c) =>
    c.json(await submitTeacherCourse(requireUser(c.get('user')), c.req.valid('param').id)),
  )
  .put(
    '/courses/:id/order',
    validate('param', idParamSchema),
    validate('json', courseOrderSchema),
    async (c) =>
      c.json(
        await saveCourseOrder(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
      ),
  )
  .post(
    '/courses/:id/modules',
    validate('param', idParamSchema),
    validate('json', createTeacherModuleSchema),
    async (c) =>
      c.json(
        await createTeacherModule(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
        201,
      ),
  )
  .patch(
    '/modules/:id',
    validate('param', idParamSchema),
    validate('json', updateTeacherModuleSchema),
    async (c) =>
      c.json(
        await updateTeacherModule(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
      ),
  )
  .delete('/modules/:id', validate('param', idParamSchema), async (c) => {
    await deleteTeacherModule(requireUser(c.get('user')), c.req.valid('param').id);
    return c.body(null, 204);
  })
  .post(
    '/modules/:id/lessons',
    validate('param', idParamSchema),
    validate('json', createTeacherLessonSchema),
    async (c) =>
      c.json(
        await createTeacherLesson(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
        201,
      ),
  )
  .get('/lessons/:id', validate('param', idParamSchema), async (c) =>
    c.json(await getTeacherLesson(requireUser(c.get('user')), c.req.valid('param').id)),
  )
  .patch(
    '/lessons/:id',
    validate('param', idParamSchema),
    validate('json', updateTeacherLessonSchema),
    async (c) =>
      c.json(
        await updateTeacherLesson(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
      ),
  )
  .delete('/lessons/:id', validate('param', idParamSchema), async (c) => {
    await deleteTeacherLesson(requireUser(c.get('user')), c.req.valid('param').id);
    return c.body(null, 204);
  })
  .put(
    '/lessons/:id/qcm',
    validate('param', idParamSchema),
    validate('json', qcmBuilderSchema),
    async (c) =>
      c.json(
        await saveLessonQcm(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
      ),
  );
