import type { Permission } from '@mhq/contracts';
import type { MailData, MailKind, MailLocale, RenderedMail } from './types';

export const BRAND = 'Medecine HQ Algeria';

/** One piece of an email body. Every string is plain text; the HTML layout escapes it. */
type Block =
  | { type: 'p'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'action'; label: string; url: string };

type Content = { subject: string; blocks: Block[] };

type Templates = { [K in MailKind]: (data: MailData[K]) => Content };

const p = (text: string): Block => ({ type: 'p', text });
const quote = (text: string): Block => ({ type: 'quote', text });
const action = (label: string, url: string): Block => ({ type: 'action', label, url });

export const PERMISSION_LABELS: Record<MailLocale, Record<Permission, string>> = {
  fr: {
    review_accounts: 'Validation des comptes',
    review_courses: 'Validation des cours',
    review_opportunities: 'Modération des opportunités',
  },
  ar: {
    review_accounts: 'مراجعة الحسابات',
    review_courses: 'مراجعة الدروس',
    review_opportunities: 'مراجعة الفرص',
  },
};

const fr: Templates = {
  verification: ({ url }) => ({
    subject: `Confirmez votre adresse e-mail – ${BRAND}`,
    blocks: [
      p(`Merci de votre inscription sur ${BRAND}. Confirmez votre adresse e-mail pour continuer.`),
      action('Confirmer mon adresse e-mail', url),
      p("Si vous n'avez pas créé de compte, ignorez cet e-mail."),
    ],
  }),
  password_reset: ({ url }) => ({
    subject: `Réinitialisez votre mot de passe – ${BRAND}`,
    blocks: [
      p('Vous avez demandé à réinitialiser votre mot de passe.'),
      action('Choisir un nouveau mot de passe', url),
      p("Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail."),
    ],
  }),
  account_validated: () => ({
    subject: `Votre compte est validé – ${BRAND}`,
    blocks: [
      p('Bonne nouvelle : votre compte a été validé par notre équipe.'),
      p('Vous avez maintenant accès à toute la plateforme.'),
    ],
  }),
  account_refused: ({ comment }) => ({
    subject: `Votre compte n'a pas été validé – ${BRAND}`,
    blocks: [
      p("Votre compte n'a pas été validé. Commentaire de l'équipe :"),
      quote(comment),
      p('Vous pouvez corriger vos informations et les soumettre à nouveau.'),
    ],
  }),
  course_published: ({ courseTitle, courseUrl }) => ({
    subject: `Votre cours « ${courseTitle} » est publié – ${BRAND}`,
    blocks: [
      p(`Votre cours « ${courseTitle} » a été validé et publié.`),
      action('Voir le cours', courseUrl),
    ],
  }),
  course_refused: ({ courseTitle, comment }) => ({
    subject: `Votre cours « ${courseTitle} » n'a pas été publié – ${BRAND}`,
    blocks: [
      p(`Votre cours « ${courseTitle} » n'a pas été publié. Commentaire de l'équipe :`),
      quote(comment),
      p('Vous pouvez le modifier et le soumettre à nouveau.'),
    ],
  }),
  course_unpublished: ({ courseTitle, comment }) => ({
    subject: `Votre cours « ${courseTitle} » a été retiré du catalogue – ${BRAND}`,
    blocks: [
      p(
        `Votre cours « ${courseTitle} » a été retiré du catalogue et repassé en brouillon. Commentaire de l'équipe :`,
      ),
      quote(comment),
      p('Vous pouvez le modifier et le soumettre à nouveau.'),
    ],
  }),
  opportunity_published: ({ title, url }) => ({
    subject: `Votre annonce « ${title} » est publiée – ${BRAND}`,
    blocks: [p(`Votre annonce « ${title} » a été publiée.`), action("Voir l'annonce", url)],
  }),
  opportunity_refused: ({ title, comment }) => ({
    subject: `Votre annonce « ${title} » n'a pas été publiée – ${BRAND}`,
    blocks: [
      p(`Votre annonce « ${title} » n'a pas été publiée. Commentaire de l'équipe :`),
      quote(comment),
    ],
  }),
  admin_invite: ({ url, permissions }) => ({
    subject: `Invitation à l'équipe d'administration – ${BRAND}`,
    blocks: [
      p(`Vous avez été invité(e) à rejoindre l'équipe d'administration de ${BRAND}.`),
      p('Permissions accordées :'),
      permissionList('fr', permissions, 'Aucune'),
      action('Définir mon mot de passe', url),
    ],
  }),
};

const ar: Templates = {
  verification: ({ url }) => ({
    subject: `أكّد بريدك الإلكتروني – ${BRAND}`,
    blocks: [
      p(`شكرًا لتسجيلك في ${BRAND}. أكّد بريدك الإلكتروني للمتابعة.`),
      action('تأكيد بريدي الإلكتروني', url),
      p('إذا لم تُنشئ حسابًا، فتجاهل هذه الرسالة.'),
    ],
  }),
  password_reset: ({ url }) => ({
    subject: `إعادة تعيين كلمة المرور – ${BRAND}`,
    blocks: [
      p('لقد طلبت إعادة تعيين كلمة المرور الخاصة بك.'),
      action('اختيار كلمة مرور جديدة', url),
      p('إذا لم تطلب ذلك، فتجاهل هذه الرسالة.'),
    ],
  }),
  account_validated: () => ({
    subject: `تم قبول حسابك – ${BRAND}`,
    blocks: [
      p('خبر سار: قام فريقنا بقبول حسابك.'),
      p('يمكنك الآن الوصول إلى جميع محتويات المنصة.'),
    ],
  }),
  account_refused: ({ comment }) => ({
    subject: `لم يتم قبول حسابك – ${BRAND}`,
    blocks: [
      p('لم يتم قبول حسابك. تعليق الفريق:'),
      quote(comment),
      p('يمكنك تصحيح معلوماتك وإرسالها من جديد.'),
    ],
  }),
  course_published: ({ courseTitle, courseUrl }) => ({
    subject: `تم نشر درسك «${courseTitle}» – ${BRAND}`,
    blocks: [p(`تم قبول درسك «${courseTitle}» ونشره.`), action('عرض الدرس', courseUrl)],
  }),
  course_refused: ({ courseTitle, comment }) => ({
    subject: `لم يتم نشر درسك «${courseTitle}» – ${BRAND}`,
    blocks: [
      p(`لم يتم نشر درسك «${courseTitle}». تعليق الفريق:`),
      quote(comment),
      p('يمكنك تعديله وإرساله من جديد.'),
    ],
  }),
  course_unpublished: ({ courseTitle, comment }) => ({
    subject: `تم سحب درسك «${courseTitle}» من الفهرس – ${BRAND}`,
    blocks: [
      p(`تم سحب درسك «${courseTitle}» من الفهرس وإعادته إلى المسودة. تعليق الفريق:`),
      quote(comment),
      p('يمكنك تعديله وإرساله من جديد.'),
    ],
  }),
  opportunity_published: ({ title, url }) => ({
    subject: `تم نشر إعلانك «${title}» – ${BRAND}`,
    blocks: [p(`تم نشر إعلانك «${title}».`), action('عرض الإعلان', url)],
  }),
  opportunity_refused: ({ title, comment }) => ({
    subject: `لم يتم نشر إعلانك «${title}» – ${BRAND}`,
    blocks: [p(`لم يتم نشر إعلانك «${title}». تعليق الفريق:`), quote(comment)],
  }),
  admin_invite: ({ url, permissions }) => ({
    subject: `دعوة للانضمام إلى فريق الإدارة – ${BRAND}`,
    blocks: [
      p(`تمت دعوتك للانضمام إلى فريق إدارة ${BRAND}.`),
      p('الصلاحيات الممنوحة:'),
      permissionList('ar', permissions, 'لا شيء'),
      action('تعيين كلمة المرور', url),
    ],
  }),
};

const TEMPLATES: Record<MailLocale, Templates> = { fr, ar };

const GREETING: Record<MailLocale, (name: string) => string> = {
  fr: (name) => `Bonjour ${name},`,
  ar: (name) => `مرحبًا ${name}،`,
};

const SIGNATURE: Record<MailLocale, string> = {
  fr: `L'équipe ${BRAND}`,
  ar: `فريق ${BRAND}`,
};

function permissionList(locale: MailLocale, permissions: Permission[], none: string): Block {
  const items = permissions.map((permission) => PERMISSION_LABELS[locale][permission]);
  return { type: 'list', items: items.length > 0 ? items : [none] };
}

/** Escapes text for HTML element content and double-quoted attribute values. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Subjects are single-line headers: collapse any line break that came from user input. */
function oneLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function textBlock(block: Block): string {
  switch (block.type) {
    case 'p':
      return block.text;
    case 'quote':
      return block.text
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
    case 'list':
      return block.items.map((item) => `- ${item}`).join('\n');
    case 'action':
      return `${block.label}\n${block.url}`;
  }
}

const multiline = (text: string) => escapeHtml(text).replace(/\r?\n/g, '<br>');

function htmlBlock(block: Block, align: 'left' | 'right'): string {
  switch (block.type) {
    case 'p':
      return `<p style="margin:0 0 16px">${multiline(block.text)}</p>`;
    case 'quote': {
      const border = align === 'right' ? 'border-right' : 'border-left';
      return `<blockquote style="margin:0 0 16px;padding:8px 12px;${border}:4px solid #0f766e;background:#f1f5f9">${multiline(block.text)}</blockquote>`;
    }
    case 'list':
      return `<ul style="margin:0 0 16px">${block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
    case 'action':
      return [
        `<p style="margin:0 0 16px"><a href="${escapeHtml(block.url)}" style="display:inline-block;padding:10px 18px;background:#0f766e;color:#ffffff;text-decoration:none;border-radius:6px">${escapeHtml(block.label)}</a></p>`,
        `<p style="margin:0 0 16px;font-size:12px;color:#64748b;word-break:break-all">${escapeHtml(block.url)}</p>`,
      ].join('');
  }
}

/** Renders a mail kind in one locale: subject, plain text and inline-styled HTML. */
export function renderMail<K extends MailKind>(
  kind: K,
  locale: MailLocale,
  name: string,
  data: MailData[K],
): RenderedMail {
  const templates: Templates = TEMPLATES[locale];
  const content = templates[kind](data);
  const blocks: Block[] = [p(GREETING[locale](name)), ...content.blocks, p(SIGNATURE[locale])];

  const text = blocks.map(textBlock).join('\n\n');

  const rtl = locale === 'ar';
  const align = rtl ? 'right' : 'left';
  const subject = oneLine(content.subject);
  const html = [
    '<!doctype html>',
    `<html lang="${locale}" dir="${rtl ? 'rtl' : 'ltr'}">`,
    `<head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>`,
    `<body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;line-height:1.5">`,
    `<div dir="${rtl ? 'rtl' : 'ltr'}" style="max-width:560px;margin:0 auto;padding:24px;background:#ffffff;border-radius:8px;text-align:${align}">`,
    `<p style="margin:0 0 24px;font-size:18px;font-weight:bold;color:#0f766e">${escapeHtml(BRAND)}</p>`,
    ...blocks.map((block) => htmlBlock(block, align)),
    '</div>',
    '</body>',
    '</html>',
  ].join('');

  return { subject, text, html };
}
