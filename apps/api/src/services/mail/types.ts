import type { Permission } from '@mhq/contracts';

export type MailLocale = 'fr' | 'ar';

export type MailRecipient = { email: string; name: string; locale: MailLocale };

/** Template data per mail kind (spec §7 Emails). */
export type MailData = {
  verification: { url: string };
  password_reset: { url: string };
  account_validated: Record<string, never>;
  account_refused: { comment: string };
  course_published: { courseTitle: string; courseUrl: string };
  course_refused: { courseTitle: string; comment: string };
  course_unpublished: { courseTitle: string; comment: string };
  opportunity_published: { title: string; url: string };
  opportunity_refused: { title: string; comment: string };
  admin_invite: { url: string; permissions: Permission[] };
};

export type MailKind = keyof MailData;

/** A rendered email, ready for a driver. */
export type RenderedMail = { subject: string; text: string; html: string };
