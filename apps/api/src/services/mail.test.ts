import { describe, expect, it, vi } from 'vitest';
import {
  createMailer,
  createNotify,
  mailDriverFor,
  mailer,
  maskEmail,
  MailSendError,
  notify,
  RESEND_ENDPOINT,
  testOutbox,
  type MailMessage,
  type MailRecipient,
} from './mail';

const message: MailMessage = {
  kind: 'verification',
  locale: 'fr',
  to: 'amina@example.com',
  subject: 'Verify your email',
  text: 'Verify your email:\n https://example.com/api/auth/verify-email?token=fake-token',
  html: '<p>Verify</p>',
};

const resendOptions = { apiKey: 're_fake_key', from: 'Medecine HQ Algeria <no-reply@example.com>' };

describe('mail service', () => {
  it('chooses the driver from NODE_ENV and MAIL_LOG_LINKS', () => {
    expect(mailDriverFor({ nodeEnv: 'test', logLinks: true })).toBe('outbox');
    expect(mailDriverFor({ nodeEnv: 'development', logLinks: false })).toBe('log');
    expect(mailDriverFor({ nodeEnv: 'production', logLinks: true })).toBe('log');
    expect(mailDriverFor({ nodeEnv: 'production', logLinks: false })).toBe('disabled');
  });

  it('lets MAIL_DRIVER override the default, except in tests', () => {
    expect(mailDriverFor({ nodeEnv: 'production', logLinks: false, driver: 'resend' })).toBe(
      'resend',
    );
    expect(mailDriverFor({ nodeEnv: 'development', logLinks: false, driver: 'disabled' })).toBe(
      'disabled',
    );
    expect(mailDriverFor({ nodeEnv: 'production', logLinks: true, driver: 'resend' })).toBe(
      'resend',
    );
    expect(mailDriverFor({ nodeEnv: 'test', logLinks: false, driver: 'resend' })).toBe('outbox');
  });

  it('keeps messages in the test outbox in NODE_ENV=test', async () => {
    const before = testOutbox.length;
    await mailer.send(message);
    expect(testOutbox.slice(before)).toEqual([message]);
  });

  it('logs one line with the link in the log driver, with a masked address', async () => {
    const log = vi.fn();
    await createMailer('log', log).send(message);

    expect(log).toHaveBeenCalledTimes(1);
    const line = log.mock.calls[0]![0] as string;
    expect(line).not.toContain('\n');
    expect(line).toContain('https://example.com/api/auth/verify-email?token=fake-token');
    expect(line).toContain('a***@example.com');
    expect(line).not.toContain('amina@');
  });

  it('never logs the link or the address when mail is not configured', async () => {
    const log = vi.fn();
    await expect(
      createMailer('disabled', log).send({ ...message, kind: 'password_reset' }),
    ).resolves.toBeUndefined();

    expect(log).toHaveBeenCalledWith('mail not configured: password_reset to a***@example.com');
  });

  it('masks email addresses', () => {
    expect(maskEmail('amina@example.com')).toBe('a***@example.com');
    expect(maskEmail('not-an-email')).toBe('***');
  });
});

describe('resend driver', () => {
  it('posts the message to the Resend API with the key and sender', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(() =>
      Promise.resolve(new Response('{"id":"fake-id"}', { status: 200 })),
    );
    const log = vi.fn();
    await createMailer('resend', log, { ...resendOptions, fetch }).send(message);

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(RESEND_ENDPOINT);
    expect(RESEND_ENDPOINT).toBe('https://api.resend.com/emails');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({
      Authorization: 'Bearer re_fake_key',
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(init?.body as string)).toEqual({
      from: 'Medecine HQ Algeria <no-reply@example.com>',
      to: ['amina@example.com'],
      subject: 'Verify your email',
      text: message.text,
      html: '<p>Verify</p>',
    });
    // The resend driver never logs the link.
    expect(log).not.toHaveBeenCalled();
  });

  it('rejects with the status only when Resend answers an error', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(() =>
      Promise.resolve(new Response('{"message":"amina@example.com invalid"}', { status: 422 })),
    );
    const error = await createMailer('resend', vi.fn(), { ...resendOptions, fetch })
      .send(message)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(MailSendError);
    expect((error as MailSendError).status).toBe(422);
    expect((error as Error).message).not.toContain('amina');
  });

  it('needs an API key and a sender', () => {
    expect(() => createMailer('resend', vi.fn())).toThrow();
  });
});

describe('notify', () => {
  const amina: MailRecipient = { email: 'amina@example.com', name: 'Amina', locale: 'ar' };

  it('puts the locale-specific message in the test outbox', async () => {
    const before = testOutbox.length;
    await notify('account_refused', amina, { comment: 'Carte illisible' });
    await notify('account_refused', { ...amina, locale: 'fr' }, { comment: 'Carte illisible' });

    const [ar, fr] = testOutbox.slice(before);
    expect(ar).toMatchObject({ kind: 'account_refused', locale: 'ar', to: 'amina@example.com' });
    expect(ar!.subject).toContain('لم يتم قبول حسابك');
    expect(ar!.text).toContain('Carte illisible');
    expect(ar!.html).toContain('dir="rtl"');
    expect(fr).toMatchObject({ kind: 'account_refused', locale: 'fr' });
    expect(fr!.subject).toContain("Votre compte n'a pas été validé");
  });

  it('resolves and logs a masked failure when Resend is down', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(() =>
      Promise.reject(new TypeError('fetch failed')),
    );
    const log = vi.fn();
    const send = createNotify(createMailer('resend', log, { ...resendOptions, fetch }), log);

    await expect(
      send('password_reset', amina, { url: 'https://example.com/reset-password/fake-token' }),
    ).resolves.toBeUndefined();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledTimes(1);
    const line = log.mock.calls[0]![0] as string;
    expect(line).toBe('[mail] failed: password_reset to a***@example.com: TypeError');
    expect(line).not.toContain('amina@');
    expect(line).not.toContain('fake-token');
  });

  it('logs the status when Resend answers an error', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(() =>
      Promise.resolve(new Response('{}', { status: 500 })),
    );
    const log = vi.fn();
    await createNotify(createMailer('resend', log, { ...resendOptions, fetch }), log)(
      'account_validated',
      amina,
      {},
    );

    expect(log).toHaveBeenCalledWith(
      '[mail] failed: account_validated to a***@example.com: MailSendError (status 500)',
    );
  });
});
