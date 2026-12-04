'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link, useNavigate } from '@/i18n/navigation';
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  ArrowsClockwiseIcon,
  BookOpenIcon,
  ChatCircleTextIcon,
  CheckCircleIcon,
  ClockIcon,
  MagnifyingGlassIcon,
  QuestionIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import { StudentShell } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  FilterBar,
  FilterDropdown,
  FilterResetButton,
  Input,
} from '@/components/ui';
import { getStudentQuestions, type StudentQuestionItem } from '@/lib/api';

const inParens = (value: string) => `(${value})`;

export const QuestionsPage: React.FC = () => {
  const locale = useLocale();
  const isAr = locale === 'ar';
  const navigate = useNavigate();

  const [questions, setQuestions] = useState<StudentQuestionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'waiting' | 'answered'>('all');
  const [search, setSearch] = useState('');

  const fetchQuestions = () =>
    getStudentQuestions()
      .then((items) => {
        setQuestions(items);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : isAr
              ? 'تعذر تحميل الأسئلة'
              : 'Impossible de charger vos questions pour le moment.'
        );
      })
      .finally(() => {
        setIsLoading(false);
      });

  const loadQuestions = async () => {
    setIsLoading(true);
    setError(null);
    await fetchQuestions();
  };

  useEffect(() => {
    void fetchQuestions();
  }, []);

  const waitingCount = useMemo(
    () => questions.filter((q) => q.status === 'waiting').length,
    [questions]
  );
  const answeredCount = useMemo(
    () => questions.filter((q) => q.status === 'answered').length,
    [questions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (filter === 'waiting' && item.status !== 'waiting') return false;
      if (filter === 'answered' && item.status !== 'answered') return false;
      if (!q) return true;
      const haystack = `${item.question} ${item.courseTitle} ${item.lessonTitle || ''} ${item.answer?.responderName || ''} ${item.answer?.content || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [questions, filter, search]);

  const hasActiveFilters = Boolean(search.trim()) || filter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setFilter('all');
  };

  const questionsFilterBar = (
    <FilterBar
      navLabel={isAr ? 'تصفية الأسئلة' : 'Filtres des questions'}
      search={
        <Input
          placeholder={
            isAr
              ? 'ابحث في أسئلتك أو المقررات...'
              : 'Rechercher une question, un cours...'
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
          aria-label={isAr ? 'ابحث في الأسئلة' : 'Rechercher une question'}
        />
      }
    >
      <FilterDropdown
        label={isAr ? 'الحالة' : 'Statut'}
        activeValue={filter}
        isActive={filter !== 'all'}
        options={[
          {
            value: 'all',
            label: isAr ? `الكل (${questions.length})` : `Toutes (${questions.length})`,
          },
          {
            value: 'waiting',
            label: isAr ? `في الانتظار (${waitingCount})` : `En attente (${waitingCount})`,
          },
          {
            value: 'answered',
            label: isAr ? `تمت الإجابة (${answeredCount})` : `Répondues (${answeredCount})`,
          },
        ]}
        onSelect={(value) => setFilter(value as 'all' | 'waiting' | 'answered')}
      />

      <FilterResetButton
        onClick={resetFilters}
        hasActiveFilters={hasActiveFilters}
        label={isAr ? 'إعادة ضبط' : 'Réinitialiser'}
      />
    </FilterBar>
  );

  return (
    <StudentShell
      title={isAr ? 'أسئلتي للأطباء والمدرسين' : 'Mes questions'}
      subtitle={
        isAr
          ? 'تتبع إجابات الأساتذة والشروحات السريرية على استفساراتك حول الدروس.'
          : 'Retrouvez toutes vos questions posées aux enseignants et leurs réponses médicales détaillées.'
      }
      filterBar={questionsFilterBar}
      headerAction={
        <div className="flex items-center gap-2">
          <Badge variant="info" icon={<SparkleIcon className="h-3 w-3" />}>
            {isAr ? 'وضع تجريبي' : 'Mode Démo'}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<BookOpenIcon className="h-4 w-4" />}
            onClick={() => navigate('/courses')}
          >
            {isAr ? 'تصفح الدورات' : 'Explorer les cours'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        {/* Content Area */}
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((idx) => (
              <Card
                key={idx}
                variant="default"
                padding="none"
                className="h-[170px] rounded-[var(--radius-xl)] animate-pulse shadow-[var(--shadow-soft)]"
              />
            ))}
          </div>
        ) : error ? (
          <Alert
            variant="danger"
            title={isAr ? 'خطأ في التحميل' : 'Erreur de chargement'}
            action={
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                onClick={() => void loadQuestions()}
              >
                {isAr ? 'إعادة المحاولة' : 'Réessayer'}
              </Button>
            }
          >
            {error}
          </Alert>
        ) : filtered.length === 0 ? (
          <Card
            variant="default"
            padding="none"
            className="rounded-[var(--radius-xl)] p-10 text-center flex flex-col items-center justify-center shadow-[var(--shadow-soft)]"
          >
            <QuestionIcon className="h-10 w-10 text-brand-azure mb-3" />
            <h3 className="text-lg font-bold text-ink-primary">
              {isAr ? 'لا توجد أسئلة تطابق البحث' : 'Aucune question trouvée'}
            </h3>
            <p className="mt-1 text-sm text-ink-muted max-w-md">
              {isAr
                ? 'يمكنك طرح أسئلتك مباشرة من صفحات الدروس وسيقوم الأساتذة بالإجابة عليها هنا.'
                : 'Posez vos questions depuis la fiche détaillée d’un cours ou d’une leçon pour recevoir les explications de nos enseignants.'}
            </p>
            <div className="mt-5">
              <Button
                variant="primary"
                size="sm"
                rightIcon={<ArrowRightIcon className="h-4 w-4" />}
                onClick={() => navigate('/courses')}
              >
                {isAr ? 'الانتقال إلى الدورات' : 'Accéder aux cours'}
              </Button>
            </div>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {filtered.map((item) => (
              <Card
                key={item.id}
                variant="default"
                padding="none"
                className="rounded-[var(--radius-xl)] p-5 sm:p-6 shadow-[var(--shadow-soft)] transition-all duration-200 hover:shadow-[var(--shadow-elevated)] flex flex-col gap-4"
              >
                {/* Header: Course / Lesson Context + Status Badge */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span className="font-semibold text-brand-navy">
                      {item.courseTitle}
                    </span>
                    {item.courseSpecialty && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.courseSpecialty}</span>
                      </>
                    )}
                    {item.lessonTitle && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-brand-azure">
                          {item.lessonTitle}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {item.status === 'answered' ? (
                      <Badge
                        variant="success"
                        icon={<CheckCircleIcon className="h-3 w-3" />}
                      >
                        {isAr ? 'تمت الإجابة' : 'Répondue'}
                      </Badge>
                    ) : (
                      <Badge
                        variant="warning"
                        icon={<ClockIcon className="h-3 w-3" />}
                      >
                        {isAr ? 'قيد الانتظار' : 'En attente de réponse'}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Question body */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-start gap-2.5">
                    <ChatCircleTextIcon className="h-4 w-4 text-brand-azure shrink-0 mt-0.5" />
                    <p className="text-sm font-semibold text-ink-primary leading-relaxed">
                      {item.question}
                    </p>
                  </div>
                  <span className="text-[11px] text-ink-muted pl-6.5 rtl:pr-6.5 rtl:pl-0">
                    {isAr ? `تاريخ الطرح: ${item.askedAt}` : `Posée le ${item.askedAt}`}
                  </span>
                </div>

                {/* Teacher Reply Section if answered */}
                {item.answer ? (
                  <div className="rounded-[var(--radius-lg)] bg-surface-secondary/70 border border-line-subtle p-4 mt-1 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-block w-2 h-2 rounded-full bg-semantic-success-text" />
                        <span className="text-xs font-bold text-brand-navy">
                          {item.answer.responderName}
                        </span>
                        {item.answer.responderRole && (
                          <span className="text-[11px] text-ink-muted hidden sm:inline">
                            {inParens(item.answer.responderRole)}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-ink-muted font-mono">
                        {item.answer.answeredAt}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed whitespace-pre-line pl-4 rtl:pr-4 rtl:pl-0 border-l-2 rtl:border-r-2 rtl:border-l-0 border-brand-azure">
                      {item.answer.content}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-[var(--radius-md)] bg-amber-500/10 border border-amber-500/20 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <ClockIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {isAr
                        ? 'سؤالك قيد المراجعة وسيقوم أستاذ المقرر بالرد قريباً.'
                        : 'Votre question a été transmise à l’enseignant responsable. La réponse apparaîtra ici dès publication.'}
                    </span>
                  </div>
                )}

                {/* Footer action */}
                <div className="pt-2 border-t border-line-subtle flex items-center justify-end">
                  <Link
                    to={`/courses/${item.courseId}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-azure hover:underline"
                  >
                    <span>{isAr ? 'عرض المقرر' : 'Accéder au cours'}</span>
                    <ArrowSquareOutIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </StudentShell>
  );
};

export default QuestionsPage;
