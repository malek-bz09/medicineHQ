import { z } from 'zod';
import { accountStatusSchema, permissionSchema } from './enums';

/**
 * Super admin contracts (spec §6 Super admin): the admin team and their
 * permissions. Every route requires the super admin role.
 */

/** A permission set: duplicates are removed, order is kept. Empty is allowed (spec §4). */
export const permissionSetSchema = z
  .array(permissionSchema)
  .max(permissionSchema.options.length * 2)
  .transform((permissions) => [...new Set(permissions)]);

/** POST /super/admins body. The email is trimmed and lowercased, as Better Auth stores it. */
export const createAdminSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  name: z.string().trim().min(1).max(100),
  permissions: permissionSetSchema,
});
export type CreateAdminBody = z.infer<typeof createAdminSchema>;

/** PUT /super/admins/:id/permissions body: replaces the whole set. */
export const updateAdminPermissionsSchema = z.object({ permissions: permissionSetSchema });
export type UpdateAdminPermissionsBody = z.infer<typeof updateAdminPermissionsSchema>;

/** `:id` of an admin route. User ids are Better Auth ids (text), not uuids. */
export const adminIdParamSchema = z.object({ id: z.string().min(1).max(64) });

/** One admin as the super admin sees it. `createdAt` is an ISO string. */
export const adminMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  status: accountStatusSchema,
  permissions: z.array(permissionSchema),
  createdAt: z.string(),
});
export type AdminMember = z.infer<typeof adminMemberSchema>;

/** GET /super/admins: bare array, newest first, not paginated. */
export const adminMemberListSchema = z.array(adminMemberSchema);
export type AdminMemberList = z.infer<typeof adminMemberListSchema>;

// Typed fixtures so the web app can build screens before the API is live.

export const superFixtures = {
  admins: [
    {
      id: 'Jx3k9QeT2mVb7LpA0sRy4uWz',
      name: 'Nadia K.',
      email: 'nadia@example.com',
      status: 'validated',
      permissions: ['review_opportunities'],
      createdAt: '2026-11-20T09:30:00.000Z',
    },
    {
      id: 'Pq8s1VnB5cXd2FgH6jKl9MzT',
      name: 'Yacine B.',
      email: 'yacine@example.com',
      status: 'suspended',
      permissions: ['review_accounts', 'review_courses'],
      createdAt: '2026-11-18T14:05:00.000Z',
    },
  ] satisfies AdminMemberList,
};
