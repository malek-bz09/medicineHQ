import type {
  HeadObjectInput,
  SignDownloadInput,
  SignUploadInput,
  Storage,
  StoredObject,
} from '../services/storage';

/** Marker in every fake signed URL, so tests can grep logs for leaks. */
export const FAKE_SIGNATURE = 'fake-signature-0123456789abcdef';

export type FakeStorage = Storage & {
  signedDownloads: SignDownloadInput[];
  signedUploads: SignUploadInput[];
  heads: HeadObjectInput[];
  /** Pretends an object was uploaded (`bucket` defaults to the test private bucket). */
  put(key: string, object: StoredObject, bucket?: string): void;
};

/**
 * In-memory `Storage` for `setStorageForTests`: signs nothing for real and
 * reports only the objects added with `put`.
 */
export function createFakeStorage(): FakeStorage {
  const objects = new Map<string, StoredObject>();
  const id = (bucket: string, key: string) => `${bucket}/${key}`;
  const fake: FakeStorage = {
    signedDownloads: [],
    signedUploads: [],
    heads: [],
    put(key, object, bucket = process.env.S3_BUCKET ?? 'test-private') {
      objects.set(id(bucket, key), object);
    },
    signDownload(input) {
      fake.signedDownloads.push(input);
      return Promise.resolve(
        `https://signed.test/${input.bucket}/${input.key}?ttl=${input.expiresInSec}&sig=${FAKE_SIGNATURE}`,
      );
    },
    signUpload(input) {
      fake.signedUploads.push(input);
      return Promise.resolve(
        `https://signed.test/${input.bucket}/${input.key}?put=1&ttl=${input.expiresInSec}&sig=${FAKE_SIGNATURE}`,
      );
    },
    headObject(input) {
      fake.heads.push(input);
      return Promise.resolve(objects.get(id(input.bucket, input.key)) ?? null);
    },
  };
  return fake;
}
