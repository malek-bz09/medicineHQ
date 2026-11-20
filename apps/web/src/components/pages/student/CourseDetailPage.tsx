'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from '@/i18n/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileDown,
  Lock,
  MessageSquare,
  Pencil,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react';
import { resolveAssetUrl } from '@/assets/media';
import { StudentShell } from '@/components/layout';
import { LESSON_TYPE_LABELS, LessonTypeIcon } from '@/components/student/LessonTypeIcon';
import { Alert, Avatar, Badge, Button, Card, Textarea } from '@/components/ui';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/shadcn/accordion';
import { Separator } from '@/components/ui/shadcn/separator';
import { useAuth } from '@/hooks/useAuth';
import {
  approveCourseAccessMock,
  askCourseQuestion,
  enrollInFreeCourse,
  getCourseById,
  isCourseUnlockedForYear,
  replyToStudentQuestion,
  requestCourseAccess,
  type Course,
  type CourseSupport,
  type Enrollment,
} from '@/lib/api';
import { USE_MOCKS } from '@/services/apiClient';

export const CourseDetailPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const isTeacher = user?.role === 'teacher';
  const studentAcademicYear = isTeacher
    ? 'Enseignant'
    : user?.academicLevel || 'DFASM2 (5e année)';
  const studentFullName = user
    ? `${user.firstName} ${user.lastName}`
    : isTeacher
      ? 'Enseignant MedHQ'
      : 'Étudiant MedHQ';

  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [coverError, setCoverError] = useState(false);

  // Supports download notice
  const [supportDownloaded, setSupportDownloaded] = useState<string | null>(null);

  // Q&A form + teacher inline reply
  const [questionDraft, setQuestionDraft] = useState('');
  const [qnaSubmitting, setQnaSubmitting] = useState(false);
  const [qnaError, setQnaError] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySubmittingId, setReplySubmittingId] = useState<string | null>(null);

  const loadCourse = useCallback(async () => {
    if (!courseId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await getCourseById(courseId);
      setCourse(res.course);
      setEnrollment(res.enrollment);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger la fiche de ce cours.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  const handleEnrollFree = async () => {
    if (!course) return;
    setActionLoading(true);
    setActionFeedback(null);
    try {
      const updated = await enrollInFreeCourse(
        course.id,
        user?.id || 'usr_approved_04',
        studentAcademicYear,
        user?.role
      );
      setEnrollment(updated);
      setActionFeedback('Inscription confirmée. Vous pouvez désormais suivre ce cours.');
    } catch (err) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Erreur lors de l’inscription.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestPaidAccess = async () => {
    if (!course) return;
    setActionLoading(true);
    setActionFeedback(null);
    try {
      const updated = await requestCourseAccess(
        course.id,
        user?.id || 'usr_approved_04',
        studentAcademicYear,
        user?.role
      );
      setEnrollment(updated);
      setActionFeedback(
        'Demande envoyée. Un administrateur activera votre accès après vérification.'
      );
    } catch (err) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Impossible d’envoyer la demande.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSimulateAdminApproval = async () => {
    if (!course) return;
    setActionLoading(true);
    try {
      const updated = await approveCourseAccessMock(course.id);
      setEnrollment(updated);
      setActionFeedback('Accès accordé par l’administrateur.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadSupport = (support: CourseSupport) => {
    if (!course) return;
    const text = [
      `MedHQ — Support pédagogique`,
      `Cours : ${course.title}`,
      `Document : ${support.title}`,
      `Publié par : ${support.uploadedBy}`,
      '',
      support.description,
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${support.title.toLowerCase().replace(/[^a-z0-9]+/gi, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setSupportDownloaded(`« ${support.title} » téléchargé.`);
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course) return;
    setQnaError(null);
    setQnaSubmitting(true);
    try {
      const created = await askCourseQuestion({
        courseId: course.id,
        authorName: studentFullName,
        authorYear: studentAcademicYear,
        question: questionDraft,
      });
      setCourse((prev) =>
        prev ? { ...prev, qna: [created, ...prev.qna] } : prev
      );
      setQuestionDraft('');
    } catch (err) {
      setQnaError(
        err instanceof Error ? err.message : 'Impossible d’envoyer votre question.'
      );
    } finally {
      setQnaSubmitting(false);
    }
  };

  const isUnlocked = course
    ? isCourseUnlockedForYear(course, studentAcademicYear, user?.role)
    : true;
  const isTeacherPracticalAccess = Boolean(isTeacher && course?.courseType === 'practical');
  const enrollmentStatus = enrollment?.status || 'not_enrolled';
  const hasAccess = (enrollmentStatus === 'access_granted' || isTeacherPracticalAccess) && isUnlocked;
  const isPendingApproval = !isTeacherPracticalAccess && enrollmentStatus === 'pending_admin_approval';

  const durationHours = course ? Math.floor(course.durationMinutes / 60) : 0;
  const durationMins = course ? course.durationMinutes % 60 : 0;
  const durationLabel =
    durationHours > 0
      ? `${durationHours}h ${durationMins > 0 ? `${durationMins}m` : ''}`
      : `${durationMins} min`;

  const handleTeacherReply = async (questionId: string) => {
    const content = replyDrafts[questionId]?.trim() || '';
    if (content.length < 4) {
      setQnaError('Votre réponse doit contenir au moins 4 caractères.');
      return;
    }
    setQnaError(null);
    setReplySubmittingId(questionId);
    try {
      const answer = await replyToStudentQuestion(questionId, content, {
        id: user?.id || 'tch_01',
        name: studentFullName,
        specialty: user?.specialty,
      });
      setCourse((prev) =>
        prev
          ? {
              ...prev,
              qna: prev.qna.map((item) =>
                item.id === questionId ? { ...item, answer } : item
              ),
            }
          : prev
      );
      setReplyDrafts((prev) => ({ ...prev, [questionId]: '' }));
    } catch (err) {
      setQnaError(
        err instanceof Error ? err.message : 'Impossible d’enregistrer la réponse.'
      );
    } finally {
      setReplySubmittingId(null);
    }
  };

  return (
    <StudentShell
      breadcrumb={
        <Link
          to="/courses"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-azure hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Retour au catalogue</span>
        </Link>
      }
      headerAction={
        isTeacher && course ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => navigate(`/teach/courses?edit=${course.id}`)}
            >
              Modifier ce cours
            </Button>
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('/teach')}
            >
              Access dashboard
            </Button>
          </div>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-6)]">
          <div className="lg:col-span-8 h-[520px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle" />
          <div className="lg:col-span-4 h-[320px] rounded-[var(--radius-md)] bg-surface-primary animate-pulse border border-line-subtle" />
        </div>
      ) : error || !course ? (
        <Alert
          variant="danger"
          title="Cours introuvable"
          action={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void loadCourse()}
            >
              Réessayer
            </Button>
          }
        >
          {error || 'Ce cours n’existe pas.'}
        </Alert>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[var(--space-6)] items-start">
          {/* LEFT COLUMN: 1-8 from Course Details Spec */}
          <div className="lg:col-span-8 flex flex-col gap-[var(--space-6)]">
            {/* 1. Course introduction & 2. Teacher profile */}
            <Card variant="default" padding="none" className="overflow-hidden">
              <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full bg-surface-deep border-b border-line-subtle overflow-hidden">
                {!coverError && course.coverUrl ? (
                  <img
                    src={resolveAssetUrl(course.coverUrl)}
                    alt={course.title}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    onError={() => setCoverError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full origami-grad-deep flex items-center justify-center text-ink-inverse">
                    <Stethoscope className="h-12 w-12" strokeWidth={1.5} />
                  </div>
                )}
              </div>

              <div className="p-[var(--space-6)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-[var(--space-3)]">
                  <span className="text-xs font-medium text-ink-muted">
                    {course.academicModule} · {course.specialty} · {course.academicYear} · {durationLabel}
                  </span>
                  {course.courseType === 'practical' ? (
                    <Badge variant="info" icon={<Stethoscope className="h-3 w-3" />}>
                      Pratique
                    </Badge>
                  ) : (
                    <Badge variant="neutral" icon={<BookOpen className="h-3 w-3" />}>
                      Théorique
                    </Badge>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary leading-tight">
                  {course.title}
                </h1>
                <p className="mt-[var(--space-2)] text-base text-ink-secondary">
                  {course.subtitle}
                </p>

                <p className="mt-[var(--space-4)] text-sm sm:text-base text-ink-secondary leading-relaxed">
                  {course.description}
                </p>

                {/* 2. Teacher profile */}
                <div className="mt-[var(--space-5)] pt-[var(--space-4)] border-t border-line-subtle flex items-center justify-between gap-[var(--space-3)] flex-wrap">
                  <div className="flex items-center gap-[var(--space-3)] min-w-0">
                    <Avatar
                      name={course.teacherName}
                      src={course.teacherAvatarUrl}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink-primary">
                        {course.teacherName}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {course.teacherTitle} · {course.teacherInstitution}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-ink-muted">
                    Publié par{' '}
                    {course.uploadedByRole === 'admin'
                      ? 'l’équipe pédagogique MedHQ'
                      : 'un enseignant MedHQ'}
                  </span>
                </div>
              </div>
            </Card>

            {/* 3. Learning objectives */}
            {course.objectives.length > 0 && (
              <Card variant="default" padding="md">
                <h2 className="text-lg font-bold text-ink-primary mb-[var(--space-3)]">
                  Objectifs d’apprentissage
                </h2>
                <ul className="grid grid-cols-1 gap-[var(--space-2)]">
                  {course.objectives.map((obj) => (
                    <li
                      key={obj}
                      className="flex items-start gap-[var(--space-2)] text-sm text-ink-secondary"
                    >
                      <CheckCircle2
                        className="h-4 w-4 text-brand-azure shrink-0 mt-0.5"
                        strokeWidth={1.85}
                        aria-hidden="true"
                      />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {/* 4. Course curriculum & 5. Modules and lessons */}
            <section aria-labelledby="curriculum-heading">
              <div className="flex items-center justify-between mb-[var(--space-3)]">
                <h2 id="curriculum-heading" className="text-lg font-bold text-ink-primary">
                  Programme du cours
                </h2>
                <span className="text-xs font-mono tabular-nums text-ink-muted">
                  {course.modulesCount} module{course.modulesCount > 1 ? 's' : ''} ·{' '}
                  {course.lessonsCount} leçon{course.lessonsCount > 1 ? 's' : ''} · {durationLabel}
                </span>
              </div>

              <Accordion
                type="multiple"
                defaultValue={course.modules.map((m) => m.id)}
                className="flex flex-col gap-[var(--space-3)]"
              >
                {course.modules.map((mod) => (
                  <AccordionItem key={mod.id} value={mod.id}>
                    <AccordionTrigger>
                      <div className="flex flex-col gap-0.5 pr-2">
                        <span className="text-sm sm:text-base font-bold text-ink-primary">
                          {mod.title}
                        </span>
                        <span className="text-xs font-normal text-ink-muted tabular-nums">
                          {mod.lessons.length} leçon{mod.lessons.length > 1 ? 's' : ''} ·{' '}
                          {mod.durationMinutes} min
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="!p-0">
                      <ul className="divide-y divide-line-subtle">
                        {mod.lessons.map((lesson) => {
                          const isCompleted =
                            enrollment?.completedLessonIds.includes(lesson.id) ?? false;

                          return (
                            <li key={lesson.id}>
                              {hasAccess ? (
                                <Link
                                  to={`/courses/${course.id}/learn/${lesson.id}`}
                                  className="flex items-center justify-between gap-[var(--space-3)] px-[var(--space-5)] py-[var(--space-3)] hover:bg-surface-secondary/70 origami-transition"
                                >
                                  <div className="flex items-center gap-[var(--space-3)] min-w-0">
                                    <LessonTypeIcon
                                      type={lesson.type}
                                      className="h-4 w-4 text-brand-azure shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-ink-primary truncate">
                                        {lesson.title}
                                      </p>
                                      <p className="text-xs text-ink-muted">
                                        {LESSON_TYPE_LABELS[lesson.type]}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-[var(--space-3)] shrink-0">
                                    {isCompleted && (
                                      <CheckCircle2
                                        className="h-4 w-4 text-brand-azure"
                                        aria-label="Terminée"
                                      />
                                    )}
                                    <span className="text-xs font-mono tabular-nums text-ink-muted">
                                      {lesson.durationMinutes} min
                                    </span>
                                  </div>
                                </Link>
                              ) : (
                                <div className="flex items-center justify-between gap-[var(--space-3)] px-[var(--space-5)] py-[var(--space-3)] opacity-80">
                                  <div className="flex items-center gap-[var(--space-3)] min-w-0">
                                    <LessonTypeIcon
                                      type={lesson.type}
                                      className="h-4 w-4 text-ink-muted shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-ink-primary truncate">
                                        {lesson.title}
                                      </p>
                                      <p className="text-xs text-ink-muted">
                                        {LESSON_TYPE_LABELS[lesson.type]}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-[var(--space-3)] shrink-0">
                                    <span className="text-xs font-mono tabular-nums text-ink-muted">
                                      {lesson.durationMinutes} min
                                    </span>
                                    <Lock
                                      className="h-3.5 w-3.5 text-ink-muted"
                                      aria-label="Verrouillée"
                                    />
                                  </div>
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </section>

            {/* 6. Course supports */}
            <Card variant="default" padding="md">
              <div className="flex items-center justify-between gap-2 mb-[var(--space-3)]">
                <h2 className="text-lg font-bold text-ink-primary">Supports de cours</h2>
                <span className="text-xs font-mono tabular-nums text-ink-muted">
                  {course.supports.length} fichier{course.supports.length > 1 ? 's' : ''}
                </span>
              </div>

              {supportDownloaded && (
                <Alert variant="success" className="mb-[var(--space-3)] !p-[var(--space-3)] text-xs">
                  {supportDownloaded}
                </Alert>
              )}

              {course.supports.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  Aucun support complémentaire n’est rattaché à ce module.
                </p>
              ) : (
                <ul className="divide-y divide-line-subtle">
                  {course.supports.map((support) => (
                    <li
                      key={support.id}
                      className="py-[var(--space-3)] first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <FileDown className="h-5 w-5 text-brand-azure shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink-primary truncate">
                            {support.title}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {support.format} · {support.sizeLabel} · {support.uploadedBy}
                          </p>
                        </div>
                      </div>

                      {hasAccess ? (
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Download className="h-3.5 w-3.5" />}
                          onClick={() => handleDownloadSupport(support)}
                        >
                          Télécharger
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted shrink-0">
                          <Lock className="h-3.5 w-3.5" />
                          <span>Réservé aux inscrits</span>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* 7. Student questions and answers */}
            <Card variant="default" padding="md">
              <div className="flex items-center gap-2 mb-[var(--space-4)]">
                <MessageSquare className="h-5 w-5 text-brand-azure" strokeWidth={1.75} />
                <h2 className="text-lg font-bold text-ink-primary">
                  Questions & réponses des étudiants
                </h2>
              </div>

              {hasAccess && (
                <form
                  onSubmit={(e) => void handleSubmitQuestion(e)}
                  className="mb-[var(--space-5)] flex flex-col gap-[var(--space-3)]"
                >
                  <Textarea
                    label="Poser une question à l’enseignant"
                    placeholder="Ex. Quelle conduite adopter devant un sus-ST isolé en aVR ?"
                    value={questionDraft}
                    onChange={(e) => setQuestionDraft(e.target.value)}
                    error={qnaError || undefined}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      isLoading={qnaSubmitting}
                      leftIcon={<Send className="h-3.5 w-3.5" />}
                    >
                      Envoyer la question
                    </Button>
                  </div>
                </form>
              )}

              {course.qna.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  Aucune question n’a encore été posée sur ce cours.
                </p>
              ) : (
                <div className="flex flex-col gap-[var(--space-4)]">
                  {course.qna.map((item) => (
                    <div
                      key={item.id}
                      className="p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-secondary/50 border border-line-subtle flex flex-col gap-[var(--space-3)]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted mb-1">
                          <span className="font-semibold text-ink-primary">
                            {item.authorName} · {item.authorYear}
                          </span>
                          <span>{item.askedAt}</span>
                        </div>
                        <p className="text-sm text-ink-primary leading-relaxed">
                          {item.question}
                        </p>
                      </div>

                      {item.answer ? (
                        <div className="pl-[var(--space-4)] border-l-2 border-brand-azure">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted mb-1">
                            <span className="font-bold text-brand-navy">
                              {item.answer.responderName} · {item.answer.responderRole}
                            </span>
                            <span>{item.answer.answeredAt}</span>
                          </div>
                          <p className="text-sm text-ink-secondary leading-relaxed">
                            {item.answer.content}
                          </p>
                        </div>
                      ) : isTeacher ? (
                        <div className="pt-[var(--space-2)] border-t border-line-subtle flex flex-col gap-2">
                          <Textarea
                            placeholder="Rédiger la réponse pédagogique..."
                            value={replyDrafts[item.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                          />
                          <div className="flex justify-end">
                            <Button
                              variant="primary"
                              size="sm"
                              isLoading={replySubmittingId === item.id}
                              leftIcon={<Send className="h-3.5 w-3.5" />}
                              onClick={() => void handleTeacherReply(item.id)}
                            >
                              Publier la réponse
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-ink-muted">
                          En attente de réponse de l’enseignant.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* 8. Reviews, if enabled */}
            {course.reviewsEnabled && course.reviews.length > 0 && (
              <Card variant="default" padding="md">
                <div className="flex items-center justify-between gap-2 mb-[var(--space-4)]">
                  <h2 className="text-lg font-bold text-ink-primary">
                    Avis des étudiants
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-ink-muted">
                    {course.reviews.length} avis
                  </span>
                </div>

                <div className="flex flex-col gap-[var(--space-4)]">
                  {course.reviews.map((rev, idx) => (
                    <React.Fragment key={rev.id}>
                      {idx > 0 && <Separator />}
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-ink-primary">
                              {rev.studentName}
                            </span>
                            <span className="text-xs text-ink-muted">
                              {rev.studentYear}
                            </span>
                          </div>
                          <div className="flex items-center gap-0.5 text-brand-azure">
                            {Array.from({ length: rev.rating }).map((_, starIdx) => (
                              <Star
                                key={starIdx}
                                className="h-3.5 w-3.5 fill-current"
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-ink-secondary leading-relaxed">
                          {rev.comment}
                        </p>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* 9. Registration or purchase Side Card (NO progress bar on Course Details) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-[84px]">
            <Card variant="folded" padding="lg" className="shadow-[var(--shadow-soft)]">
              <div className="flex items-center justify-between gap-3 mb-[var(--space-4)]">
                <div>
                  <p className="text-xs font-medium text-ink-muted">Tarif du module</p>
                  <p className="text-2xl sm:text-3xl font-extrabold font-[var(--font-mono)] tabular-nums text-brand-navy">
                    {course.isFree
                      ? 'Gratuit'
                      : `${course.priceAmount} ${course.currency}`}
                  </p>
                </div>

                {hasAccess && (
                  <Badge variant="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                    {isTeacherPracticalAccess && enrollmentStatus !== 'access_granted'
                      ? 'Accès enseignant'
                      : 'Inscrit'}
                  </Badge>
                )}
                {isPendingApproval && (
                  <Badge variant="warning" icon={<Clock className="h-3.5 w-3.5" />}>
                    En attente
                  </Badge>
                )}
              </div>

              {actionFeedback && (
                <Alert
                  variant={hasAccess ? 'success' : 'info'}
                  className="mb-[var(--space-4)] !p-[var(--space-3)] text-xs"
                >
                  {actionFeedback}
                </Alert>
              )}

              {!isUnlocked ? (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Alert variant="info" title="Pas encore débloquable">
                    <span className="text-xs leading-relaxed">
                      Ce cours pratique est réservé aux étudiants en{' '}
                      <strong>{course.academicYear}</strong> (votre année actuelle :{' '}
                      {studentAcademicYear}).
                    </span>
                  </Alert>
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    disabled
                    leftIcon={<Lock className="h-4 w-4" />}
                  >
                    Pas encore débloquable
                  </Button>
                </div>
              ) : hasAccess ? (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    leftIcon={<Play className="h-4 w-4" />}
                    onClick={() => navigate(`/courses/${course.id}/learn`)}
                  >
                    {isTeacherPracticalAccess && enrollmentStatus !== 'access_granted'
                      ? 'Ouvrir le cours pratique'
                      : 'Continuer'}
                  </Button>
                </div>
              ) : isPendingApproval ? (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Alert variant="warning" title="En attente d’approbation administrateur">
                    <span className="text-xs leading-relaxed">
                      Aucun paiement en ligne n’est effectué sur MedHQ : un administrateur activera votre accès manuellement.
                    </span>
                  </Alert>

                  <Button variant="secondary" size="md" fullWidth disabled>
                    En attente de validation
                  </Button>

                  {USE_MOCKS && (
                    <Button
                      variant="outline"
                      size="sm"
                      fullWidth
                      isLoading={actionLoading}
                      leftIcon={<ShieldCheck className="h-4 w-4" />}
                      onClick={() => void handleSimulateAdminApproval()}
                    >
                      Simuler « Accès accordé » (Mock)
                    </Button>
                  )}
                </div>
              ) : course.isFree ? (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    isLoading={actionLoading}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    onClick={() => void handleEnrollFree()}
                  >
                    S’inscrire
                  </Button>
                  <p className="text-xs text-ink-muted text-center">
                    Accès immédiat à toutes les leçons et supports du cours.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-[var(--space-3)]">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    isLoading={actionLoading}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    onClick={() => void handleRequestPaidAccess()}
                  >
                    Demander l’accès
                  </Button>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Pas de paiement en ligne : votre demande est transmise à l’administration qui ouvre votre accès manuellement.
                  </p>
                </div>
              )}

              {/* Course Metadata Summary */}
              <dl className="mt-[var(--space-5)] pt-[var(--space-4)] border-t border-line-subtle flex flex-col gap-[var(--space-2)] text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Module médical</dt>
                  <dd className="font-semibold text-ink-primary text-right">
                    {course.academicModule}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Année</dt>
                  <dd className="font-semibold text-ink-primary">{course.academicYear}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Contenu</dt>
                  <dd className="font-semibold font-[var(--font-mono)] tabular-nums text-ink-primary">
                    {course.modulesCount} module{course.modulesCount > 1 ? 's' : ''} ·{' '}
                    {course.lessonsCount} leçons
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Durée totale</dt>
                  <dd className="font-semibold font-[var(--font-mono)] tabular-nums text-ink-primary">
                    {durationLabel}
                  </dd>
                </div>
              </dl>
            </Card>
          </aside>
        </div>
      )}
    </StudentShell>
  );
};

export default CourseDetailPage;
