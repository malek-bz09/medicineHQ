import {
  loadQuizAttempts,
  loadStoredQuizzes,
  mockDelay,
  saveQuizAttempt,
} from './mockStore';
import type { Quiz, QuizQuestionReview, QuizResult } from './types';

export interface QuizFilters {
  search?: string;
  specialty?: string;
  academicYear?: string;
  difficulty?: Quiz['difficulty'] | 'all';
  attemptStatus?: 'all' | 'completed' | 'todo';
}

export async function getQuizzes(filters?: QuizFilters): Promise<Quiz[]> {
  await mockDelay(200);

  const attempts = loadQuizAttempts();
  const quizzes = loadStoredQuizzes();
  const query = filters?.search?.trim().toLowerCase() || '';

  return quizzes.map((quiz) => ({
    ...quiz,
    lastAttempt: attempts[quiz.id],
  })).filter((quiz) => {
    if (filters?.specialty && filters.specialty !== 'all') {
      if (quiz.specialty !== filters.specialty) return false;
    }
    if (filters?.academicYear && filters.academicYear !== 'all') {
      if (quiz.academicYear !== filters.academicYear) return false;
    }
    if (filters?.difficulty && filters.difficulty !== 'all') {
      if (quiz.difficulty !== filters.difficulty) return false;
    }
    if (filters?.attemptStatus && filters.attemptStatus !== 'all') {
      const done = Boolean(quiz.lastAttempt);
      if (filters.attemptStatus === 'completed' && !done) return false;
      if (filters.attemptStatus === 'todo' && done) return false;
    }
    if (query) {
      const text = `${quiz.title} ${quiz.specialty} ${quiz.description} ${quiz.academicYear} ${quiz.difficulty}`.toLowerCase();
      if (!text.includes(query)) return false;
    }
    return true;
  });
}

export async function getQuizFilterOptions(): Promise<{
  specialties: string[];
  academicYears: string[];
  difficulties: Quiz['difficulty'][];
}> {
  await mockDelay(80);

  const quizzes = loadStoredQuizzes();
  const specialties = Array.from(new Set(quizzes.map((q) => q.specialty)));
  const academicYears = Array.from(new Set(quizzes.map((q) => q.academicYear)));
  const difficulties: Quiz['difficulty'][] = [
    'Fondamental',
    'Intermédiaire',
    'Clinique avancé',
  ];

  return { specialties, academicYears, difficulties };
}

export async function getQuizById(quizId: string): Promise<Quiz> {
  await mockDelay(180);

  const quiz = loadStoredQuizzes().find((q) => q.id === quizId);
  if (!quiz) {
    throw new Error('Ce questionnaire QCM est introuvable.');
  }

  const attempts = loadQuizAttempts();
  return {
    ...quiz,
    lastAttempt: attempts[quiz.id],
  };
}

export async function submitQuizAttempt(
  quizId: string,
  answers: Record<string, string>,
  timeSpentSeconds?: number
): Promise<QuizResult> {
  await mockDelay(260);

  const quiz = loadStoredQuizzes().find((q) => q.id === quizId);
  if (!quiz) {
    throw new Error('Questionnaire introuvable.');
  }

  let score = 0;
  const reviews: QuizQuestionReview[] = quiz.questions.map((q) => {
    const selectedOptionId = answers[q.id];
    const isCorrect = selectedOptionId === q.correctOptionId;
    if (isCorrect) score += 1;

    return {
      questionId: q.id,
      order: q.order,
      stem: q.stem,
      clinicalContext: q.clinicalContext,
      options: q.options,
      selectedOptionId,
      correctOptionId: q.correctOptionId,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const total = quiz.questions.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const completedAt = new Date().toISOString();

  saveQuizAttempt(quiz.id, {
    score,
    total,
    percentage,
    completedAt,
  });

  return {
    quizId: quiz.id,
    quizTitle: quiz.title,
    score,
    total,
    percentage,
    completedAt,
    timeSpentSeconds,
    timeLimitMinutes: quiz.timeLimitMinutes || quiz.estimatedMinutes,
    reviews,
  };
}
