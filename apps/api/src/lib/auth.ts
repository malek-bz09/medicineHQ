import {
  localeSchema,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  signUpRoleSchema,
} from '@mhq/contracts';
import { AsyncLocalStorage } from 'node:async_hooks';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { db } from '../db/client';
import { env } from '../env';
import { notify, type MailRecipient } from '../services/mail';

const DAY_IN_SECONDS = 60 * 60 * 24;

/**
 * Silent Better Auth calls (admin invites, issue #42). Inside `silentAuthCalls.run(...)`,
 * `sendVerificationEmail` sends nothing and `sendResetPassword` stores the reset URL in the
 * store instead of emailing it. The store lives in an AsyncLocalStorage, so only server code
 * that wraps its own `auth.api.*` call can enable it: an HTTP request to /api/auth/* never
 * runs inside it and always gets the normal emails.
 */
type SilentAuthCall = { resetUrl?: string };
const silentAuthCalls = new AsyncLocalStorage<SilentAuthCall>();

/** Sign-in throttle per client IP: the 21st attempt within the window gets 429 (issue #6). */
export const SIGN_IN_RATE_LIMIT = { window: 15 * 60, max: 20 } as const;

/**
 * Hides verification and reset tokens in a request log line: Better Auth puts them in
 * the URL (`/verify-email?token=…`, `/reset-password/<token>`), and the request logger
 * prints the URL (spec §13: never log tokens or links).
 */
export function redactAuthTokens(line: string): string {
  return line
    .replace(/([?&]token=)[^&\s]+/g, '$1[redacted]')
    .replace(/(\/reset-password\/)[^?\s]+/g, '$1[redacted]');
}

/** The user's locale for emails, `fr` when missing or unknown. */
function recipient(user: { email: string; name: string; locale?: unknown }): MailRecipient {
  const locale = localeSchema.safeParse(user.locale);
  return { email: user.email, name: user.name, locale: locale.success ? locale.data : 'fr' };
}

function roleNotAllowed() {
  return new APIError('BAD_REQUEST', {
    code: 'ROLE_NOT_ALLOWED',
    message: 'Role not allowed at sign-up',
  });
}

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  basePath: '/api/auth',
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.WEB_URL],
  database: drizzleAdapter(db, { provider: 'pg' }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const silent = silentAuthCalls.getStore();
      if (silent) {
        silent.resetUrl = url;
        return;
      }
      await notify('password_reset', recipient(user), { url });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    // The user signs in themselves after verifying (spec §4 sign-up flow), so a
    // verification link (logged in development/staging) never grants a session.
    autoSignInAfterVerification: false,
    sendVerificationEmail: async ({ user, url }) => {
      if (silentAuthCalls.getStore()) return;
      await notify('verification', recipient(user), { url });
    },
  },

  session: {
    expiresIn: 30 * DAY_IN_SECONDS,
    updateAge: DAY_IN_SECONDS,
  },

  advanced: {
    useSecureCookies: env.NODE_ENV === 'production',
    defaultCookieAttributes: { sameSite: 'lax', httpOnly: true },
  },

  // In-memory storage: one API instance on Railway; counters reset on restart.
  rateLimit: {
    enabled: true,
    storage: 'memory',
    customRules: {
      '/sign-in/email': SIGN_IN_RATE_LIMIT,
    },
  },

  user: {
    additionalFields: {
      // Input only at sign-up: databaseHooks below refuse it on any update request.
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

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const role = signUpRoleSchema.safeParse(user.role ?? 'student');
          if (!role.success) throw roleNotAllowed();

          const locale = localeSchema.safeParse(user.locale ?? 'fr');
          if (!locale.success) {
            throw new APIError('BAD_REQUEST', {
              code: 'INVALID_LOCALE',
              message: 'Invalid locale',
            });
          }

          return { data: { ...user, role: role.data, locale: locale.data, status: 'incomplete' } };
        },
      },
      update: {
        before: async (user, context) => {
          // Better Auth's update endpoints (e.g. /update-user) may not change role or status.
          // Our own services update these columns through Drizzle, not through Better Auth.
          if (context && ('role' in user || 'status' in user)) {
            throw new APIError('BAD_REQUEST', {
              code: 'FIELD_NOT_ALLOWED',
              message: 'Role and status cannot be changed here',
            });
          }

          if ('locale' in user && !localeSchema.safeParse(user.locale).success) {
            throw new APIError('BAD_REQUEST', {
              code: 'INVALID_LOCALE',
              message: 'Invalid locale',
            });
          }
        },
      },
    },
  },
});

/**
 * Creates an email-and-password user through Better Auth's server API (so the password is
 * hashed its way) without sending the verification email. The caller sets role, status and
 * `emailVerified` itself. Returns the new user's id. When the email is already taken, Better
 * Auth answers with a synthetic user id that does not exist in the database (no enumeration),
 * so callers must guard their follow-up update on the returned id.
 */
export async function createUserSilently(body: {
  email: string;
  name: string;
  password: string;
}): Promise<string> {
  const { user } = await silentAuthCalls.run({}, () => auth.api.signUpEmail({ body }));
  return user.id;
}

/**
 * Builds a password-reset URL for an existing user without emailing it (admin invite, #42).
 *
 * Mechanism (Better Auth 1.7.18): `auth.api.requestPasswordReset` stores a
 * `reset-password:<token>` verification row and hands the URL
 * `<baseURL>/reset-password/<token>?callbackURL=<redirectTo>` to `sendResetPassword`. Run
 * inside `silentAuthCalls`, that callback stores the URL instead of sending the generic
 * reset email, and the caller sends its own email (`admin_invite`). The URL is the standard
 * one: GET redirects to `redirectTo?token=…`, and the token works with
 * `POST /api/auth/reset-password`. It expires like any reset link
 * (`resetPasswordTokenExpiresIn`, 1 hour by default); after that, the regular "forgot
 * password" flow issues a new one. Never log the URL: it carries the token.
 */
export async function createPasswordSetupUrl(email: string, redirectTo: string): Promise<string> {
  const store: SilentAuthCall = {};
  await silentAuthCalls.run(store, () =>
    auth.api.requestPasswordReset({ body: { email, redirectTo } }),
  );
  if (!store.resetUrl) throw new Error('createPasswordSetupUrl: no reset URL for this user');
  return store.resetUrl;
}
