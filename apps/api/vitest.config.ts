import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globalSetup: ['src/test/global-setup.ts'],
    // Database tests share one database: run files one after another.
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://mhq:mhq@localhost:5432/mhq_test',
      BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret',
      BETTER_AUTH_URL: 'http://localhost:3000',
      WEB_URL: 'http://localhost:3000',
      S3_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'test-private',
      S3_PUBLIC_BUCKET: 'test-public',
      S3_ACCESS_KEY_ID: 'test',
      S3_SECRET_ACCESS_KEY: 'test',
      YOUTUBE_API_KEY: 'test',
      RESEND_API_KEY: 'test',
      MAIL_FROM: 'test@example.com',
      SEED_SUPER_ADMIN_EMAIL: 'super@example.com',
      SEED_SUPER_ADMIN_PASSWORD: 'test-password',
    },
  },
});
