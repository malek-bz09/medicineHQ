import { describe, expect, it } from 'vitest';
import { setStorageForTests, signedDownloadUrl, type SignDownloadInput } from './storage';

describe('signedDownloadUrl', () => {
  it('signs a path-style GET on the private bucket for 5 minutes, locally', async () => {
    // The real S3 signer: signing is pure computation, no network call.
    const url = new URL(await signedDownloadUrl('documents/u1/card.pdf'));
    expect(`${url.origin}${url.pathname}`).toBe(
      'http://localhost:9000/test-private/documents/u1/card.pdf',
    );
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('honours a bucket and lifetime override and the test seam', async () => {
    const calls: SignDownloadInput[] = [];
    const previous = setStorageForTests({
      signDownload: (input) => {
        calls.push(input);
        return Promise.resolve('https://signed.test/fake');
      },
    });
    try {
      expect(await signedDownloadUrl('k', { bucket: 'other', expiresInSec: 60 })).toBe(
        'https://signed.test/fake',
      );
      expect(calls).toEqual([{ bucket: 'other', key: 'k', expiresInSec: 60 }]);
    } finally {
      setStorageForTests(previous);
    }
  });
});
