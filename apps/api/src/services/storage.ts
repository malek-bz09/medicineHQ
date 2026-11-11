import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../env';

/**
 * Cloudflare R2 through the S3 API (spec §8). Signing is local (no network
 * call). Signed URLs are bearer secrets: never log them.
 *
 * Extend `Storage` (presigned PUT, HeadObject) rather than calling the S3
 * client from modules, so tests can replace it with `setStorageForTests`.
 */

/** Default lifetime of a signed GET (spec §8: 5 minutes). */
export const SIGNED_DOWNLOAD_TTL_SEC = 300;

export type SignDownloadInput = { bucket: string; key: string; expiresInSec: number };

export interface Storage {
  signDownload(input: SignDownloadInput): Promise<string>;
}

let client: S3Client | undefined;

/** The shared R2 client, built on first use. */
export function s3Client(): S3Client {
  client ??= new S3Client({
    region: 'auto',
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  });
  return client;
}

export function createS3Storage(getClient: () => S3Client = s3Client): Storage {
  return {
    signDownload: ({ bucket, key, expiresInSec }) =>
      getSignedUrl(getClient(), new GetObjectCommand({ Bucket: bucket, Key: key }), {
        expiresIn: expiresInSec,
      }),
  };
}

let storage: Storage = createS3Storage();

/** Replaces the storage implementation; returns the previous one so tests can restore it. */
export function setStorageForTests(next: Storage): Storage {
  const previous = storage;
  storage = next;
  return previous;
}

/** Signed GET URL for a private object, valid `expiresInSec` (default 300 s). */
export async function signedDownloadUrl(
  key: string,
  options: { expiresInSec?: number; bucket?: string } = {},
): Promise<string> {
  return storage.signDownload({
    bucket: options.bucket ?? env.S3_BUCKET,
    key,
    expiresInSec: options.expiresInSec ?? SIGNED_DOWNLOAD_TTL_SEC,
  });
}
