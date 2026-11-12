import { describe, expect, it } from 'vitest';
import { BRAND, escapeHtml, renderMail } from './templates';
import type { MailData, MailKind, MailLocale } from './types';

// Every interpolated value carries HTML that must come out escaped.
const EVIL = '<script>alert("x")</script> & \'quote\'';
const URL_WITH_QUERY = 'https://example.com/path?token=fake-token&next=/a"b';

const samples: { [K in MailKind]: MailData[K] } = {
  verification: { url: URL_WITH_QUERY },
  password_reset: { url: URL_WITH_QUERY },
  account_validated: {},
  account_refused: { comment: `Carte illisible\n${EVIL}` },
  course_published: { courseTitle: `Cardiologie ${EVIL}`, courseUrl: URL_WITH_QUERY },
  course_refused: { courseTitle: `Cardiologie ${EVIL}`, comment: `Trop court ${EVIL}` },
  course_unpublished: { courseTitle: `Cardiologie ${EVIL}`, comment: `Erreur ${EVIL}` },
  opportunity_published: { title: `Stage ${EVIL}`, url: URL_WITH_QUERY },
  opportunity_refused: { title: `Stage ${EVIL}`, comment: `Hors sujet ${EVIL}` },
  admin_invite: { url: URL_WITH_QUERY, permissions: ['review_accounts', 'review_courses'] },
};

/** Values each kind must show in its text and (escaped) HTML. */
function expectedValues(kind: MailKind): string[] {
  const data = samples[kind] as Record<string, unknown>;
  return Object.entries(data)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([, value]) => value);
}

const kinds = Object.keys(samples) as MailKind[];
const locales: MailLocale[] = ['fr', 'ar'];

describe('mail templates', () => {
  for (const locale of locales) {
    for (const kind of kinds) {
      it(`renders ${kind} in ${locale}`, () => {
        const mail = renderMail(kind, locale, `Amina ${EVIL}`, samples[kind]);

        expect(mail.subject.trim()).not.toBe('');
        expect(mail.subject).toContain(BRAND);
        expect(mail.subject).not.toContain('\n');
        expect(mail.text).toContain('Amina');

        for (const value of expectedValues(kind)) {
          expect(mail.text).toContain(value.split('\n')[0]);
          expect(mail.html).toContain(escapeHtml(value.split('\n')[0]!));
        }

        // No interpolated value reaches the HTML unescaped.
        expect(mail.html).not.toContain('<script>');
        expect(mail.html).not.toContain('a"b');
        expect(mail.html).toContain(`lang="${locale}"`);
        expect(mail.html).toContain(locale === 'ar' ? 'dir="rtl"' : 'dir="ltr"');
      });
    }
  }

  it('keeps line breaks of a comment in text and HTML', () => {
    const mail = renderMail('account_refused', 'fr', 'Amina', { comment: 'Ligne 1\nLigne 2' });
    expect(mail.text).toContain('> Ligne 1\n> Ligne 2');
    expect(mail.html).toContain('Ligne 1<br>Ligne 2');
  });

  it('writes an Arabic refusal in Arabic with the comment', () => {
    const mail = renderMail('account_refused', 'ar', 'أمينة', { comment: 'البطاقة غير واضحة' });
    expect(mail.subject).toContain('لم يتم قبول حسابك');
    expect(mail.text).toContain('مرحبًا أمينة');
    expect(mail.text).toContain('البطاقة غير واضحة');
    expect(mail.html).toContain('<html lang="ar" dir="rtl">');
  });

  it('lists admin permissions in the recipient language', () => {
    const data: MailData['admin_invite'] = {
      url: 'https://example.com/reset',
      permissions: ['review_accounts', 'review_opportunities'],
    };
    const fr = renderMail('admin_invite', 'fr', 'Karim', data);
    expect(fr.text).toContain('- Validation des comptes');
    expect(fr.text).toContain('- Modération des opportunités');
    expect(fr.text).not.toContain('Validation des cours');

    const ar = renderMail('admin_invite', 'ar', 'Karim', data);
    expect(ar.text).toContain('- مراجعة الحسابات');
    expect(ar.html).toContain('<li>مراجعة الفرص</li>');
    expect(ar.text).not.toContain('review_');

    const none = renderMail('admin_invite', 'fr', 'Karim', { ...data, permissions: [] });
    expect(none.text).toContain('- Aucune');
  });

  it('collapses line breaks in a title used in the subject', () => {
    const mail = renderMail('course_refused', 'fr', 'Amina', {
      courseTitle: 'Titre\r\nBcc: x@example.com',
      comment: 'Non',
    });
    expect(mail.subject).not.toMatch(/[\r\n]/);
  });

  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });
});
