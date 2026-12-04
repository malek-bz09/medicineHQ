'use client';

import { useLocale } from 'next-intl';
import React, { useMemo, useState } from 'react';
import { Link } from '@/i18n/navigation';
import {
  ArrowSquareOutIcon,
  ChatCircleTextIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  PaperPlaneTiltIcon,
} from '@phosphor-icons/react';
import {
  Alert,
  Badge,
  Button,
  Card,
  FilterBar,
  FilterTabButton,
  Input,
  Textarea,
} from '@/components/ui';
import {
  replyToStudentQuestion,
  type CreatorQuestionThread,
  type TeacherIdentity,
} from '@/lib/api';

const STRINGS = {
  fr: {
    emptyTitle: 'Aucune question dans cette file',
    emptyHint: 'Les questions posées par les étudiants depuis vos fiches de cours apparaissent ici.',
    viewCourse: 'Voir le cours',
    editAnswer: 'Modifier la réponse',
    cancel: 'Annuler',
    publishAnswer: 'Publier la réponse',
  },
  ar: {
    emptyTitle: 'لا توجد أسئلة في هذه القائمة',
    emptyHint: 'تظهر هنا الأسئلة التي يطرحها الطلاب من صفحات دروسك.',
    viewCourse: 'عرض الدرس',
    editAnswer: 'تعديل الإجابة',
    cancel: 'إلغاء',
    publishAnswer: 'نشر الإجابة',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

export interface CreatorQuestionsSectionProps {
  questions: CreatorQuestionThread[];
  teacher: TeacherIdentity;
  onQuestionsChange: (questions: CreatorQuestionThread[]) => void;
}

export const CreatorQuestionsSection: React.FC<CreatorQuestionsSectionProps> = ({
  questions,
  teacher,
  onQuestionsChange,
}) => {
  const ui = useUi();
  const [filter, setFilter] = useState<'all' | 'unanswered' | 'answered'>('all');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const unansweredCount = useMemo(
    () => questions.filter((q) => !q.answer).length,
    [questions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (filter === 'unanswered' && item.answer) return false;
      if (filter === 'answered' && !item.answer) return false;
      if (!q) return true;
      return `${item.question} ${item.courseTitle} ${item.authorName}`
        .toLowerCase()
        .includes(q);
    });
  }, [questions, filter, search]);

  const handleReply = async (thread: CreatorQuestionThread) => {
    const content = drafts[thread.id]?.trim() || '';
    if (content.length < 4) {
      setError('Votre réponse doit contenir au moins 4 caractères.');
      return;
    }

    setError(null);
    setFeedback(null);
    setSubmittingId(thread.id);
    try {
      const answer = await replyToStudentQuestion(thread.id, content, teacher);
      onQuestionsChange(
        questions.map((item) => (item.id === thread.id ? { ...item, answer } : item))
      );
      setDrafts((prev) => ({ ...prev, [thread.id]: '' }));
      setEditingId(null);
      setFeedback(`Réponse publiée sur le cours « ${thread.courseTitle} ».`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la publication.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {error && <Alert variant="danger">{error}</Alert>}
      {feedback && <Alert variant="success">{feedback}</Alert>}

      <Card variant="frosted" padding="sm">
        <FilterBar
          navLabel="Filtres des questions"
          search={
            <Input
              placeholder="Rechercher une question, un étudiant..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
              aria-label="Rechercher une question"
            />
          }
        >
          {(
            [
              { id: 'all', label: `Toutes (${questions.length})` },
              { id: 'unanswered', label: `En attente (${unansweredCount})` },
              {
                id: 'answered',
                label: `Répondues (${questions.length - unansweredCount})`,
              },
            ] as const
          ).map((tab) => (
            <FilterTabButton
              key={tab.id}
              isActive={filter === tab.id}
              className="font-mono tabular-nums"
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </FilterTabButton>
          ))}
        </FilterBar>
      </Card>

      {filtered.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <ChatCircleTextIcon
            className="h-9 w-9 text-brand-azure mx-auto mb-3"
          />
          <h2 className="text-lg font-bold text-ink-primary">
            {ui.emptyTitle}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {ui.emptyHint}
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-[var(--space-4)]">
          {filtered.map((thread) => {
            const isEditing = editingId === thread.id;
            return (
              <Card key={thread.id} variant="default" padding="md">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant={thread.answer ? 'success' : 'warning'}>
                      {thread.answer ? 'Répondue' : 'En attente'}
                    </Badge>
                    <span className="font-semibold text-ink-primary">
                      {thread.authorName} · {thread.authorYear}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-ink-muted">
                    <span className="font-mono tabular-nums">{thread.askedAt}</span>
                    <Link
                      to={`/courses/${thread.courseId}`}
                      className="inline-flex items-center gap-1 font-semibold text-brand-azure hover:underline"
                    >
                      <span>{ui.viewCourse}</span>
                      <ArrowSquareOutIcon className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                <p className="text-xs font-semibold text-brand-azure mb-1.5">
                  {thread.courseTitle}
                </p>
                <p className="text-sm sm:text-base text-ink-primary leading-relaxed">
                  {thread.question}
                </p>

                {thread.answer && !isEditing ? (
                  <div className="mt-4 p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-secondary/60 border border-line-subtle">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted mb-1">
                      <span className="inline-flex items-center gap-1.5 font-bold text-brand-navy">
                        <CheckCircleIcon className="h-3.5 w-3.5 text-brand-azure" />
                        {thread.answer.responderName} · {thread.answer.answeredAt}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(thread.id);
                          setDrafts((prev) => ({
                            ...prev,
                            [thread.id]: thread.answer?.content || '',
                          }));
                        }}
                        className="text-xs font-semibold text-brand-azure hover:underline cursor-pointer"
                      >
                        {ui.editAnswer}
                      </button>
                    </div>
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {thread.answer.content}
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 pt-3 border-t border-line-subtle flex flex-col gap-3">
                    <Textarea
                      label="Votre réponse pédagogique"
                      placeholder="Rédigez une explication claire et structurée pour l’étudiant..."
                      value={drafts[thread.id] || ''}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [thread.id]: e.target.value }))
                      }
                    />
                    <div className="flex justify-end gap-2">
                      {isEditing && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingId(null)}
                        >
                          {ui.cancel}
                        </Button>
                      )}
                      <Button
                        variant="primary"
                        size="sm"
                        isLoading={submittingId === thread.id}
                        leftIcon={<PaperPlaneTiltIcon className="h-3.5 w-3.5" />}
                        onClick={() => void handleReply(thread)}
                      >
                        {ui.publishAnswer}
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
