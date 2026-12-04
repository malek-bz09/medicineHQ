'use client';

import type {
  CourseStatus,
  EnrollmentList,
  MyOpportunityList,
  OpportunityStatus,
  TeacherCourseList,
} from '@mhq/contracts';
import { BookOpenIcon, BriefcaseIcon, ChalkboardTeacherIcon } from '@phosphor-icons/react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';
import { Alert, Badge, Button, Card, Spinner, type BadgeVariant } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

const STRINGS = {
  fr: {
    myCourses: 'Mes cours',
    followedCourses: 'Cours que je suis',
    coursesEmpty: 'Vous ne suivez encore aucun cours.',
    browse: 'Parcourir le catalogue',
    lessons: (done: number, total: number) => `${done} / ${total} leçons terminées`,
    continue: 'Continuer',
    percent: (n: number) => `${n} %`,
    authored: 'Cours que j’ai créés',
    authoredEmpty: 'Vous n’avez encore créé aucun cours.',
    create: 'Créer un cours',
    edit: 'Modifier',
    lessonCount: (n: number) => (n === 1 ? '1 leçon' : `${n} leçons`),
    courseStatus: {
      draft: 'Brouillon',
      pending_review: 'En cours de revue',
      published: 'Publié',
      refused: 'Refusé',
    } satisfies Record<CourseStatus, string>,
    myPosts: 'Mes annonces',
    postsEmpty: 'Vous n’avez publié aucune annonce.',
    newPost: 'Publier une annonce',
    managePosts: 'Gérer mes annonces',
    postStatus: {
      pending: 'En attente de modération',
      published: 'Publiée',
      refused: 'Refusée',
      removed: 'Retirée',
    } satisfies Record<OpportunityStatus, string>,
    comment: 'Commentaire de l’administrateur :',
    loading: 'Chargement…',
    error: 'Impossible de charger cette section.',
    retry: 'Réessayer',
  },
  ar: {
    myCourses: 'دروسي',
    followedCourses: 'الدروس التي أتابعها',
    coursesEmpty: 'لا تتابع أي درس بعد.',
    browse: 'تصفح الدروس',
    lessons: (done: number, total: number) => `${done} / ${total} حصص مكتملة`,
    continue: 'متابعة',
    percent: (n: number) => `${n}٪`,
    authored: 'الدروس التي أنشأتها',
    authoredEmpty: 'لم تنشئ أي درس بعد.',
    create: 'إنشاء درس',
    edit: 'تعديل',
    lessonCount: (n: number) => `${n} حصة`,
    courseStatus: {
      draft: 'مسودة',
      pending_review: 'قيد المراجعة',
      published: 'منشور',
      refused: 'مرفوض',
    } satisfies Record<CourseStatus, string>,
    myPosts: 'إعلاناتي',
    postsEmpty: 'لم تنشر أي إعلان.',
    newPost: 'نشر إعلان',
    managePosts: 'إدارة إعلاناتي',
    postStatus: {
      pending: 'في انتظار المراجعة',
      published: 'منشور',
      refused: 'مرفوض',
      removed: 'محذوف',
    } satisfies Record<OpportunityStatus, string>,
    comment: 'تعليق المشرف:',
    loading: 'جارٍ التحميل…',
    error: 'تعذر تحميل هذا القسم.',
    retry: 'إعادة المحاولة',
  },
} as const;

type Strings = (typeof STRINGS)[keyof typeof STRINGS];

function useStrings(): Strings {
  return useLocale() === 'ar' ? STRINGS.ar : STRINGS.fr;
}

const COURSE_BADGE: Record<CourseStatus, BadgeVariant> = {
  draft: 'neutral',
  pending_review: 'warning',
  published: 'success',
  refused: 'danger',
};

const POST_BADGE: Record<OpportunityStatus, BadgeVariant> = {
  pending: 'warning',
  published: 'success',
  refused: 'danger',
  removed: 'neutral',
};

const linkButtonClass =
  'inline-flex min-h-[40px] items-center justify-center rounded-[var(--radius-sm)] border border-line-default bg-surface-primary px-[var(--space-4)] text-sm font-semibold text-ink-primary origami-transition hover:border-brand-azure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-azure';

/** Card with a title, an optional action, and loading / error / empty states for one query. */
function Section<T>({
  icon,
  title,
  action,
  query,
  isEmpty,
  empty,
  children,
}: {
  icon: ReactNode;
  title: string;
  action?: ReactNode;
  query: UseQueryResult<T>;
  isEmpty: (data: T) => boolean;
  empty: ReactNode;
  children: (data: T) => ReactNode;
}) {
  const t = useStrings();
  let body: ReactNode;
  if (query.isPending) {
    body = (
      <div className="flex items-center gap-2 py-[var(--space-4)] text-sm text-ink-muted">
        <Spinner size="sm" label={t.loading} />
        <span>{t.loading}</span>
      </div>
    );
  } else if (query.isError) {
    body = (
      <Alert
        variant="danger"
        action={
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            {t.retry}
          </Button>
        }
      >
        {t.error}
      </Alert>
    );
  } else if (isEmpty(query.data)) {
    body = <div className="py-[var(--space-3)] text-sm text-ink-muted">{empty}</div>;
  } else {
    body = children(query.data);
  }

  return (
    <Card variant="default" padding="lg">
      <div className="mb-[var(--space-4)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-brand-azure" aria-hidden="true">
            {icon}
          </span>
          <h2 className="text-lg font-bold text-ink-primary">{title}</h2>
        </div>
        {action}
      </div>
      {body}
    </Card>
  );
}

function ReviewComment({ comment }: { comment: string | null | undefined }) {
  const t = useStrings();
  const text = comment?.trim();
  if (!text) return null;
  return (
    <p className="mt-2 text-xs text-ink-secondary">
      <span className="font-semibold">{t.comment}</span> <span dir="auto">{text}</span>
    </p>
  );
}

/** Followed courses with progress (`GET /me/enrollments`, spec §9 `/account`). */
export function MyCoursesSection({ isTeacher }: { isTeacher: boolean }) {
  const t = useStrings();
  const query = useQuery({
    queryKey: queryKeys.enrollments,
    queryFn: () => api<EnrollmentList>('/me/enrollments'),
  });

  return (
    <Section
      icon={<BookOpenIcon className="h-5 w-5" />}
      title={isTeacher ? t.followedCourses : t.myCourses}
      query={query}
      isEmpty={(data) => data.length === 0}
      empty={
        <div className="flex flex-col items-start gap-3">
          <p>{t.coursesEmpty}</p>
          <Link href="/courses" className={linkButtonClass}>
            {t.browse}
          </Link>
        </div>
      }
    >
      {(enrollments) => (
        <ul className="flex flex-col divide-y divide-line-subtle">
          {enrollments.map(({ course, progress }) => (
            <li
              key={course.id}
              className="flex flex-col gap-3 py-[var(--space-3)] sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <p dir="auto" className="truncate font-semibold text-ink-primary">
                  {course.title}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress.percent}
                    aria-label={course.title}
                    className="h-2 w-full max-w-[240px] overflow-hidden rounded-full bg-surface-secondary"
                  >
                    <div
                      className="h-full rounded-full bg-brand-azure"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-primary">
                    {t.percent(progress.percent)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  {t.lessons(progress.completedLessons, progress.totalLessons)}
                </p>
              </div>
              <Link href={`/courses/${course.slug}`} className={`${linkButtonClass} shrink-0`}>
                {t.continue}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** A teacher's own courses with status and latest review (`GET /teacher/courses`). */
export function AuthoredCoursesSection() {
  const t = useStrings();
  const query = useQuery({
    queryKey: queryKeys.teacherCourses,
    queryFn: () => api<TeacherCourseList>('/teacher/courses'),
  });

  return (
    <Section
      icon={<ChalkboardTeacherIcon className="h-5 w-5" />}
      title={t.authored}
      query={query}
      isEmpty={(data) => data.length === 0}
      empty={
        <div className="flex flex-col items-start gap-3">
          <p>{t.authoredEmpty}</p>
          <Link href="/teach/courses/new" className={linkButtonClass}>
            {t.create}
          </Link>
        </div>
      }
    >
      {(courses) => (
        <ul className="flex flex-col divide-y divide-line-subtle">
          {courses.map((course) => (
            <li
              key={course.id}
              className="flex flex-col gap-3 py-[var(--space-3)] sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p dir="auto" className="min-w-0 truncate font-semibold text-ink-primary">
                    {course.title}
                  </p>
                  <Badge variant={COURSE_BADGE[course.status]}>{t.courseStatus[course.status]}</Badge>
                </div>
                <p className="mt-1 text-xs text-ink-muted">{t.lessonCount(course.lessonCount)}</p>
                {course.status !== 'published' && (
                  <ReviewComment comment={course.latestReview?.comment} />
                )}
              </div>
              <Link href={`/teach/courses/${course.id}`} className={`${linkButtonClass} shrink-0`}>
                {t.edit}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** Own opportunity posts in every status with the admin's comment (`GET /me/opportunities`). */
export function MyOpportunitiesSection() {
  const t = useStrings();
  const locale = useLocale();
  const query = useQuery({
    queryKey: queryKeys.myOpportunities,
    queryFn: () => api<MyOpportunityList>('/me/opportunities'),
  });

  return (
    <Section
      icon={<BriefcaseIcon className="h-5 w-5" />}
      title={t.myPosts}
      query={query}
      isEmpty={(data) => data.length === 0}
      action={
        query.data && query.data.length > 0 ? (
          <Link href="/me/opportunities" className={linkButtonClass}>
            {t.managePosts}
          </Link>
        ) : undefined
      }
      empty={
        <div className="flex flex-col items-start gap-3">
          <p>{t.postsEmpty}</p>
          <Link href="/opportunities/new" className={linkButtonClass}>
            {t.newPost}
          </Link>
        </div>
      }
    >
      {(posts) => (
        <ul className="flex flex-col divide-y divide-line-subtle">
          {posts.map((post) => (
            <li key={post.id} className="py-[var(--space-3)]">
              <div className="flex flex-wrap items-center gap-2">
                <p dir="auto" className="min-w-0 truncate font-semibold text-ink-primary">
                  {post.title}
                </p>
                <Badge variant={POST_BADGE[post.status]}>{t.postStatus[post.status]}</Badge>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                {locale === 'ar' ? post.label.nameAr : post.label.nameFr} ·{' '}
                {new Date(post.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR')}
              </p>
              {(post.status === 'refused' || post.status === 'removed') && (
                <ReviewComment comment={post.reviewComment} />
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
