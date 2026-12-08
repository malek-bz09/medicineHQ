'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { courseStatusSchema, type AdminCourseList, type CourseStatus } from '@mhq/contracts';
import { Badge, Card, Select } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { queryKeys } from '@/lib/query-keys';
import { apiRequest } from '@/services/apiClient';
import { formatAdminDate } from './adminAccountStrings';
import {
  AdminPager,
  COURSE_STATUS_LABELS,
  courseStatusVariant,
  PAGE_SIZE,
  QueueError,
  QueueLoading,
  type AdminLocale,
} from './adminReviewShared';

const STRINGS = {
  fr: {
    title: 'Cours',
    subtitle: 'Les plus anciens d’abord. Ouvrez un cours pour le lire en entier et décider.',
    status: 'Statut',
    total: 'cours',
    lessons: 'leçons',
    submittedAt: 'Soumis le',
    updatedAt: 'Modifié le',
    imported: 'Import YouTube',
    paid: 'Payant',
    open: 'Ouvrir',
    loadError: 'Impossible de charger les cours.',
    empty: 'Aucun cours pour ce statut.',
  },
  ar: {
    title: 'الدورات',
    subtitle: 'الأقدم أولاً. افتح دورة لقراءتها كاملة واتخاذ القرار.',
    status: 'الحالة',
    total: 'دورة',
    lessons: 'دروس',
    submittedAt: 'أُرسلت في',
    updatedAt: 'عُدّلت في',
    imported: 'استيراد YouTube',
    paid: 'مدفوعة',
    open: 'فتح',
    loadError: 'تعذّر تحميل الدورات.',
    empty: 'لا توجد دورات بهذه الحالة.',
  },
} as const satisfies Record<AdminLocale, Record<string, string>>;

/** /admin/courses: GET /admin/courses (review_courses), one status at a time, oldest first. */
export function AdminCourseQueue({ locale }: { locale: AdminLocale }) {
  const t = STRINGS[locale];
  const statusLabels = COURSE_STATUS_LABELS[locale];
  const [status, setStatus] = useState<CourseStatus>('pending_review');
  const [page, setPage] = useState(1);

  const filters = { status, page, pageSize: PAGE_SIZE };
  const query = useQuery({
    queryKey: queryKeys.admin.courses(filters),
    queryFn: () => {
      const params = new URLSearchParams({
        status,
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      return apiRequest<AdminCourseList>(`/admin/courses?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });
  const data = query.data;

  return (
    <Card variant="default" padding="none" className="overflow-hidden min-w-0">
      <div className="border-b border-line-subtle px-4 sm:px-5 py-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink-primary truncate">{t.title}</h2>
          <p className="text-xs text-ink-muted">
            {t.subtitle}
            {data ? ` · ${data.total} ${t.total}` : ''}
          </p>
        </div>
        <div className="w-full sm:w-56">
          <Select
            label={t.status}
            value={status}
            onChange={(event) => {
              setStatus(courseStatusSchema.parse(event.target.value));
              setPage(1);
            }}
            options={courseStatusSchema.options.map((value) => ({
              value,
              label: statusLabels[value],
            }))}
          />
        </div>
      </div>

      {query.isLoading ? (
        <QueueLoading locale={locale} />
      ) : query.isError ? (
        <div className="p-4 sm:p-5">
          <QueueError
            locale={locale}
            title={t.loadError}
            error={query.error}
            onRetry={() => void query.refetch()}
          />
        </div>
      ) : !data || data.items.length === 0 ? (
        <p className="px-4 sm:px-5 py-10 text-center text-sm text-ink-muted">{t.empty}</p>
      ) : (
        <ul className="divide-y divide-line-subtle">
          {data.items.map((course) => (
            <li key={course.id}>
              <Link
                to={`/admin/courses/${course.id}`}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-5 py-3.5 hover:bg-surface-secondary/45 origami-transition"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink-primary break-words">{course.title}</p>
                  <p className="text-xs text-ink-secondary truncate">
                    {course.author.name}
                    <span className="ms-1 text-ink-muted" dir="ltr">
                      · {course.author.email}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
                  {course.source === 'youtube_playlist' && (
                    <Badge variant="info">{t.imported}</Badge>
                  )}
                  {course.priceDzd > 0 && <Badge variant="deep">{t.paid}</Badge>}
                  <span className="text-xs text-ink-muted tabular-nums">
                    {course.lessonCount} {t.lessons}
                  </span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {course.submittedAt
                      ? `${t.submittedAt} ${formatAdminDate(course.submittedAt, locale)}`
                      : `${t.updatedAt} ${formatAdminDate(course.updatedAt, locale)}`}
                  </span>
                  <Badge variant={courseStatusVariant(course.status)}>
                    {statusLabels[course.status]}
                  </Badge>
                  <span className="text-sm font-semibold text-brand-azure">{t.open}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data && (
        <AdminPager
          locale={locale}
          page={page}
          total={data.total}
          pageSize={data.pageSize}
          busy={query.isFetching}
          onPage={setPage}
        />
      )}
    </Card>
  );
}
