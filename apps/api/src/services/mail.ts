import { env } from '../env';
import { renderMail } from './mail/templates';
import type { MailData, MailKind, MailLocale, MailRecipient } from './mail/types';

export type { MailData, MailKind, MailLocale, MailRecipient } from './mail/types';

/**
 * Mail service (spec §4, §7 Emails).
 * Drivers: `outbox` (NODE_ENV=test), `log` (development, or staging with MAIL_LOG_LINKS=true),
 * `resend` (Resend HTTP API, once a sending domain exists) and `disabled` (default in
 * production until then, D-13). Only the `log` driver ever writes a link to the log.
 */
export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  kind: MailKind;
  locale: MailLocale;
};

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

export type MailDriver = 'outbox' | 'log' | 'resend' | 'disabled';

/** Drivers that MAIL_DRIVER may select (the outbox is reserved for NODE_ENV=test). */
export type ConfigurableMailDriver = Exclude<MailDriver, 'outbox'>;

export type Log = (line: string) => void;

export type ResendOptions = {
  apiKey: string;
  from: string;
  fetch?: typeof fetch;
};

export const RESEND_ENDPOINT = 'https://api.resend.com/emails';

/** A non-2xx answer from the mail provider. The message holds no address, link or body. */
export class MailSendError extends Error {
  override name = 'MailSendError';
  constructor(readonly status: number) {
    super(`mail provider answered ${status}`);
  }
}

/** Messages sent in NODE_ENV=test, newest last. Tests read verification/reset links from here. */
export const testOutbox: MailMessage[] = [];

/** `amina@example.com` → `a***@example.com`. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at <= 0) return '***';
  return `${email[0]}***${email.slice(at)}`;
}

export function mailDriverFor(config: {
  nodeEnv: string;
  logLinks: boolean;
  driver?: ConfigurableMailDriver | undefined;
}): MailDriver {
  // Tests never reach a real provider, whatever MAIL_DRIVER says.
  if (config.nodeEnv === 'test') return 'outbox';
  if (config.driver) return config.driver;
  if (config.nodeEnv === 'development' || config.logLinks) return 'log';
  return 'disabled';
}

const defaultLog: Log = (line) => console.log(line);

export function createMailer(
  driver: MailDriver,
  log: Log = defaultLog,
  resend?: ResendOptions,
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
    case 'resend': {
      if (!resend) throw new Error('The resend mail driver needs an API key and a sender');
      const doFetch = resend.fetch ?? fetch;
      return {
        async send(message) {
          const response = await doFetch(RESEND_ENDPOINT, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resend.apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: resend.from,
              to: [message.to],
              subject: message.subject,
              text: message.text,
              ...(message.html === undefined ? {} : { html: message.html }),
            }),
          });
          if (!response.ok) throw new MailSendError(response.status);
        },
      };
    }
    case 'disabled':
      return {
        send(message) {
          log(`mail not configured: ${message.kind} to ${maskEmail(message.to)}`);
          return Promise.resolve();
        },
      };
  }
}

export type Notify = <K extends MailKind>(
  kind: K,
  to: MailRecipient,
  data: MailData[K],
) => Promise<void>;

/** Builds `notify` on a given mailer; exported for tests. */
export function createNotify(target: Mailer, log: Log = (line) => console.error(line)): Notify {
  return async (kind, to, data) => {
    try {
      const rendered = renderMail(kind, to.locale, to.name, data);
      await target.send({ kind, locale: to.locale, to: to.email, ...rendered });
    } catch (error) {
      // Never the address in clear, the link or the provider's body: name (and status) only.
      const name = error instanceof Error ? error.name : 'UnknownError';
      const status = error instanceof MailSendError ? ` (status ${error.status})` : '';
      log(`[mail] failed: ${kind} to ${maskEmail(to.email)}: ${name}${status}`);
    }
  };
}

const driver = mailDriverFor({
  nodeEnv: env.NODE_ENV,
  logLinks: env.MAIL_LOG_LINKS,
  driver: env.MAIL_DRIVER,
});

export const mailer: Mailer = createMailer(driver, defaultLog, {
  apiKey: env.RESEND_API_KEY,
  from: env.MAIL_FROM,
});

const defaultNotify: Notify = createNotify(mailer);

/**
 * Renders the template in the recipient's locale and sends it. Never throws: failures are
 * logged (masked email, kind, error name) and swallowed, so a status change is never rolled
 * back by mail. Call it after the transaction commits.
 */
export function notify<K extends MailKind>(
  kind: K,
  to: MailRecipient,
  data: MailData[K],
): Promise<void> {
  return defaultNotify(kind, to, data);
}
