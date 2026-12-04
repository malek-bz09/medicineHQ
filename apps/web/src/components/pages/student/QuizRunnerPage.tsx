'use client';

import React, { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate, useParams, useSearchParams } from '@/i18n/navigation';
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  ClockIcon,
  ExamIcon,
  HourglassIcon,
  PlayIcon,
  TimerIcon,
  WarningIcon,
  XCircleIcon,
} from '@phosphor-icons/react';
import { StudentShell } from '@/components/layout';
import { Alert, Badge, Button, Card } from '@/components/ui';
import { Progress } from '@/components/ui/shadcn/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/shadcn/radio-group';
import {
  getQuizById,
  submitQuizAttempt,
  type Quiz,
  type QuizResult,
} from '@/lib/api';

const DIFFICULTY_VARIANTS: Record<Quiz['difficulty'], 'neutral' | 'info' | 'warning'> = {
  Fondamental: 'neutral',
  Intermédiaire: 'info',
  'Clinique avancé': 'warning',
};

const STRINGS = {
  fr: {
    retry: 'Réessayer',
    timeExpired: (minutes: number) =>
      `Le chronomètre est arrivé à expiration (${minutes} minutes). Vos réponses enregistrées ont été automatiquement validées et soumises.`,
    resultsTitle: 'Résultats de l’épreuve chronométrée',
    score: (score: number, total: number, percentage: number) =>
      `Score : ${score} / ${total} (${percentage}%)`,
    timeSpent: (time: string, minutes: number) => `Temps réalisé : ${time} / ${minutes} min`,
    correctAnswers: (count: number) => `${count} réponses correctes`,
    retake: 'Refaire l’épreuve',
    quizList: 'Liste des QCM',
    detailedReview: 'Corrigé détaillé question par question',
    questionNumber: (n: number) => `Question ${n}`,
    correct: 'Réponse correcte',
    toReview: 'À revoir',
    expected: 'Attendue',
    yourChoice: 'Votre choix',
    minutesAllotted: (minutes: number) => `${minutes} minutes allouées`,
    timer: 'Chronomètre',
    min: 'min',
    timerHint: 'Démarre dès le clic sur le bouton',
    questions: 'Questions',
    cases: 'cas',
    oneAnswer: 'Une seule réponse par question',
    deadline: 'Échéance',
    autoZero: 'Auto 00:00',
    autoSubmit: 'Soumission automatique à l\'échéance',
    lastScore: 'Dernier score obtenu sur cette série :',
    startHint:
      'Le compte à rebours se déclenchera dès validation. Vous pourrez soumettre manuellement à tout moment ou attendre la fin du chronomètre.',
    startQuiz: (minutes: number) => `Commencer le QCM (${minutes} min)`,
    answered: (count: number) => `${count} répondu${count > 1 ? 'es' : 'e'}`,
    remaining: 'restant',
    lastMinute: 'Attention : il vous reste moins d’une minute avant la validation automatique.',
    seconds: (seconds: number) => `${seconds}s`,
    clinicalVignette: 'Vignette clinique',
    previous: 'Précédent',
    next: 'Suivant',
    submit: 'Soumettre le QCM',
    backToBank: 'Retour à la banque QCM',
  },
  ar: {
    retry: 'إعادة المحاولة',
    timeExpired: (minutes: number) =>
      `انتهى الوقت المخصص (${minutes} دقيقة). تم اعتماد إجاباتك المسجلة وإرسالها تلقائياً.`,
    resultsTitle: 'نتائج الاختبار المحدد بوقت',
    score: (score: number, total: number, percentage: number) =>
      `النتيجة: ${score} / ${total} (${percentage}%)`,
    timeSpent: (time: string, minutes: number) => `الوقت المستغرق: ${time} / ${minutes} دقيقة`,
    correctAnswers: (count: number) => `${count} إجابات صحيحة`,
    retake: 'إعادة الاختبار',
    quizList: 'قائمة الاختبارات',
    detailedReview: 'التصحيح المفصل سؤالاً بسؤال',
    questionNumber: (n: number) => `السؤال ${n}`,
    correct: 'إجابة صحيحة',
    toReview: 'للمراجعة',
    expected: 'المتوقعة',
    yourChoice: 'اختيارك',
    minutesAllotted: (minutes: number) => `${minutes} دقيقة مخصصة`,
    timer: 'المؤقت',
    min: 'دقيقة',
    timerHint: 'يبدأ بمجرد النقر على الزر',
    questions: 'الأسئلة',
    cases: 'حالات',
    oneAnswer: 'إجابة واحدة لكل سؤال',
    deadline: 'الموعد النهائي',
    autoZero: 'تلقائي 00:00',
    autoSubmit: 'إرسال تلقائي عند انتهاء الوقت',
    lastScore: 'آخر نتيجة في هذه السلسلة:',
    startHint:
      'سيبدأ العد التنازلي فور التأكيد. يمكنك الإرسال يدوياً في أي وقت أو انتظار انتهاء المؤقت.',
    startQuiz: (minutes: number) => `ابدأ الاختبار (${minutes} دقيقة)`,
    answered: (count: number) => `${count} تمت الإجابة عنها`,
    remaining: 'متبقٍ',
    lastMinute: 'تنبيه: بقيت أقل من دقيقة قبل الإرسال التلقائي.',
    seconds: (seconds: number) => `${seconds} ث`,
    clinicalVignette: 'حالة سريرية',
    previous: 'السابق',
    next: 'التالي',
    submit: 'إرسال الاختبار',
    backToBank: 'العودة إلى بنك الاختبارات',
  },
} as const;

const inParens = (value: string) => `(${value})`;
const withPeriod = (value: string) => `${value}.`;

export interface QuizRunnerPageProps {
  embedded?: boolean;
  quizIdProp?: string;
  onClose?: () => void;
  autoStart?: boolean;
}

/**
 * Resolves which quiz to run and remounts the runner when it changes, so every
 * exam state (answers, timer, result) starts fresh for a new quiz.
 */
export const QuizRunnerPage: React.FC<QuizRunnerPageProps> = ({
  embedded = false,
  quizIdProp,
  onClose,
  autoStart = false,
}) => {
  const params = useParams<{ id?: string }>();
  const id = quizIdProp || params.id;
  const [searchParams] = useSearchParams();
  const shouldAutoStart = autoStart || searchParams.get('start') === '1';

  return (
    <QuizRunner
      key={`${id ?? ''}|${shouldAutoStart ? 'auto' : 'manual'}`}
      embedded={embedded}
      id={id}
      onClose={onClose}
      shouldAutoStart={shouldAutoStart}
    />
  );
};

interface QuizRunnerProps {
  embedded: boolean;
  id?: string;
  onClose?: () => void;
  shouldAutoStart: boolean;
}

const QuizRunner: React.FC<QuizRunnerProps> = ({
  embedded,
  id,
  onClose,
  shouldAutoStart,
}) => {
  const navigate = useNavigate();
  const t = STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Exam and timer states
  const [isStarted, setIsStarted] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(600);
  const [hasTimeExpired, setHasTimeExpired] = useState(false);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);
  const [startTime, setStartTime] = useState<number | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);

  const durationMinutes = quiz?.timeLimitMinutes || quiz?.estimatedMinutes || 10;
  const totalDurationSeconds = durationMinutes * 60;

  const fetchQuiz = useCallback(async () => {
    if (!id) return;
    await getQuizById(id)
      .then((q) => {
        setQuiz(q);
        const mins = q.timeLimitMinutes || q.estimatedMinutes || 10;
        setSecondsRemaining(mins * 60);

        if (shouldAutoStart) {
          setIsStarted(true);
          setStartTime(Date.now());
        }
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : 'Impossible de charger ce QCM.'
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [id, shouldAutoStart]);

  const loadQuiz = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    setResult(null);
    setCurrentIndex(0);
    setAnswers({});
    setIsStarted(false);
    setHasTimeExpired(false);
    setTimeSpentSeconds(0);
    setStartTime(null);
    await fetchQuiz();
  }, [id, fetchQuiz]);

  // The runner is remounted per quiz (see QuizRunnerPage), so the initial
  // state is already reset: only the quiz itself has to be fetched.
  useEffect(() => {
    void fetchQuiz();
  }, [fetchQuiz]);

  const handleStartQuiz = () => {
    setIsStarted(true);
    setStartTime(Date.now());
    setSecondsRemaining(totalDurationSeconds);
    setHasTimeExpired(false);
    setCurrentIndex(0);
  };

  const handleSelectOption = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmitQuiz = async (autoSubmitted = false) => {
    if (!quiz || isSubmitting) return;
    setIsSubmitting(true);

    const elapsed = startTime
      ? Math.max(1, Math.round((Date.now() - startTime) / 1000))
      : Math.max(1, totalDurationSeconds - secondsRemaining);

    setTimeSpentSeconds(elapsed);

    try {
      const res = await submitQuizAttempt(quiz.id, answers, elapsed);
      setResult(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // One countdown step; reads the latest state on every tick.
  const onTimerTick = useEffectEvent((timerId: ReturnType<typeof setInterval>) => {
    if (secondsRemaining <= 1) {
      clearInterval(timerId);
      setSecondsRemaining(0);
      setHasTimeExpired(true);
      // When time expires: automatic submission
      void handleSubmitQuiz(true);
      return;
    }
    setSecondsRemaining(secondsRemaining - 1);
  });

  // Actual countdown timer: ticks every second when quiz is actively running
  useEffect(() => {
    if (!isStarted || result || isSubmitting) return;

    const timerId = setInterval(() => onTimerTick(timerId), 1000);

    return () => clearInterval(timerId);
  }, [isStarted, result, isSubmitting]);

  const handleRestart = () => {
    setResult(null);
    setCurrentIndex(0);
    setAnswers({});
    setIsStarted(false);
    setHasTimeExpired(false);
    setTimeSpentSeconds(0);
    setStartTime(null);
    setSecondsRemaining(totalDurationSeconds);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const runnerContent = (
    <>
      {isLoading ? (
        <div className="h-[380px] rounded-[var(--radius-xl)] bg-surface-primary animate-pulse border border-line-subtle" />
      ) : error || !quiz ? (
        <Alert
          variant="danger"
          title="Questionnaire introuvable"
          action={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
              onClick={() => void loadQuiz()}
            >
              {t.retry}
            </Button>
          }
        >
          {error || 'Ce questionnaire n’existe pas.'}
        </Alert>
      ) : result ? (
        /* RESULTS SCREEN */
        <div className="max-w-3xl mx-auto flex flex-col gap-[var(--space-6)]">
          {hasTimeExpired && (
            <Alert
              variant="warning"
              title="Temps alloué écoulé"
            >
              {t.timeExpired(durationMinutes)}
            </Alert>
          )}

          <Card variant="deep" padding="lg" className="shadow-[var(--shadow-soft)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-5)]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-sky">
                  {t.resultsTitle}
                </p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-ink-inverse font-[var(--font-mono)] tabular-nums">
                  {t.score(result.score, result.total, result.percentage)}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-inverse-muted font-mono">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-brand-sky">
                    <ClockIcon className="h-3.5 w-3.5" />
                    {t.timeSpent(formatTime(timeSpentSeconds), durationMinutes)}
                  </span>
                  <span>·</span>
                  <span>{t.correctAnswers(result.reviews.filter((r) => r.isCorrect).length)}</span>
                </div>
                <p className="mt-[var(--space-3)] text-sm text-ink-inverse-muted">
                  {result.percentage >= 70
                    ? 'Excellente maîtrise clinique. Consultez le corrigé détaillé pour ancrer vos acquis.'
                    : 'Poursuivez votre entraînement en analysant les explications pédagogiques ci-dessous.'}
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-col gap-[var(--space-2)] shrink-0">
                <Button
                  variant="inverse"
                  size="md"
                  leftIcon={<ArrowCounterClockwiseIcon className="h-4 w-4" />}
                  onClick={handleRestart}
                >
                  {t.retake}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="!bg-transparent !text-ink-inverse !border-brand-sky/50 hover:!bg-brand-white/10"
                  onClick={() => {
                    if (onClose) onClose();
                    else navigate('/qcm');
                  }}
                >
                  {t.quizList}
                </Button>
              </div>
            </div>
          </Card>

          <div className="flex flex-col gap-[var(--space-4)]">
            <h3 className="text-lg font-bold text-ink-primary">
              {t.detailedReview}
            </h3>

            {result.reviews.map((rev) => (
              <Card key={rev.questionId} variant="default" padding="md">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-3)]">
                  <span className="text-xs font-bold font-[var(--font-mono)] tabular-nums text-ink-muted">
                    {t.questionNumber(rev.order)}
                  </span>
                  {rev.isCorrect ? (
                    <Badge
                      variant="success"
                      icon={<CheckCircleIcon className="h-3.5 w-3.5" />}
                    >
                      {t.correct}
                    </Badge>
                  ) : (
                    <Badge variant="danger" icon={<XCircleIcon className="h-3.5 w-3.5" />}>
                      {t.toReview}
                    </Badge>
                  )}
                </div>

                {rev.clinicalContext && (
                  <p className="mb-[var(--space-3)] p-[var(--space-3)] rounded-[var(--radius-sm)] bg-surface-secondary text-xs sm:text-sm text-ink-secondary leading-relaxed">
                    {rev.clinicalContext}
                  </p>
                )}

                <h4 className="text-base font-bold text-ink-primary leading-snug mb-[var(--space-4)]">
                  {rev.stem}
                </h4>

                <ul className="flex flex-col gap-[var(--space-2)] mb-[var(--space-4)]">
                  {rev.options.map((opt, idx) => {
                    const isSelected = opt.id === rev.selectedOptionId;
                    const isRight = opt.id === rev.correctOptionId;
                    const letter = String.fromCharCode(65 + idx);

                    return (
                      <li
                        key={opt.id}
                        className={[
                          'flex items-start justify-between gap-3 px-[var(--space-4)] py-[var(--space-3)] rounded-[var(--radius-sm)] border text-sm',
                          isRight
                            ? 'bg-[var(--color-semantic-success-bg)] border-[var(--color-semantic-success-border)] text-ink-primary font-semibold'
                            : isSelected
                              ? 'bg-[var(--color-semantic-danger-bg)] border-[var(--color-semantic-danger-border)] text-[var(--color-semantic-danger-text)]'
                              : 'bg-surface-canvas border-line-subtle text-ink-secondary',
                        ].join(' ')}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="font-mono font-bold text-xs mt-0.5">
                            {withPeriod(letter)}
                          </span>
                          <span>{opt.text}</span>
                        </div>
                        {isRight && (
                          <span className="text-xs font-semibold text-brand-azure shrink-0">
                            {t.expected}
                          </span>
                        )}
                        {!isRight && isSelected && (
                          <span className="text-xs font-semibold shrink-0">
                            {t.yourChoice}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>

                <Alert variant="info" title="Explication médicale">
                  {rev.explanation}
                </Alert>
              </Card>
            ))}
          </div>
        </div>
      ) : !isStarted ? (
        /* PRE-START SCREEN: Student clicks the button to launch the real timer */
        <div className="max-w-2xl mx-auto flex flex-col gap-6 py-2">
          <Card
            variant="default"
            padding="lg"
            className="rounded-[var(--radius-xl)] p-6 sm:p-8 flex flex-col gap-6 shadow-[var(--shadow-soft)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-ink-muted">
                  {quiz.specialty} · {quiz.academicYear}
                </span>
                <Badge variant={DIFFICULTY_VARIANTS[quiz.difficulty]}>
                  {quiz.difficulty}
                </Badge>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-azure/10 text-brand-azure font-mono font-bold text-xs border border-brand-azure/20">
                <ClockIcon className="h-3.5 w-3.5" />
                <span>{t.minutesAllotted(durationMinutes)}</span>
              </div>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-ink-primary leading-tight">
                {quiz.title}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-ink-secondary leading-relaxed">
                {quiz.description}
              </p>
            </div>

            {/* Exam Parameters Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-[var(--radius-lg)] bg-surface-secondary/70 border border-line-subtle flex flex-col gap-1">
                <div className="flex items-center gap-1.5 text-brand-azure">
                  <TimerIcon className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">{t.timer}</span>
                </div>
                <p className="text-xl font-extrabold text-ink-primary font-mono tabular-nums">
                  {durationMinutes} {t.min}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {t.timerHint}
                </p>
              </div>

              <div className="p-4 rounded-[var(--radius-lg)] bg-surface-secondary/70 border border-line-subtle flex flex-col gap-1">
                <div className="flex items-center gap-1.5 text-emerald-600">
                  <ExamIcon className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">{t.questions}</span>
                </div>
                <p className="text-xl font-extrabold text-ink-primary font-mono tabular-nums">
                  {quiz.questions.length} {t.cases}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {t.oneAnswer}
                </p>
              </div>

              <div className="p-4 rounded-[var(--radius-lg)] bg-surface-secondary/70 border border-line-subtle flex flex-col gap-1">
                <div className="flex items-center gap-1.5 text-amber-600">
                  <HourglassIcon className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">{t.deadline}</span>
                </div>
                <p className="text-xl font-extrabold text-ink-primary font-mono tabular-nums">
                  {t.autoZero}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {t.autoSubmit}
                </p>
              </div>
            </div>

            {/* Previous attempt notice */}
            {quiz.lastAttempt && (
              <div className="p-3.5 rounded-[var(--radius-md)] bg-brand-azure/5 border border-brand-azure/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-ink-secondary">
                  {t.lastScore}
                </span>
                <span className="font-bold text-brand-azure font-mono tabular-nums">
                  {quiz.lastAttempt.score} / {quiz.lastAttempt.total} {inParens(`${quiz.lastAttempt.percentage}%`)}
                </span>
              </div>
            )}

            {/* Start Button CTA */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-ink-muted max-w-sm leading-relaxed">
                {t.startHint}
              </p>
              <Button
                variant="primary"
                size="lg"
                leftIcon={<PlayIcon weight="fill" className="h-5 w-5" />}
                onClick={handleStartQuiz}
                className="w-full sm:w-auto px-8 py-3 text-sm font-bold shadow-md hover:shadow-lg origami-transition shrink-0"
              >
                {t.startQuiz(durationMinutes)}
              </Button>
            </div>
          </Card>
        </div>
      ) : (
        /* QUESTION SCREEN (ONE QUESTION AT A TIME WITH LIVE COUNTDOWN TIMER) */
        (() => {
          const activeQuestion = quiz.questions[currentIndex];
          const selectedValue = answers[activeQuestion.id] || '';
          const answeredCount = Object.keys(answers).length;
          const total = quiz.questions.length;
          const progressValue = Math.round(((currentIndex + 1) / total) * 100);
          const isLast = currentIndex === total - 1;

          return (
            <div className="max-w-3xl mx-auto flex flex-col gap-[var(--space-4)]">
              {/* Top Banner: Progress + Live Countdown Timer */}
              <Card variant="default" padding="sm" className="shadow-xs">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-navy">
                      {t.questionNumber(currentIndex + 1)} / {total}
                    </span>
                    <span className="text-ink-muted">·</span>
                    <span className="font-mono tabular-nums text-ink-muted">
                      {t.answered(answeredCount)}
                    </span>
                  </div>

                  {/* Real Live Countdown Timer */}
                  <div
                    className={[
                      'flex items-center gap-2 px-3 py-1 rounded-full border text-xs sm:text-sm font-mono font-bold tabular-nums transition-all',
                      secondsRemaining <= 30
                        ? 'bg-red-500/20 text-red-600 border-red-500/50 animate-pulse font-extrabold ring-2 ring-red-500/30'
                        : secondsRemaining <= 120
                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/40 animate-pulse'
                          : 'bg-brand-azure/10 text-brand-navy dark:text-brand-sky border-brand-azure/20',
                    ].join(' ')}
                    role="timer"
                    aria-live="polite"
                    title="Temps restant pour compléter le QCM"
                  >
                    <ClockIcon
                      className={[
                        'h-4 w-4 shrink-0',
                        secondsRemaining <= 30
                          ? 'text-red-600 animate-spin'
                          : secondsRemaining <= 120
                            ? 'text-amber-600'
                            : 'text-brand-azure',
                      ].join(' ')}
                    />
                    <span>{formatTime(secondsRemaining)}</span>
                    <span className="text-[10px] uppercase font-sans font-normal opacity-70 hidden sm:inline">
                      {t.remaining}
                    </span>
                  </div>
                </div>

                <Progress value={progressValue} className="h-1.5" />
              </Card>

              {/* Urgency Alert if under 1 minute */}
              {secondsRemaining <= 60 && !hasTimeExpired && (
                <div className="px-3.5 py-2 rounded-[var(--radius-md)] bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs text-amber-800 dark:text-amber-200">
                  <span className="flex items-center gap-2 font-medium">
                    <WarningIcon className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    {t.lastMinute}
                  </span>
                  <span className="font-mono font-bold">{t.seconds(secondsRemaining)}</span>
                </div>
              )}

              {/* Question Card */}
              <Card variant="folded" padding="lg" className="shadow-[var(--shadow-soft)]">
                {activeQuestion.clinicalContext && (
                  <div className="mb-[var(--space-5)] p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-secondary border border-line-subtle">
                    <p className="text-xs font-bold uppercase tracking-wide text-brand-azure mb-1">
                      {t.clinicalVignette}
                    </p>
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {activeQuestion.clinicalContext}
                    </p>
                  </div>
                )}

                <h2 className="text-lg sm:text-xl font-bold text-ink-primary leading-snug mb-[var(--space-5)]">
                  {activeQuestion.stem}
                </h2>

                <RadioGroup
                  value={selectedValue}
                  onValueChange={(val) => handleSelectOption(activeQuestion.id, val)}
                  className="flex flex-col gap-[var(--space-3)]"
                >
                  {activeQuestion.options.map((opt, idx) => {
                    const isChecked = selectedValue === opt.id;
                    const inputId = `${activeQuestion.id}_${opt.id}`;
                    const letter = String.fromCharCode(65 + idx);

                    return (
                      <label
                        key={opt.id}
                        htmlFor={inputId}
                        className={[
                          'flex items-center gap-[var(--space-3)] px-[var(--space-4)] py-[var(--space-4)] min-h-[54px] rounded-[var(--radius-sm)] border cursor-pointer origami-transition',
                          isChecked
                            ? 'bg-brand-sky/15 border-brand-azure text-ink-primary shadow-[var(--shadow-layer)]'
                            : 'bg-surface-primary border-line-default text-ink-secondary hover:border-brand-azure/60 hover:bg-surface-secondary/50',
                        ].join(' ')}
                      >
                        <RadioGroupItem value={opt.id} id={inputId} />
                        <span className="font-mono text-xs font-bold text-brand-azure shrink-0">
                          {withPeriod(letter)}
                        </span>
                        <span className="text-sm sm:text-base font-medium leading-snug">
                          {opt.text}
                        </span>
                      </label>
                    );
                  })}
                </RadioGroup>

                {/* Navigation Controls */}
                <div className="mt-[var(--space-8)] pt-[var(--space-5)] border-t border-line-subtle flex flex-wrap items-center justify-between gap-[var(--space-3)]">
                  <Button
                    variant="outline"
                    size="md"
                    leftIcon={<ArrowLeftIcon className="h-4 w-4" />}
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  >
                    {t.previous}
                  </Button>

                  <div className="flex items-center gap-[var(--space-3)]">
                    {!isLast ? (
                      <Button
                        variant="primary"
                        size="md"
                        rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                        onClick={() =>
                          setCurrentIndex((prev) => Math.min(total - 1, prev + 1))
                        }
                      >
                        {t.next}
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="md"
                        isLoading={isSubmitting}
                        leftIcon={<CheckCircleIcon className="h-4 w-4" />}
                        onClick={() => void handleSubmitQuiz(false)}
                      >
                        {t.submit}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          );
        })()
      )}
    </>
  );

  if (embedded) {
    return (
      <div className="w-full flex flex-col gap-4">
        {quiz && !result && isStarted && (
          <div className="pb-3 border-b border-line-subtle flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-ink-primary leading-tight">{quiz.title}</h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {quiz.specialty} · {quiz.academicYear} · {quiz.difficulty}
              </p>
            </div>
          </div>
        )}
        {runnerContent}
      </div>
    );
  }

  return (
    <StudentShell
      breadcrumb={
        <Link
          to="/qcm"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-azure hover:underline"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span>{t.backToBank}</span>
        </Link>
      }
      title={quiz?.title}
      subtitle={
        quiz ? `${quiz.specialty} · ${quiz.academicYear} · ${quiz.difficulty} · ${durationMinutes} min de chronomètre` : undefined
      }
    >
      {runnerContent}
    </StudentShell>
  );
};

export default QuizRunnerPage;
