import {
  adminAccountIdParamSchema,
  adminAccountListQuerySchema,
  refuseAccountBodySchema,
} from '@mhq/contracts';
import { Hono } from 'hono';
import { validate } from '../../lib/validate';
import { requireUser } from '../../middleware/access';
import { requirePermission } from '../../middleware/require-permission';
import type { AppEnv } from '../../types';
import {
  getAccountDetail,
  listAccounts,
  refuseAccount,
  suspendAccount,
  unsuspendAccount,
  validateAccount,
} from './accounts';

/**
 * Account review queue (spec §6 Admin, review_accounts): issue #21. Mounted at
 * /api/admin by routes.ts. Validation only; logic in accounts.ts.
 */
export const accountReviewRoutes = new Hono<AppEnv>()
  .use('/accounts', requirePermission('review_accounts'))
  .use('/accounts/*', requirePermission('review_accounts'))
  .get('/accounts', validate('query', adminAccountListQuerySchema), async (c) =>
    c.json(await listAccounts(c.req.valid('query'))),
  )
  .get('/accounts/:id', validate('param', adminAccountIdParamSchema), async (c) =>
    c.json(await getAccountDetail(c.req.valid('param').id)),
  )
  .post('/accounts/:id/validate', validate('param', adminAccountIdParamSchema), async (c) =>
    c.json(await validateAccount(requireUser(c.get('user')), c.req.valid('param').id)),
  )
  .post(
    '/accounts/:id/refuse',
    validate('param', adminAccountIdParamSchema),
    validate('json', refuseAccountBodySchema),
    async (c) =>
      c.json(
        await refuseAccount(
          requireUser(c.get('user')),
          c.req.valid('param').id,
          c.req.valid('json'),
        ),
      ),
  )
  .post('/accounts/:id/suspend', validate('param', adminAccountIdParamSchema), async (c) =>
    c.json(await suspendAccount(requireUser(c.get('user')), c.req.valid('param').id)),
  )
  .post('/accounts/:id/unsuspend', validate('param', adminAccountIdParamSchema), async (c) =>
    c.json(await unsuspendAccount(requireUser(c.get('user')), c.req.valid('param').id)),
  );
