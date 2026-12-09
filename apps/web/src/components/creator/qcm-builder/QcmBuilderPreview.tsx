'use client';

import React, { useMemo, useState } from 'react';
import type { QcmAttemptInput, QcmAttemptResult } from '@mhq/contracts';
import { useLocale } from 'next-intl';
import { QcmPlayer } from '@/components/qcm/QcmPlayer';
import { QcmResults } from '@/components/qcm/QcmResults';
import { Alert, Card } from '@/components/ui';
import { gradePreview, toPreviewQuestions, type BuilderFormValues } from './formModel';

const STRINGS = {
  fr: {
    notice:
      'Aperçu tel que l’étudiant le verra. Vos réponses sont corrigées ici, sans être enregistrées.',
    unsaved: 'L’aperçu montre aussi les modifications non enregistrées.',
    empty: 'Ajoutez au moins une question pour voir l’aperçu.',
  },
  ar: {
    notice: 'معاينة كما سيراها الطالب. تُصحَّح إجاباتك هنا دون حفظها.',
    unsaved: 'تعرض المعاينة أيضاً التعديلات غير المحفوظة.',
    empty: 'أضف سؤالاً واحداً على الأقل لعرض المعاينة.',
  },
} as const;

export interface QcmBuilderPreviewProps {
  values: BuilderFormValues;
  isDirty: boolean;
}

/**
 * Preview (spec §9 QCM builder): the builder's current questions rendered
 * by the student player `QcmPlayer`, then `QcmResults` graded in the browser
 * with the server's rule. Nothing is sent to the API.
 */
export const QcmBuilderPreview: React.FC<QcmBuilderPreviewProps> = ({ values, isDirty }) => {
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
  const questions = useMemo(() => toPreviewQuestions(values), [values]);
  const [result, setResult] = useState<QcmAttemptResult | null>(null);
  const [round, setRound] = useState(0);

  if (questions.length === 0) {
    return (
      <Card variant="layered" padding="lg" className="text-center text-sm text-ink-muted">
        {t.empty}
      </Card>
    );
  }

  const handleSubmit = (input: QcmAttemptInput) => {
    setResult(gradePreview(values, input));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetry = () => {
    setResult(null);
    setRound((n) => n + 1);
  };

  return (
    <div className="flex flex-col gap-[var(--space-4)]">
      <Alert variant="info">
        <span className="flex flex-col gap-1">
          <span>{t.notice}</span>
          {isDirty && <span>{t.unsaved}</span>}
        </span>
      </Alert>
      {result ? (
        <QcmResults questions={questions} result={result} onRetry={handleRetry} />
      ) : (
        <QcmPlayer key={round} questions={questions} onSubmit={handleSubmit} />
      )}
    </div>
  );
};
