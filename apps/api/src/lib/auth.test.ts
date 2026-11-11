import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import { db } from '../db/client';
import { user } from '../db/schema';
import { app } from '../index';
import { testOutbox, type MailMessage } from '../services/mail';
import { hasTestDatabase } from '../test/db';
import { redactAuthTokens, SIGN_IN_RATE_LIMIT } from './auth';

const ORIGIN = 'http://localhost:3000'; // = WEB_URL in vitest.config.ts
const PASSWORD = 'fake-password-1';

// Better Auth rate-limits per client IP (in memory): each test uses its own addresses.
let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `10.6.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`;
}

function uniqueEmail(prefix: string): string {
  return `${prefix}-${randomUUID()}@example.com`;
}

function authRequest(path: string, init: { method?: string; body?: unknown; cookie?: string }) {
  const headers: Record<string, string> = { origin: ORIGIN, 'x-forwarded-for': nextIp() };
  if (init.body !== undefined) headers['content-type'] = 'application/json';
  if (init.cookie) headers.cookie = init.cookie;
  return app.request(path.startsWith('http') ? path : `${ORIGIN}/api/auth${path}`, {
    method: init.method ?? 'POST',
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

function signUp(body: Record<string, unknown>) {
  return authRequest('/sign-up/email', {
    body: { name: 'Test User', password: PASSWORD, ...body },
  });
}

function signIn(email: string, password: string, ip?: string) {
  if (!ip) return authRequest('/sign-in/email', { body: { email, password } });
  return app.request(`${ORIGIN}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: { origin: ORIGIN, 'x-forwarded-for': ip, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

function lastMail(to: string, kind: MailMessage['kind']): MailMessage {
  const message = testOutbox.filter((m) => m.to === to && m.kind === kind).at(-1);
  if (!message) throw new Error(`no ${kind} mail for ${to}`);
  return message;
}

function linkIn(message: MailMessage): URL {
  const match = /https?:\/\/\S+/.exec(message.text);
  if (!match) throw new Error('no link in mail');
  return new URL(match[0]);
}

async function signUpAndVerify(email: string): Promise<void> {
  expect((await signUp({ email, role: 'student' })).status).toBe(200);
  const verify = await authRequest(linkIn(lastMail(email, 'verification')).href, { method: 'GET' });
  expect(verify.status).toBeLessThan(400);
}

function sessionCookie(response: Response): string {
  const cookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith('better-auth.session_token='));
  if (!cookie) throw new Error('no session cookie');
  return cookie.split(';')[0]!;
}

describe.skipIf(!hasTestDatabase)('auth: sign-up, verification, sign-in, reset (issue #6)', () => {
  it('signs up a student with status incomplete and sends a verification link', async () => {
    const email = uniqueEmail('student');
    const response = await signUp({ email, role: 'student' });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { user: Record<string, unknown> };
    expect(body.user).toMatchObject({
      email,
      emailVerified: false,
      role: 'student',
      status: 'incomplete',
    });
    expect(response.headers.getSetCookie()).toEqual([]);

    const link = linkIn(lastMail(email, 'verification'));
    expect(link.origin).toBe(ORIGIN);
    expect(link.pathname).toBe('/api/auth/verify-email');
  });

  it('signs up a teacher', async () => {
    const email = uniqueEmail('teacher');
    const response = await signUp({ email, role: 'teacher', locale: 'ar' });

    expect(response.status).toBe(200);
    const [row] = await db.select().from(user).where(eq(user.email, email));
    expect(row).toMatchObject({ role: 'teacher', status: 'incomplete', locale: 'ar' });
  });

  it('defaults to the student role when none is given', async () => {
    const email = uniqueEmail('default-role');
    expect((await signUp({ email })).status).toBe(200);

    const [row] = await db.select().from(user).where(eq(user.email, email));
    expect(row).toMatchObject({ role: 'student', status: 'incomplete' });
  });

  it.each(['admin', 'super_admin', 'owner'])(
    'refuses the role %s and creates no user',
    async (role) => {
      const email = uniqueEmail(`role-${role}`);
      const response = await signUp({ email, role });

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({ code: 'ROLE_NOT_ALLOWED' });
      expect(await db.select().from(user).where(eq(user.email, email))).toEqual([]);
      expect(testOutbox.some((m) => m.to === email)).toBe(false);
    },
  );

  it('ignores a status chosen by the client: the account starts incomplete', async () => {
    const email = uniqueEmail('status');
    const response = await signUp({ email, role: 'student', status: 'validated' });

    expect(response.status).toBe(200);
    const [row] = await db.select().from(user).where(eq(user.email, email));
    expect(row).toMatchObject({ status: 'incomplete' });
  });

  it('answers a sign-up for an existing email like a new one, without creating or mailing anything', async () => {
    // Better Auth hides which emails exist when verification is required (no 422).
    const email = uniqueEmail('duplicate');
    expect((await signUp({ email, role: 'student' })).status).toBe(200);
    const mailsBefore = testOutbox.length;

    const again = await signUp({ email, role: 'teacher' });
    expect(again.status).toBe(200);
    expect(await db.select().from(user).where(eq(user.email, email))).toHaveLength(1);
    expect(testOutbox.length).toBe(mailsBefore);
  });

  it('refuses sign-in until the email is verified', async () => {
    const email = uniqueEmail('unverified');
    await signUp({ email, role: 'student' });

    const response = await signIn(email, PASSWORD);
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('lets the user sign in after following the verification link, with an httpOnly cookie', async () => {
    const email = uniqueEmail('verified');
    await signUpAndVerify(email);

    const [row] = await db.select().from(user).where(eq(user.email, email));
    expect(row?.emailVerified).toBe(true);

    const response = await signIn(email, PASSWORD);
    expect(response.status).toBe(200);
    const cookie = response.headers
      .getSetCookie()
      .find((value) => value.startsWith('better-auth.session_token='));
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    // 30-day session.
    expect(cookie).toMatch(/Max-Age=2592000/);

    const session = await authRequest('/get-session', {
      method: 'GET',
      cookie: sessionCookie(response),
    });
    expect(session.status).toBe(200);
    await expect(session.json()).resolves.toMatchObject({
      user: { email, role: 'student', status: 'incomplete' },
    });
  });

  it('refuses wrong credentials with 401', async () => {
    const email = uniqueEmail('wrong-password');
    await signUpAndVerify(email);

    const response = await signIn(email, 'not-the-password');
    expect(response.status).toBe(401);
  });

  it('does not let a signed-in user change their role or status', async () => {
    const email = uniqueEmail('escalate');
    await signUpAndVerify(email);
    const cookie = sessionCookie(await signIn(email, PASSWORD));

    for (const body of [{ role: 'super_admin' }, { role: 'teacher' }, { status: 'validated' }]) {
      const response = await authRequest('/update-user', { body, cookie });
      expect(response.status).toBe(400);
    }

    const [row] = await db.select().from(user).where(eq(user.email, email));
    expect(row).toMatchObject({ role: 'student', status: 'incomplete' });

    // Allowed fields still update.
    const ok = await authRequest('/update-user', { body: { locale: 'ar' }, cookie });
    expect(ok.status).toBe(200);
  });

  it('resets the password through the emailed link: old password fails, new one works', async () => {
    const email = uniqueEmail('reset');
    await signUpAndVerify(email);

    const request = await authRequest('/request-password-reset', {
      body: { email, redirectTo: '/reset-password' },
    });
    expect(request.status).toBe(200);

    const link = linkIn(lastMail(email, 'password_reset'));
    expect(link.origin).toBe(ORIGIN);
    const token = link.pathname.split('/').at(-1)!;
    expect(link.pathname).toBe(`/api/auth/reset-password/${token}`);

    const newPassword = 'fake-password-2';
    const reset = await authRequest('/reset-password', { body: { token, newPassword } });
    expect(reset.status).toBe(200);

    expect((await signIn(email, PASSWORD)).status).toBe(401);
    expect((await signIn(email, newPassword)).status).toBe(200);

    // A reset token works once.
    const again = await authRequest('/reset-password', {
      body: { token, newPassword: 'fake-password-3' },
    });
    expect(again.status).toBe(400);
  });

  // 22 password checks (scrypt): give it more than the default 5 s on a busy machine.
  it('answers 429 after 20 failed sign-ins in a row', async () => {
    const email = uniqueEmail('rate-limit');
    await signUpAndVerify(email);
    const ip = '10.66.0.1';

    expect(SIGN_IN_RATE_LIMIT.max).toBe(20);
    for (let attempt = 1; attempt <= SIGN_IN_RATE_LIMIT.max; attempt += 1) {
      expect((await signIn(email, `wrong-password-${attempt}`, ip)).status).toBe(401);
    }

    const blocked = await signIn(email, PASSWORD, ip);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('x-retry-after')).toBeTruthy();

    // Another client is not affected.
    expect((await signIn(email, PASSWORD, '10.66.0.2')).status).toBe(200);
  }, 30_000);

  it('never writes verification or reset tokens to the request log', async () => {
    const email = uniqueEmail('log');
    await signUp({ email, role: 'student' });
    await authRequest('/request-password-reset', { body: { email } });
    const verifyLink = linkIn(lastMail(email, 'verification'));
    const resetLink = linkIn(lastMail(email, 'password_reset'));
    const resetToken = resetLink.pathname.split('/').at(-1)!;

    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      await authRequest(verifyLink.href, { method: 'GET' });
      await authRequest(resetLink.href, { method: 'GET' });
      const lines = log.mock.calls.map((call) => String(call[0]));
      expect(lines.some((line) => line.includes('/verify-email'))).toBe(true);
      expect(lines.some((line) => line.includes('/reset-password/'))).toBe(true);
      for (const line of lines) {
        expect(line).not.toContain(verifyLink.searchParams.get('token')!);
        expect(line).not.toContain(resetToken);
      }
    } finally {
      log.mockRestore();
    }
  });
});

describe('redactAuthTokens', () => {
  it('hides tokens in query strings and reset paths', () => {
    expect(redactAuthTokens('<-- GET /api/auth/verify-email?token=abc.def&callbackURL=%2F')).toBe(
      '<-- GET /api/auth/verify-email?token=[redacted]&callbackURL=%2F',
    );
    expect(redactAuthTokens('--> GET /api/auth/reset-password/xyz?callbackURL=%2Fr 302 3ms')).toBe(
      '--> GET /api/auth/reset-password/[redacted]?callbackURL=%2Fr 302 3ms',
    );
    expect(redactAuthTokens('<-- GET /api/courses?page=2')).toBe('<-- GET /api/courses?page=2');
  });
});
