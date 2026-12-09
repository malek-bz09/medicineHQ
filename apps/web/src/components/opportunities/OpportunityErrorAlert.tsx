'use client';

import { OPPORTUNITY_DAILY_LIMIT } from '@mhq/contracts';
import { useLocale } from 'next-intl';
import { Alert } from '@/components/ui';
import { opportunityErrorKind, toUiLocale, type OpportunityErrorKind } from './shared';

const STRINGS = {
  fr: {
    title: 'Action impossible',
    messages: {
      rateLimited: `Vous avez atteint la limite de ${OPPORTUNITY_DAILY_LIMIT} annonces sur 24 heures. Réessayez plus tard.`,
      notAllowed:
        'Seuls les étudiants et enseignants dont le compte est validé peuvent publier une annonce.',
      invalidState:
        'Cette annonce ne peut plus être modifiée : seules les annonces en attente ou refusées sont modifiables.',
      notFound: 'Cette annonce est introuvable. Elle a peut-être été supprimée.',
      validation: 'Certains champs sont invalides. Vérifiez le formulaire.',
      signedOut: 'Votre session a expiré. Reconnectez-vous puis réessayez.',
      generic: 'Une erreur est survenue. Réessayez dans un instant.',
    } satisfies Record<OpportunityErrorKind, string>,
  },
  ar: {
    title: 'تعذر إتمام العملية',
    messages: {
      rateLimited: `بلغت الحد الأقصى وهو ${OPPORTUNITY_DAILY_LIMIT} إعلانات خلال 24 ساعة. حاول لاحقاً.`,
      notAllowed: 'لا يمكن نشر إعلان إلا للطلبة والأساتذة الذين تم التحقق من حساباتهم.',
      invalidState:
        'لم يعد بالإمكان تعديل هذا الإعلان: يمكن تعديل الإعلانات قيد المراجعة أو المرفوضة فقط.',
      notFound: 'هذا الإعلان غير موجود. ربما تم حذفه.',
      validation: 'بعض الحقول غير صالحة. تحقق من الاستمارة.',
      signedOut: 'انتهت جلستك. سجّل الدخول من جديد ثم أعد المحاولة.',
      generic: 'حدث خطأ. أعد المحاولة بعد قليل.',
    } satisfies Record<OpportunityErrorKind, string>,
  },
} as const;

/** Localized message for a failed opportunity write (create, edit, delete). */
export function OpportunityErrorAlert({ error }: { error: unknown }) {
  const t = STRINGS[toUiLocale(useLocale())];
  return (
    <Alert variant="danger" title={t.title}>
      {t.messages[opportunityErrorKind(error)]}
    </Alert>
  );
}
