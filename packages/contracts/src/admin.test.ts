import { describe, expect, it } from 'vitest';
import {
  adminAccountDetailSchema,
  adminAccountListQuerySchema,
  adminAccountListSchema,
  adminFixtures,
  importPlaylistBodySchema,
  importPlaylistResultSchema,
  refuseAccountBodySchema,
} from './admin';

describe('admin contracts', () => {
  it('fixtures match their schemas', () => {
    expect(importPlaylistResultSchema.parse(adminFixtures.importPlaylistResult)).toEqual(
      adminFixtures.importPlaylistResult,
    );
    expect(adminAccountListSchema.parse(adminFixtures.accountList)).toEqual(
      adminFixtures.accountList,
    );
    expect(adminAccountDetailSchema.parse(adminFixtures.accountDetail)).toEqual(
      adminFixtures.accountDetail,
    );
  });

  it('defaults the account queue to pending and rejects admin roles', () => {
    expect(adminAccountListQuerySchema.parse({})).toEqual({
      page: 1,
      pageSize: 20,
      status: 'pending',
    });
    expect(
      adminAccountListQuerySchema.parse({ role: 'teacher', status: 'suspended', page: '2' }),
    ).toEqual({ role: 'teacher', status: 'suspended', page: 2, pageSize: 20 });
    expect(adminAccountListQuerySchema.safeParse({ role: 'admin' }).success).toBe(false);
    expect(adminAccountListQuerySchema.safeParse({ status: 'nope' }).success).toBe(false);
  });

  it('requires a non-empty refusal comment', () => {
    expect(refuseAccountBodySchema.parse({ comment: '  Illisible  ' })).toEqual({
      comment: 'Illisible',
    });
    expect(refuseAccountBodySchema.safeParse({ comment: '   ' }).success).toBe(false);
    expect(refuseAccountBodySchema.safeParse({}).success).toBe(false);
  });

  it('validates the playlist import body', () => {
    const fieldId = '6f1c2a8e-3b4d-4c5e-8f60-718293a4b5c6';
    expect(
      importPlaylistBodySchema.parse({ playlistUrl: '  PLabc  ', fieldId, academicYear: 2 }),
    ).toEqual({ playlistUrl: 'PLabc', fieldId, academicYear: 2 });
    expect(importPlaylistBodySchema.safeParse({ playlistUrl: 'x', fieldId: 'nope' }).success).toBe(
      false,
    );
    expect(
      importPlaylistBodySchema.safeParse({ playlistUrl: 'x', fieldId, academicYear: 8 }).success,
    ).toBe(false);
    expect(importPlaylistBodySchema.safeParse({ playlistUrl: '', fieldId }).success).toBe(false);
  });
});
