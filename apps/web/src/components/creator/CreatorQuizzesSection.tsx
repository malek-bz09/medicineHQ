'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from '@/i18n/navigation';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Alert, Badge, Button, Card, Input, Select, Textarea } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import {
  createCreatorQuiz,
  deleteCreatorQuiz,
  updateCreatorQuiz,
  type Course,
  type Quiz,
  type QuizUpsertPayload,
  type TeacherIdentity,
} from '@/lib/api';
import {
  ACADEMIC_LEVELS_STUDENT,
  MEDICAL_SPECIALTIES,
} from '@/services/mocks/mockData';

export interface CreatorQuizzesSectionProps {
  quizzes: Quiz[];
  courses: Course[];
  teacher: TeacherIdentity;
  onQuizzesChange: (quizzes: Quiz[]) => void;
}

interface EditableQuestionDraft {
  id?: string;
  clinicalContext: string;
  stem: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOptionId: 'a' | 'b' | 'c' | 'd';
  explanation: string;
}

const createEmptyQuestion = (): EditableQuestionDraft => ({
  clinicalContext: '',
  stem: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOptionId: 'a',
  explanation: '',
});

export const CreatorQuizzesSection: React.FC<CreatorQuizzesSectionProps> = ({
  quizzes,
  courses,
  teacher,
  onQuizzesChange,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Quiz series metadata
  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState(teacher.specialty || 'Cardiologie');
  const [academicYear, setAcademicYear] = useState('DFASM2 (5e année)');
  const [courseId, setCourseId] = useState('');
  const [difficulty, setDifficulty] = useState<Quiz['difficulty']>('Intermédiaire');
  const [estimatedMinutes, setEstimatedMinutes] = useState('10');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<EditableQuestionDraft[]>([createEmptyQuestion()]);

  const openCreate = () => {
    setEditingQuiz(null);
    setError(null);
    setTitle('');
    setSpecialty(teacher.specialty || 'Cardiologie');
    setAcademicYear('DFASM2 (5e année)');
    setCourseId('');
    setDifficulty('Intermédiaire');
    setEstimatedMinutes('10');
    setDescription('');
    setQuestions([createEmptyQuestion()]);
    setDialogOpen(true);
  };

  const openEdit = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setError(null);
    setTitle(quiz.title);
    setSpecialty(quiz.specialty);
    setAcademicYear(quiz.academicYear);
    setCourseId(quiz.courseId || '');
    setDifficulty(quiz.difficulty);
    setEstimatedMinutes(String(quiz.estimatedMinutes));
    setDescription(quiz.description);
    setQuestions(
      quiz.questions.map((q) => ({
        id: q.id,
        clinicalContext: q.clinicalContext || '',
        stem: q.stem,
        optionA: q.options[0]?.text || '',
        optionB: q.options[1]?.text || '',
        optionC: q.options[2]?.text || '',
        optionD: q.options[3]?.text || '',
        correctOptionId: (q.correctOptionId as 'a' | 'b' | 'c' | 'd') || 'a',
        explanation: q.explanation,
      }))
    );
    setDialogOpen(true);
  };

  useEffect(() => {
    const isNew = searchParams.get('new');
    const editId = searchParams.get('edit');
    if (isNew === '1') {
      openCreate();
      setSearchParams({}, { replace: true });
    } else if (editId) {
      const target = quizzes.find((q) => q.id === editId);
      if (target) openEdit(target);
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, quizzes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quizzes;
    return quizzes.filter((item) =>
      `${item.title} ${item.specialty} ${item.academicYear} ${item.difficulty}`
        .toLowerCase()
        .includes(q)
    );
  }, [quizzes, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      setError('Veuillez saisir un intitulé de série QCM.');
      return;
    }

    const validQuestions = questions.filter(
      (q) => q.stem.trim().length >= 4 && q.optionA.trim() && q.optionB.trim()
    );
    if (validQuestions.length === 0) {
      setError('Ajoutez au moins une question complète avec minimum 2 propositions.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const payload: QuizUpsertPayload = {
        title: title.trim(),
        specialty,
        academicYear,
        courseId: courseId || undefined,
        description:
          description.trim() ||
          'Série d’entraînement clinique avec corrections commentées.',
        difficulty,
        estimatedMinutes: Math.max(2, Number(estimatedMinutes) || 10),
        questions: validQuestions.map((q) => {
          const opts = [
            { id: 'a', text: q.optionA.trim() },
            { id: 'b', text: q.optionB.trim() },
            ...(q.optionC.trim() ? [{ id: 'c', text: q.optionC.trim() }] : []),
            ...(q.optionD.trim() ? [{ id: 'd', text: q.optionD.trim() }] : []),
          ];
          const safeCorrect = opts.some((o) => o.id === q.correctOptionId)
            ? q.correctOptionId
            : 'a';
          return {
            id: q.id,
            clinicalContext: q.clinicalContext.trim() || undefined,
            stem: q.stem.trim(),
            options: opts,
            correctOptionId: safeCorrect,
            explanation:
              q.explanation.trim() || 'Référez-vous au cours associé pour le détail physiopathologique.',
          };
        }),
      };

      if (editingQuiz) {
        const updated = await updateCreatorQuiz(editingQuiz.id, payload);
        onQuizzesChange(quizzes.map((item) => (item.id === updated.id ? updated : item)));
        setFeedback(`Série QCM « ${updated.title} » mise à jour (${updated.questionsCount} questions).`);
      } else {
        const created = await createCreatorQuiz(payload, teacher);
        onQuizzesChange([created, ...quizzes]);
        setFeedback(`Série QCM « ${created.title} » publiée dans la banque QCM.`);
      }
      setDialogOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (quiz: Quiz) => {
    await deleteCreatorQuiz(quiz.id);
    onQuizzesChange(quizzes.filter((q) => q.id !== quiz.id));
    setFeedback(`Série QCM « ${quiz.title} » supprimée.`);
  };

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {feedback && <Alert variant="success">{feedback}</Alert>}

      <Card variant="default" padding="sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:w-[320px]">
            <Input
              placeholder="Rechercher une série QCM..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>

          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreate}
          >
            Créer un QCM
          </Button>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <ClipboardCheck className="h-9 w-9 text-brand-azure mx-auto mb-3" />
          <h2 className="text-lg font-bold text-ink-primary">Aucune série QCM</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Rédigez des cas cliniques progressifs et QCM corrigés pour vos promotions.
          </p>
          <Button
            variant="primary"
            size="sm"
            className="mt-4"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={openCreate}
          >
            Créer une série QCM
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-[var(--space-4)]">
          {filtered.map((quiz) => (
            <Card key={quiz.id} variant="default" padding="md">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <Badge
                      variant={
                        quiz.difficulty === 'Clinique avancé'
                          ? 'warning'
                          : quiz.difficulty === 'Intermédiaire'
                            ? 'info'
                            : 'neutral'
                      }
                    >
                      {quiz.difficulty}
                    </Badge>
                    <span className="text-xs text-ink-muted">
                      {quiz.specialty} · {quiz.academicYear}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-ink-primary">{quiz.title}</h3>
                  <p className="mt-1 text-sm text-ink-secondary">{quiz.description}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-ink-muted">
                    <span>{quiz.questionsCount} questions</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {quiz.estimatedMinutes} min
                    </span>
                    <Link
                      to={`/qcm/${quiz.id}`}
                      className="inline-flex items-center gap-1 text-brand-azure hover:underline font-sans font-semibold"
                    >
                      <span>Tester en mode étudiant</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => openEdit(quiz)}
                  >
                    Éditer les questions
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[var(--color-semantic-danger-text)]"
                    aria-label={`Supprimer ${quiz.title}`}
                    onClick={() => void handleDelete(quiz)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* QCM Builder Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingQuiz ? 'Éditer la série QCM' : 'Créer une nouvelle série QCM'}
            </DialogTitle>
            <DialogDescription>
              Paramétrez la série puis rédigez chaque question clinique avec ses 4 propositions et son explication corrigée.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-5">
            {error && <Alert variant="danger">{error}</Alert>}

            <div className="grid grid-cols-1 gap-4 p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-secondary/50 border border-line-subtle">
              <Input
                label="Titre de la série QCM"
                placeholder="Ex. Troubles du rythme supraventriculaire en urgence"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  label="Spécialité"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  options={MEDICAL_SPECIALTIES.map((s) => ({ value: s, label: s }))}
                />
                <Select
                  label="Niveau ciblé"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  options={ACADEMIC_LEVELS_STUDENT.map((y) => ({ value: y, label: y }))}
                />
                <Select
                  label="Difficulté"
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as Quiz['difficulty'])
                  }
                  options={[
                    { value: 'Fondamental', label: 'Fondamental' },
                    { value: 'Intermédiaire', label: 'Intermédiaire' },
                    { value: 'Clinique avancé', label: 'Clinique avancé' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Cours associé (optionnel)"
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  options={[
                    { value: '', label: 'Série autonome (Banque QCM)' },
                    ...courses.map((c) => ({ value: c.id, label: c.title })),
                  ]}
                />
                <Input
                  label="Durée estimée (min)"
                  type="number"
                  min={2}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(e.target.value)}
                />
              </div>

              <Textarea
                label="Présentation courte"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Dynamic Questions Builder */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-ink-primary">
                  Questions ({questions.length})
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() =>
                    setQuestions((prev) => [...prev, createEmptyQuestion()])
                  }
                >
                  Ajouter une question
                </Button>
              </div>

              {questions.map((q, idx) => (
                <div
                  key={idx}
                  className="p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-primary border border-line-subtle flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold font-mono uppercase tracking-wider text-brand-navy">
                      Question {idx + 1}
                    </span>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-xs font-semibold text-[var(--color-semantic-danger-text)] hover:underline cursor-pointer"
                      >
                        Retirer
                      </button>
                    )}
                  </div>

                  <Textarea
                    label="Vignette clinique (optionnel)"
                    placeholder="Ex. Un patient de 68 ans présente une dyspnée aiguë..."
                    value={q.clinicalContext}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, clinicalContext: e.target.value } : item
                        )
                      )
                    }
                  />

                  <Input
                    label="Énoncé de la question"
                    placeholder="Quelle est votre conduite diagnostique immédiate ?"
                    required
                    value={q.stem}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, stem: e.target.value } : item
                        )
                      )
                    }
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Option A"
                      required
                      value={q.optionA}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, optionA: e.target.value } : item
                          )
                        )
                      }
                    />
                    <Input
                      label="Option B"
                      required
                      value={q.optionB}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, optionB: e.target.value } : item
                          )
                        )
                      }
                    />
                    <Input
                      label="Option C"
                      value={q.optionC}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, optionC: e.target.value } : item
                          )
                        )
                      }
                    />
                    <Input
                      label="Option D"
                      value={q.optionD}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, optionD: e.target.value } : item
                          )
                        )
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                    <Select
                      label="Bonne réponse"
                      value={q.correctOptionId}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  correctOptionId: e.target.value as 'a' | 'b' | 'c' | 'd',
                                }
                              : item
                          )
                        )
                      }
                      options={[
                        { value: 'a', label: 'Option A' },
                        { value: 'b', label: 'Option B' },
                        { value: 'c', label: 'Option C' },
                        { value: 'd', label: 'Option D' },
                      ]}
                    />

                    <div className="sm:col-span-2">
                      <Textarea
                        label="Explication pédagogique corrigée"
                        placeholder="Justifiez la réponse exacte et les pièges des distracteurs..."
                        value={q.explanation}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, explanation: e.target.value } : item
                            )
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-line-subtle">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={saving}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
              >
                {editingQuiz ? 'Enregistrer la série' : 'Publier le QCM'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
