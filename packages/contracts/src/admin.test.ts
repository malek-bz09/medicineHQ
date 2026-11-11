import { describe, expect, it } from 'vitest';
import { adminFixtures, importPlaylistBodySchema, importPlaylistResultSchema } from './admin';

describe('admin contracts', () => {
  it('fixtures match their schemas', () => {
    expect(importPlaylistResultSchema.parse(adminFixtures.importPlaylistResult)).toEqual(
      adminFixtures.importPlaylistResult,
    );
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
