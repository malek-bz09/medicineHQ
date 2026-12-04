import {
  adminIdParamSchema,
  createAdminSchema,
  updateAdminPermissionsSchema,
} from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requireRole } from '../../middleware/require-role';
import type { AppEnv } from '../../types';
import { createAdmin, deactivateAdmin, listAdmins, replaceAdminPermissions } from './service';

/**
 * Super admin routes (spec §6 Super admin), mounted at /api/super. Every route
 * requires the super admin role, which also enforces the 12 h admin session rule.
 * Validation only; all logic and database access live in service.ts.
 */
export const superRoutes = new Hono<AppEnv>()
  .use('*', requireRole('super_admin'))
  .get('/admins', async (c) => c.json(await listAdmins()))
  .post('/admins', validate('json', createAdminSchema), async (c) =>
    c.json(await createAdmin(requireUser(c.get('user')).id, c.req.valid('json')), 201),
  )
  .put(
    '/admins/:id/permissions',
    validate('param', adminIdParamSchema),
    validate('json', updateAdminPermissionsSchema),
    async (c) =>
      c.json(
        await replaceAdminPermissions(
          requireUser(c.get('user')).id,
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
      ),
  )
  .post('/admins/:id/deactivate', validate('param', adminIdParamSchema), async (c) =>
    c.json(await deactivateAdmin(requireUser(c.get('user')).id, c.req.valid('param').id)),
  );
