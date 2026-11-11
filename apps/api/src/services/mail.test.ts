import { describe, expect, it, vi } from 'vitest';
import {
  createMailer,
  mailDriverFor,
  mailer,
  maskEmail,
  testOutbox,
  type MailMessage,
} from './mail';

const message: MailMessage = {
  kind: 'verification',
  to: 'amina@example.com',
  subject: 'Verify your email',
  text: 'Verify your email:\n https://example.com/api/auth/verify-email?token=fake-token',
};

describe('mail service', () => {
  it('chooses the driver from NODE_ENV and MAIL_LOG_LINKS', () => {
    expect(mailDriverFor({ nodeEnv: 'test', logLinks: true })).toBe('outbox');
    expect(mailDriverFor({ nodeEnv: 'development', logLinks: false })).toBe('log');
    expect(mailDriverFor({ nodeEnv: 'production', logLinks: true })).toBe('log');
    expect(mailDriverFor({ nodeEnv: 'production', logLinks: false })).toBe('disabled');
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
