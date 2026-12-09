import { config } from 'dotenv';
import { z } from 'zod';

// Local development reads the repo-root .env; Docker/Railway inject variables.
config({ path: '../../.env', quiet: true });
config({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),

  DATABASE_URL: z.string().min(1),

  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  WEB_URL: z.string().url(),

  S3_ENDPOINT: z.string().url(),
  S3_BUCKET: z.string().min(1),
  S3_PUBLIC_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),

  YOUTUBE_API_KEY: z.string().min(1),
  // Playlist import only accepts playlists of this channel (@medecine-hqalgeria8353).
  YOUTUBE_CHANNEL_ID: z.string().min(1).default('UCVZ4kyhBHMdBFu33nZkg9lw'),
  RESEND_API_KEY: z.string().min(1),
  MAIL_FROM: z.string().min(1),
  // Log verification/reset links to stdout outside development (staging only, never production).
  // Optional override: `log`, `resend` or `disabled`. Unset: `log` in development or with
  // MAIL_LOG_LINKS=true, else `disabled` (no sending domain yet, D-13). Ignored in tests.
  MAIL_DRIVER: z.enum(['log', 'resend', 'disabled']).optional(),
  MAIL_LOG_LINKS: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),

  SEED_SUPER_ADMIN_EMAIL: z.string().email(),
  SEED_SUPER_ADMIN_PASSWORD: z.string().min(8),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:');
  console.error(z.prettifyError(parsed.error));
  throw new Error('Invalid environment configuration');
}

export const env = parsed.data;
export type Env = typeof env;
