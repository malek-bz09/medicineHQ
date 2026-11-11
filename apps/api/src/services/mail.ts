import { env } from '../env';

/**
 * Mail service (spec §4, §7 Emails).
 * Drivers: `outbox` (tests), `log` (development, or staging with MAIL_LOG_LINKS=true)
 * and `disabled` (production until the Resend driver and localized templates land, #26).
 * Only the `log` driver ever writes a link to the log.
 */
export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  kind: 'verification' | 'password_reset';
};

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

export type MailDriver = 'outbox' | 'log' | 'disabled';

/** Messages sent in NODE_ENV=test, newest last. Tests read verification/reset links from here. */
export const testOutbox: MailMessage[] = [];

/** `amina@example.com` → `a***@example.com`. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at <= 0) return '***';
  return `${email[0]}***${email.slice(at)}`;
}

export function mailDriverFor(config: { nodeEnv: string; logLinks: boolean }): MailDriver {
  if (config.nodeEnv === 'test') return 'outbox';
  if (config.nodeEnv === 'development' || config.logLinks) return 'log';
  return 'disabled';
}

export function createMailer(
  driver: MailDriver,
  log: (line: string) => void = (line) => console.log(line),
): Mailer {
  switch (driver) {
    case 'outbox':
      return {
        send(message) {
          testOutbox.push(message);
          return Promise.resolve();
        },
      };
    case 'log':
      return {
        send(message) {
          // One line; the text holds the link (allowed in development and staging only).
          const text = message.text.replace(/\s+/g, ' ').trim();
          log(`[mail] ${message.kind} to ${maskEmail(message.to)}: ${text}`);
          return Promise.resolve();
        },
      };
    case 'disabled':
      return {
        send(message) {
          log(`mail not configured: ${message.kind} to ${maskEmail(message.to)}`);
          return Promise.resolve();
        },
      };
  }
}

export const mailer: Mailer = createMailer(
  mailDriverFor({ nodeEnv: env.NODE_ENV, logLinks: env.MAIL_LOG_LINKS }),
);
