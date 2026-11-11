import { describe, expect, it } from 'vitest';
import {
  adminMemberListSchema,
  createAdminSchema,
  superFixtures,
  updateAdminPermissionsSchema,
} from './super';

describe('super admin contracts', () => {
  it('fixtures match their schemas', () => {
    expect(adminMemberListSchema.parse(superFixtures.admins)).toEqual(superFixtures.admins);
  });

  it('normalises the email and removes duplicate permissions', () => {
    expect(
      createAdminSchema.parse({
        email: '  Nadia@Example.COM ',
        name: ' Nadia K. ',
        permissions: ['review_opportunities', 'review_opportunities'],
      }),
    ).toEqual({
      email: 'nadia@example.com',
      name: 'Nadia K.',
      permissions: ['review_opportunities'],
    });
  });

  it('accepts an empty permission set and rejects unknown permissions or bad emails', () => {
    expect(updateAdminPermissionsSchema.parse({ permissions: [] })).toEqual({ permissions: [] });
    expect(updateAdminPermissionsSchema.safeParse({ permissions: ['manage_admins'] }).success).toBe(
      false,
    );
    expect(createAdminSchema.safeParse({ email: 'nope', name: 'x', permissions: [] }).success).toBe(
      false,
    );
  });
});
