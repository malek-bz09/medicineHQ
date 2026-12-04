'use client';

import { useLocale } from 'next-intl';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from '@/i18n/navigation';
import {
  CreatorCoursesSection,
  CreatorLiveSessionsSection,
  CreatorOverviewSection,
  CreatorPublicationsSection,
  CreatorQuestionsSection,
  CreatorQuizzesSection,
  CreatorRevenueSection,
  CreatorShell,
  type CreatorSectionId,
} from '@/components/creator';
import { Alert, Button, Card } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import {
  getCreatorBooks,
  getCreatorCourses,
  getCreatorLiveSessions,
  getCreatorOverview,
  getCreatorPracticalTrainings,
  getCreatorProfessionalTrainings,
  getCreatorQuestions,
  getCreatorQuizzes,
  getCreatorRevenue,
  type BookPublication,
  type Course,
  type CreatorOverviewData,
  type CreatorQuestionThread,
  type CreatorRevenueSummary,
  type LiveSession,
  type PracticalTraining,
  type ProfessionalTraining,
  type Quiz,
  type TeacherIdentity,
} from '@/lib/api';

const STRINGS = {
  fr: {
    retryLoading: 'Réessayer le chargement',
  },
  ar: {
    retryLoading: 'إعادة محاولة التحميل',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

const SECTION_META: Record<CreatorSectionId, { title: string; subtitle: string }> = {
  overview: {
    title: 'Vue d’ensemble',
    subtitle:
      'Suivez vos apprenants, questions en attente, sessions live et revenus depuis votre espace enseignant.',
  },
  courses: {
    title: 'Cours & Curriculum',
    subtitle:
      'Créez de nouveaux cours, éditez vos fiches et structurez modules, leçons et supports PDF.',
  },
  'live-sessions': {
    title: 'Sessions Live',
    subtitle:
      'Planifiez, ouvrez et animez vos webinaires cliniques et ateliers interactifs en direct.',
  },
  questions: {
    title: 'Questions étudiants',
    subtitle:
      'Répondez aux interrogations posées sur vos cours ; vos réponses s’affichent immédiatement aux apprenants.',
  },
  books: {
    title: 'Livres & Manuels',
    subtitle: 'Publiez et diffusez vos polycopiés, manuels de référence et ouvrages médicaux.',
  },
  practical: {
    title: 'Formations pratiques',
    subtitle:
      'Organisez des ateliers gestes techniques, simulation ECOS et travaux dirigés encadrés.',
  },
  professional: {
    title: 'Formations pro & DPC',
    subtitle: 'Déployez des parcours de formation continue certifiants pour médecins et internes.',
  },
  quizzes: {
    title: 'Créateur QCM',
    subtitle:
      'Concevez des séries de QCM avec vignettes cliniques et corrections détaillées synchronisées avec la banque.',
  },
  revenue: {
    title: 'Revenus & Virements',
    subtitle:
      'Consultez vos encaissements mensuels, le détail des ventes et demandez vos virements bancaires.',
  },
};

function resolveSectionId(param?: string): CreatorSectionId {
  if (param && param in SECTION_META) {
    return param as CreatorSectionId;
  }
  return 'overview';
}

/** Resolves to `fallback` when a workspace section's request fails. */
function optionalSection<T>(request: Promise<T>, fallback: T): Promise<T> {
  return request.catch(() => fallback);
}

const EMPTY_REVENUE: CreatorRevenueSummary = {
  grossRevenue: 0,
  netRevenue: 0,
  monthRevenue: 0,
  availableBalance: 0,
  pendingBalance: 0,
  salesCount: 0,
  monthlySeries: [],
  transactions: [],
  payouts: [],
};

/** Overview built from the course list when the overview endpoint is missing. */
function emptyOverview(courses: Course[]): CreatorOverviewData {
  return {
    publishedCoursesCount: courses.filter((course) => course.publishStatus === 'published').length,
    draftCoursesCount: courses.filter((course) => course.publishStatus === 'draft').length,
    totalLearnersCount: 0,
    unansweredQuestionsCount: 0,
    upcomingLiveSessionsCount: 0,
    quizzesCount: 0,
    publicationsCount: 0,
    monthRevenue: 0,
    availableBalance: 0,
    recentCourses: courses.slice(0, 3),
    upcomingSessions: [],
    pendingQuestions: [],
  };
}

export const CreatorDashboardPage: React.FC = () => {
  const ui = useUi();
  const { section } = useParams<{ section?: string }>();
  const { user } = useAuth();
  const activeSection = resolveSectionId(section);
  const meta = SECTION_META[activeSection];

  const teacher: TeacherIdentity = useMemo(
    () => ({
      id: user?.id || 'tch_01',
      name: user ? `${user.firstName} ${user.lastName}` : 'Pr. Claire Dubois',
      title: user?.academicLevel || 'Professeur · PU-PH',
      institution: user?.university || 'Hospices Civils de Lyon',
      avatarUrl: user?.avatarUrl,
      specialty: user?.specialty || 'Cardiologie',
    }),
    [user],
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<CreatorOverviewData | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSession[]>([]);
  const [questions, setQuestions] = useState<CreatorQuestionThread[]>([]);
  const [books, setBooks] = useState<BookPublication[]>([]);
  const [practicalTrainings, setPracticalTrainings] = useState<PracticalTraining[]>([]);
  const [professionalTrainings, setProfessionalTrainings] = useState<ProfessionalTraining[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [revenue, setRevenue] = useState<CreatorRevenueSummary | null>(null);

  // Fetches the workspace; state is only set in the promise callbacks (after the
  // requests resolve), so it is safe to start from an effect.
  const fetchWorkspace = useCallback(
    () =>
      // Only the course list is required. The other sections have no API
      // endpoint yet (later releases): a failed request shows an empty section
      // instead of failing the whole workspace.
      getCreatorCourses(teacher.id, teacher)
        .then((coursesData) =>
          Promise.all([
            optionalSection(getCreatorOverview(teacher.id), emptyOverview(coursesData)),
            coursesData,
            optionalSection(getCreatorLiveSessions(teacher.id), []),
            optionalSection(getCreatorQuestions(teacher.id), []),
            optionalSection(getCreatorBooks(teacher.id), []),
            optionalSection(getCreatorPracticalTrainings(teacher.id), []),
            optionalSection(getCreatorProfessionalTrainings(teacher.id), []),
            optionalSection(getCreatorQuizzes(teacher.id), []),
            optionalSection(getCreatorRevenue(), EMPTY_REVENUE),
          ] as const),
        )
        .then(
          ([
            overviewData,
            coursesData,
            sessionsData,
            questionsData,
            booksData,
            practicalData,
            professionalData,
            quizzesData,
            revenueData,
          ]) => {
            setOverview(overviewData);
            setCourses(coursesData);
            setLiveSessions(sessionsData);
            setQuestions(questionsData);
            setBooks(booksData);
            setPracticalTrainings(practicalData);
            setProfessionalTrainings(professionalData);
            setQuizzes(quizzesData);
            setRevenue(revenueData);
          },
        )
        .catch((err: unknown) => {
          setError(
            err instanceof Error
              ? err.message
              : 'Impossible de charger votre espace créateur pour le moment.',
          );
        })
        .finally(() => {
          setLoading(false);
        }),
    [teacher.id],
  );

  // Reset the loading state during render when the teacher changes (the initial
  // state already covers the first load).
  const [workspaceTeacherId, setWorkspaceTeacherId] = useState(teacher.id);
  if (workspaceTeacherId !== teacher.id) {
    setWorkspaceTeacherId(teacher.id);
    setLoading(true);
    setError(null);
  }

  useEffect(() => {
    void fetchWorkspace();
  }, [fetchWorkspace]);

  const loadWorkspace = () => {
    setLoading(true);
    setError(null);
    void fetchWorkspace();
  };

  const refreshOverview = useCallback(async () => {
    try {
      const nextOverview = await getCreatorOverview(teacher.id);
      setOverview(nextOverview);
    } catch {
      // Keep current snapshot if background overview refresh fails
    }
  }, [teacher.id]);

  const refreshRevenue = useCallback(async () => {
    const nextRevenue = await getCreatorRevenue();
    setRevenue(nextRevenue);
    await refreshOverview();
  }, [refreshOverview]);

  const unansweredCount = useMemo(() => questions.filter((q) => !q.answer).length, [questions]);

  const handleCoursesChange = (next: Course[]) => {
    setCourses(next);
    void refreshOverview();
  };

  const handleSessionsChange = (next: LiveSession[]) => {
    setLiveSessions(next);
    void refreshOverview();
  };

  const handleQuestionsChange = (next: CreatorQuestionThread[]) => {
    setQuestions(next);
    void refreshOverview();
  };

  const handleBooksChange = (next: BookPublication[]) => {
    setBooks(next);
    void refreshOverview();
  };

  const handlePracticalChange = (next: PracticalTraining[]) => {
    setPracticalTrainings(next);
    void refreshOverview();
  };

  const handleProfessionalChange = (next: ProfessionalTraining[]) => {
    setProfessionalTrainings(next);
    void refreshOverview();
  };

  const handleQuizzesChange = (next: Quiz[]) => {
    setQuizzes(next);
    void refreshOverview();
  };

  const isHeaderless = activeSection === 'overview' || activeSection === 'revenue';

  return (
    <CreatorShell
      activeSection={activeSection}
      sectionTitle={isHeaderless ? undefined : meta.title}
      sectionSubtitle={isHeaderless ? undefined : meta.subtitle}
      unansweredCount={unansweredCount}
    >
      {error ? (
        <Card variant="default" padding="lg" className="flex flex-col items-start gap-4">
          <Alert variant="danger" className="w-full">
            {error}
          </Alert>
          <Button variant="primary" size="sm" onClick={loadWorkspace}>
            {ui.retryLoading}
          </Button>
        </Card>
      ) : loading || !overview || !revenue ? (
        <div className="flex flex-col gap-[var(--space-6)]" aria-busy="true">
          <div className="h-[168px] rounded-[var(--radius-md)] bg-surface-primary border border-line-subtle animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[var(--space-4)]">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[118px] rounded-[var(--radius-md)] bg-surface-primary border border-line-subtle animate-pulse"
              />
            ))}
          </div>
          <div className="h-[280px] rounded-[var(--radius-md)] bg-surface-primary border border-line-subtle animate-pulse" />
        </div>
      ) : (
        <>
          {activeSection === 'overview' && (
            <CreatorOverviewSection
              data={overview}
              teacherFirstName={user?.firstName || 'Claire'}
              courses={courses}
              quizzes={quizzes}
            />
          )}

          {activeSection === 'courses' && (
            <CreatorCoursesSection
              courses={courses}
              teacher={teacher}
              onCoursesChange={handleCoursesChange}
            />
          )}

          {activeSection === 'live-sessions' && (
            <CreatorLiveSessionsSection
              sessions={liveSessions}
              teacher={teacher}
              onSessionsChange={handleSessionsChange}
            />
          )}

          {activeSection === 'questions' && (
            <CreatorQuestionsSection
              questions={questions}
              teacher={teacher}
              onQuestionsChange={handleQuestionsChange}
            />
          )}

          {(activeSection === 'books' ||
            activeSection === 'practical' ||
            activeSection === 'professional') && (
            <CreatorPublicationsSection
              key={activeSection}
              mode={activeSection}
              books={books}
              practicalTrainings={practicalTrainings}
              professionalTrainings={professionalTrainings}
              teacher={teacher}
              onBooksChange={handleBooksChange}
              onPracticalChange={handlePracticalChange}
              onProfessionalChange={handleProfessionalChange}
            />
          )}

          {activeSection === 'quizzes' && (
            <CreatorQuizzesSection
              quizzes={quizzes}
              courses={courses}
              teacher={teacher}
              onQuizzesChange={handleQuizzesChange}
            />
          )}

          {activeSection === 'revenue' && (
            <CreatorRevenueSection revenue={revenue} onRevenueRefresh={refreshRevenue} />
          )}
        </>
      )}
    </CreatorShell>
  );
};

export default CreatorDashboardPage;
