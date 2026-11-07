import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '../db/client';
import { env } from '../env';

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.WEB_URL],
  database: drizzleAdapter(db, { provider: 'pg' }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'student',
        input: true,
      },
      status: {
        type: 'string',
        required: false,
        defaultValue: 'incomplete',
        input: false,
      },
      locale: {
        type: 'string',
        required: false,
        defaultValue: 'fr',
        input: true,
      },
    },
  },
  // TODO: databaseHooks.user.create.before — reject any role except student/teacher.
  // TODO: emailVerification / resetPassword senders through services/mail.ts.
  // TODO: rate limiting is Better Auth's built-in limiter (defaults are fine).
});
