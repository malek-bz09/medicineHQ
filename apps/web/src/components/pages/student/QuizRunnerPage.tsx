'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from '@/i18n/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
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

export const QuizRunnerPage: React.FC = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);

  const loadQuiz = useCallback(async () => {
    if (!quizId) return;
    setIsLoading(true);
    setError(null);
    setResult(null);
    setCurrentIndex(0);
    setAnswers({});
    try {
      const q = await getQuizById(quizId);
      setQuiz(q);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Impossible de charger ce QCM.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    void loadQuiz();
  }, [loadQuiz]);

  const handleSelectOption = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmitQuiz = async () => {
    if (!quiz) return;
    setIsSubmitting(true);
    try {
      const res = await submitQuizAttempt(quiz.id, answers);
      setResult(res);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestart = () => {
    setResult(null);
    setCurrentIndex(0);
    setAnswers({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <StudentShell
      breadcrumb={
        <Link
          to="/qcm"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-azure hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Retour à la banque QCM</span>
        </Link>
      }
      title={quiz?.title}
      subtitle={
        quiz ? `${quiz.specialty} · ${quiz.academicYear} · ${quiz.difficulty}` : undefined
      }
    >
      {isLoading ? (
        <div className="h-[380px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle" />
      ) : error || !quiz ? (
        <Alert
          variant="danger"
          title="Questionnaire introuvable"
          action={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void loadQuiz()}
            >
              Réessayer
            </Button>
          }
        >
          {error || 'Ce questionnaire n’existe pas.'}
        </Alert>
      ) : result ? (
        /* RESULTS SCREEN */
        <div className="max-w-3xl mx-auto flex flex-col gap-[var(--space-6)]">
          <Card variant="deep" padding="lg" className="shadow-[var(--shadow-soft)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[var(--space-5)]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-sky">
                  Résultats de l’évaluation
                </p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-ink-inverse font-[var(--font-mono)] tabular-nums">
                  Score : {result.score} / {result.total} ({result.percentage}%)
                </h2>
                <p className="mt-[var(--space-2)] text-sm text-ink-inverse-muted">
                  {result.percentage >= 70
                    ? 'Très bonne maîtrise clinique. Passez en revue les commentaires ci-dessous pour consolider vos acquis.'
                    : 'Poursuivez votre entraînement en relisant attentivement les corrections argumentées ci-dessous.'}
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-col gap-[var(--space-2)] shrink-0">
                <Button
                  variant="inverse"
                  size="md"
                  leftIcon={<RotateCcw className="h-4 w-4" />}
                  onClick={handleRestart}
                >
                  Recommencer
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="!bg-transparent !text-ink-inverse !border-brand-sky/50 hover:!bg-brand-white/10"
                  onClick={() => navigate('/qcm')}
                >
                  Autres QCM
                </Button>
              </div>
            </div>
          </Card>

          <div className="flex flex-col gap-[var(--space-4)]">
            <h3 className="text-lg font-bold text-ink-primary">
              Correction détaillée question par question
            </h3>

            {result.reviews.map((rev) => (
              <Card key={rev.questionId} variant="default" padding="md">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-3)]">
                  <span className="text-xs font-bold font-[var(--font-mono)] tabular-nums text-ink-muted">
                    Question {rev.order}
                  </span>
                  {rev.isCorrect ? (
                    <Badge
                      variant="success"
                      icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    >
                      Réponse correcte
                    </Badge>
                  ) : (
                    <Badge variant="danger" icon={<XCircle className="h-3.5 w-3.5" />}>
                      À revoir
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
                            {letter}.
                          </span>
                          <span>{opt.text}</span>
                        </div>
                        {isRight && (
                          <span className="text-xs font-semibold text-brand-azure shrink-0">
                            Attendue
                          </span>
                        )}
                        {!isRight && isSelected && (
                          <span className="text-xs font-semibold shrink-0">
                            Votre choix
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
      ) : (
        /* QUESTION SCREEN (ONE QUESTION AT A TIME) */
        (() => {
          const activeQuestion = quiz.questions[currentIndex];
          const selectedValue = answers[activeQuestion.id] || '';
          const answeredCount = Object.keys(answers).length;
          const total = quiz.questions.length;
          const progressValue = Math.round(((currentIndex + 1) / total) * 100);
          const isLast = currentIndex === total - 1;

          return (
            <div className="max-w-3xl mx-auto flex flex-col gap-[var(--space-5)]">
              {/* Progress Card */}
              <Card variant="default" padding="md">
                <div className="flex items-center justify-between gap-3 text-xs mb-[var(--space-2)]">
                  <span className="font-bold font-[var(--font-mono)] tabular-nums text-brand-navy">
                    Question {currentIndex + 1} sur {total}
                  </span>
                  <span className="font-mono tabular-nums text-ink-muted">
                    {answeredCount} / {total} répondu{answeredCount > 1 ? 'es' : 'e'}
                  </span>
                </div>
                <Progress value={progressValue} />
              </Card>

              {/* Question Card */}
              <Card variant="folded" padding="lg" className="shadow-[var(--shadow-soft)]">
                {activeQuestion.clinicalContext && (
                  <div className="mb-[var(--space-5)] p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-secondary border border-line-subtle">
                    <p className="text-xs font-bold uppercase tracking-wide text-brand-azure mb-1">
                      Vignette clinique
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
                          {letter}.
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
                    leftIcon={<ArrowLeft className="h-4 w-4" />}
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  >
                    Précédent
                  </Button>

                  <div className="flex items-center gap-[var(--space-3)]">
                    {!isLast ? (
                      <Button
                        variant="primary"
                        size="md"
                        rightIcon={<ArrowRight className="h-4 w-4" />}
                        onClick={() =>
                          setCurrentIndex((prev) => Math.min(total - 1, prev + 1))
                        }
                      >
                        Suivant
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="md"
                        isLoading={isSubmitting}
                        leftIcon={<CheckCircle2 className="h-4 w-4" />}
                        onClick={() => void handleSubmitQuiz()}
                      >
                        Soumettre le QCM
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          );
        })()
      )}
    </StudentShell>
  );
};

export default QuizRunnerPage;
