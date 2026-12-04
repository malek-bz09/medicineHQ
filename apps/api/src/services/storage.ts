import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../env';

/**
 * Cloudflare R2 through the S3 API (spec §8). Signing is local (no network
 * call). Signed URLs are bearer secrets: never log them.
 *
 * Modules go through `Storage` (signed GET, signed PUT, HeadObject), never the
 * S3 client, so tests can replace it with `setStorageForTests`.
 */

/** Default lifetime of a signed GET (spec §8: 5 minutes). */
export const SIGNED_DOWNLOAD_TTL_SEC = 300;

/** Default lifetime of a signed PUT (uploads, spec §8). */
export const SIGNED_UPLOAD_TTL_SEC = 600;

export type SignDownloadInput = { bucket: string; key: string; expiresInSec: number };

export type SignUploadInput = {
  bucket: string;
  key: string;
  contentType: string;
  /** Exact body size in bytes; signed as Content-Length. */
  size: number;
  expiresInSec: number;
};

export type HeadObjectInput = { bucket: string; key: string };

/** What HeadObject reports about a stored object. */
export type StoredObject = { size: number; contentType: string | null };

export interface Storage {
  signDownload(input: SignDownloadInput): Promise<string>;
  signUpload(input: SignUploadInput): Promise<string>;
  /** Null when the object does not exist. */
  headObject(input: HeadObjectInput): Promise<StoredObject | null>;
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
    signUpload: ({ bucket, key, contentType, size, expiresInSec }) =>
      getSignedUrl(
        getClient(),
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          ContentType: contentType,
          ContentLength: size,
        }),
        {
          expiresIn: expiresInSec,
          // The browser must send this exact type and size, or R2 rejects the PUT.
          signableHeaders: new Set(['content-type', 'content-length']),
        },
      ),
    headObject: async ({ bucket, key }) => {
      try {
        const head = await getClient().send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return { size: head.ContentLength ?? 0, contentType: head.ContentType ?? null };
      } catch (error) {
        if (isNotFound(error)) return null;
        throw error;
      }
    },
  };
}

function isNotFound(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { name, $metadata } = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return name === 'NotFound' || name === 'NoSuchKey' || $metadata?.httpStatusCode === 404;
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

/** Signed PUT URL for a browser upload, valid `expiresInSec` (default 600 s). */
export async function signedUploadUrl(input: {
  key: string;
  contentType: string;
  size: number;
  expiresInSec?: number;
  bucket?: string;
}): Promise<string> {
  return storage.signUpload({
    bucket: input.bucket ?? env.S3_BUCKET,
    key: input.key,
    contentType: input.contentType,
    size: input.size,
    expiresInSec: input.expiresInSec ?? SIGNED_UPLOAD_TTL_SEC,
  });
}

/** HeadObject on an uploaded key (default bucket `S3_BUCKET`); null when it does not exist. */
export async function headUploadedObject(
  key: string,
  options: { bucket?: string } = {},
): Promise<StoredObject | null> {
  return storage.headObject({ bucket: options.bucket ?? env.S3_BUCKET, key });
}
