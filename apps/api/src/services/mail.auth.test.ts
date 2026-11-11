import { randomUUID } from 'node:crypto';
import { inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { db } from '../db/client';
import { user } from '../db/schema';
import { app } from '../index';
import { hasTestDatabase } from '../test/db';
import { testOutbox } from './mail';

const ORIGIN = 'http://localhost:3000'; // = WEB_URL in vitest.config.ts

describe.skipIf(!hasTestDatabase)('Better Auth emails use the user locale', () => {
  const emails: string[] = [];

  afterAll(async () => {
    if (emails.length > 0) await db.delete(user).where(inArray(user.email, emails));
  });

  async function signUp(locale?: string): Promise<string> {
    const email = `mail-${locale ?? 'default'}-${randomUUID()}@example.com`;
    emails.push(email);
    const response = await app.request(`${ORIGIN}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        origin: ORIGIN,
        'x-forwarded-for': `10.26.0.${emails.length}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ name: 'Amina', email, password: 'fake-password-1', locale }),
    });
    expect(response.status).toBe(200);
    return email;
  }

  it('sends the verification email in Arabic to an Arabic user', async () => {
    const email = await signUp('ar');
    const mail = testOutbox.filter((m) => m.to === email && m.kind === 'verification').at(-1);
    expect(mail?.locale).toBe('ar');
    expect(mail?.subject).toContain('أكّد بريدك الإلكتروني');
    expect(mail?.html).toContain('dir="rtl"');
    expect(mail?.text).toMatch(/https?:\/\/\S+\/api\/auth\/verify-email\?token=/);
  });

  it('falls back to French', async () => {
    const email = await signUp();
    const mail = testOutbox.filter((m) => m.to === email && m.kind === 'verification').at(-1);
    expect(mail?.locale).toBe('fr');
    expect(mail?.subject).toContain('Confirmez votre adresse e-mail');
  });
});
