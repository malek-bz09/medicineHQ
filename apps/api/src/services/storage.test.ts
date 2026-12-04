import type { S3Client } from '@aws-sdk/client-s3';
import { describe, expect, it } from 'vitest';
import { createFakeStorage } from '../test/storage';
import {
  createS3Storage,
  headUploadedObject,
  setStorageForTests,
  signedDownloadUrl,
  signedUploadUrl,
  type SignDownloadInput,
} from './storage';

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
      ...createFakeStorage(),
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

describe('signedUploadUrl', () => {
  it('signs a 10-minute PUT that binds the content type and length, locally', async () => {
    const url = new URL(
      await signedUploadUrl({
        key: 'documents/u1/a.pdf',
        contentType: 'application/pdf',
        size: 1234,
      }),
    );
    expect(`${url.origin}${url.pathname}`).toBe(
      'http://localhost:9000/test-private/documents/u1/a.pdf',
    );
    expect(url.searchParams.get('X-Amz-Expires')).toBe('600');
    const signedHeaders = url.searchParams.get('X-Amz-SignedHeaders')?.split(';') ?? [];
    expect(signedHeaders).toEqual(
      expect.arrayContaining(['content-length', 'content-type', 'host']),
    );
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('headUploadedObject', () => {
  function clientAnswering(answer: () => Promise<unknown>) {
    const sent: unknown[] = [];
    const client = {
      send: (command: { input: unknown }) => {
        sent.push(command.input);
        return answer();
      },
    } as unknown as S3Client;
    return { storage: createS3Storage(() => client), sent };
  }

  it('reports size and type, null for a missing object, and rethrows other errors', async () => {
    const found = clientAnswering(() =>
      Promise.resolve({ ContentLength: 42, ContentType: 'application/pdf' }),
    );
    expect(await found.storage.headObject({ bucket: 'b', key: 'k' })).toEqual({
      size: 42,
      contentType: 'application/pdf',
    });
    expect(found.sent).toEqual([{ Bucket: 'b', Key: 'k' }]);

    const missing = clientAnswering(() =>
      Promise.reject(Object.assign(new Error('NotFound'), { name: 'NotFound' })),
    );
    expect(await missing.storage.headObject({ bucket: 'b', key: 'k' })).toBeNull();

    const failing = clientAnswering(() => Promise.reject(new Error('network down')));
    await expect(failing.storage.headObject({ bucket: 'b', key: 'k' })).rejects.toThrow(
      'network down',
    );
  });

  it('uses the private bucket by default through the test seam', async () => {
    const fake = createFakeStorage();
    fake.put('documents/u1/a.pdf', { size: 1, contentType: 'application/pdf' });
    const previous = setStorageForTests(fake);
    try {
      expect(await headUploadedObject('documents/u1/a.pdf')).toEqual({
        size: 1,
        contentType: 'application/pdf',
      });
      expect(await headUploadedObject('documents/u1/a.pdf', { bucket: 'test-public' })).toBeNull();
      expect(fake.heads).toEqual([
        { bucket: 'test-private', key: 'documents/u1/a.pdf' },
        { bucket: 'test-public', key: 'documents/u1/a.pdf' },
      ]);
    } finally {
      setStorageForTests(previous);
    }
  });
});
