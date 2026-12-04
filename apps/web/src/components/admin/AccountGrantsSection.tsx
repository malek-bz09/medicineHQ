'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowsClockwiseIcon,
  CurrencyCircleDollarIcon,
  MagnifyingGlassIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import type {
  CourseAccessGrant,
  CourseAccessGrantList,
  CourseCard,
  CourseList,
  CreateCourseAccessGrantBody,
} from '@mhq/contracts';
import { Alert, Badge, Button, Card, Input, Select } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import { Link } from '@/i18n/navigation';
import { api, ApiClientError } from '@/lib/api';
import { formatCoursePriceBadge } from '@/lib/api/courseMappers';
import { queryKeys } from '@/lib/query-keys';
import { ADMIN_ACCOUNT_STRINGS, type AdminAccountStrings, formatAdminDate } from './adminAccountStrings';

const COURSE_PAGE_SIZE = 100;

function grantsKey(accountId: string) {
  return ['admin', 'accounts', accountId, 'grants'] as const;
}

/** Every published paid course (GET /courses?paid=true, all pages). */
async function fetchPaidCourses(): Promise<CourseCard[]> {
  const items: CourseCard[] = [];
  for (let page = 1; ; page += 1) {
    const params = new URLSearchParams({
      paid: 'true',
      page: String(page),
      pageSize: String(COURSE_PAGE_SIZE),
    });
    const response = await api<CourseList>(`/courses?${params.toString()}`);
    items.push(...response.items);
    if (response.items.length === 0 || items.length >= response.total) break;
  }
  return items.filter((course) => course.priceDzd > 0);
}

function errorMessage(error: unknown, t: AdminAccountStrings): string {
  if (error instanceof ApiClientError) {
    if (error.code === 'INVALID_STATE' || error.code === 'VALIDATION') return t.errorInvalidState;
    if (error.code === 'NOT_FOUND') return t.errorNotFound;
    if (error.code === 'FORBIDDEN' || error.code === 'MISSING_PERMISSION') return t.errorForbidden;
  }
  return t.errorGeneric;
}

export interface AccountGrantsSectionProps {
  accountId: string;
  locale: 'fr' | 'ar';
}

/** "Cours payants": list, add and revoke paid course grants of one account (spec §7, D-27, D-33). */
export function AccountGrantsSection({ accountId, locale }: AccountGrantsSectionProps) {
  const t = ADMIN_ACCOUNT_STRINGS[locale];
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [courseId, setCourseId] = useState('');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'danger'; text: string } | null>(
    null,
  );
  const [revokeTarget, setRevokeTarget] = useState<CourseAccessGrant | null>(null);

  const grantsQuery = useQuery({
    queryKey: grantsKey(accountId),
    queryFn: () =>
      api<CourseAccessGrantList>(`/admin/accounts/${encodeURIComponent(accountId)}/grants`),
  });
  const coursesQuery = useQuery({
    queryKey: queryKeys.courses({ paid: true, all: true }),
    queryFn: fetchPaidCourses,
    staleTime: 60_000,
  });

  const grantedIds = useMemo(
    () => new Set((grantsQuery.data ?? []).map((grant) => grant.course.id)),
    [grantsQuery.data],
  );
  const availableCourses = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    return (coursesQuery.data ?? []).filter(
      (course) =>
        !grantedIds.has(course.id) &&
        (!needle ||
          `${course.title} ${course.author.name} ${course.field.nameFr} ${course.field.nameAr}`
            .toLocaleLowerCase()
            .includes(needle)),
    );
  }, [coursesQuery.data, grantedIds, search]);
  const selectedCourseId = availableCourses.some((course) => course.id === courseId)
    ? courseId
    : '';

  const grantMutation = useMutation({
    mutationFn: (body: CreateCourseAccessGrantBody) =>
      api<CourseAccessGrant>(`/admin/accounts/${encodeURIComponent(accountId)}/grants`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    onSuccess: async (grant) => {
      const already = grantedIds.has(grant.course.id);
      setFeedback({ kind: 'success', text: already ? t.alreadyGranted : t.granted });
      setCourseId('');
      setNote('');
      setSearch('');
      await queryClient.invalidateQueries({ queryKey: grantsKey(accountId) });
    },
    onError: (error) => setFeedback({ kind: 'danger', text: errorMessage(error, t) }),
  });

  const revokeMutation = useMutation({
    mutationFn: (grantCourseId: string) =>
      api<void>(
        `/admin/accounts/${encodeURIComponent(accountId)}/grants/${encodeURIComponent(grantCourseId)}`,
        { method: 'DELETE' },
      ),
    onSuccess: async (_data, grantCourseId) => {
      queryClient.setQueryData<CourseAccessGrantList>(grantsKey(accountId), (current) =>
        current?.filter((grant) => grant.course.id !== grantCourseId),
      );
      setFeedback({ kind: 'success', text: t.revoked });
      await queryClient.invalidateQueries({ queryKey: grantsKey(accountId) });
    },
    onError: (error) => setFeedback({ kind: 'danger', text: errorMessage(error, t) }),
  });

  const submitGrant = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedCourseId) return;
    setFeedback(null);
    const trimmedNote = note.trim();
    grantMutation.mutate({
      courseId: selectedCourseId,
      ...(trimmedNote ? { note: trimmedNote } : {}),
    });
  };

  return (
    <Card variant="default" padding="none" className="overflow-hidden min-w-0">
      <div className="border-b border-line-subtle px-4 sm:px-5 py-4 flex items-start gap-3">
        <CurrencyCircleDollarIcon className="h-6 w-6 text-brand-azure shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink-primary">{t.grantsTitle}</h2>
          <p className="text-xs text-ink-muted">{t.grantsSubtitle}</p>
        </div>
        {grantsQuery.data && (
          <Badge variant="info" className="ms-auto">
            {grantsQuery.data.length}
          </Badge>
        )}
      </div>

      <div className="flex flex-col gap-4 px-4 sm:px-5 py-4">
        {feedback && <Alert variant={feedback.kind}>{feedback.text}</Alert>}

        {grantsQuery.isLoading ? (
          <div className="flex flex-col gap-2" aria-busy="true">
            <span className="sr-only">{t.loading}</span>
            {[0, 1].map((index) => (
              <div key={index} className="h-14 rounded-[var(--radius-md)] bg-surface-secondary animate-pulse" />
            ))}
          </div>
        ) : grantsQuery.isError ? (
          <Alert
            variant="danger"
            title={t.grantsError}
            action={
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                onClick={() => void grantsQuery.refetch()}
              >
                {t.retry}
              </Button>
            }
          >
            {errorMessage(grantsQuery.error, t)}
          </Alert>
        ) : !grantsQuery.data || grantsQuery.data.length === 0 ? (
          <p className="rounded-[var(--radius-md)] border border-dashed border-line-default px-4 py-6 text-center text-sm text-ink-muted">
            {t.grantsEmpty}
          </p>
        ) : (
          <ul className="divide-y divide-line-subtle rounded-[var(--radius-md)] border border-line-subtle">
            {grantsQuery.data.map((grant) => (
              <li
                key={grant.course.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 sm:px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/courses/${grant.course.slug}`}
                    className="font-semibold text-ink-primary hover:text-brand-azure break-words"
                  >
                    {grant.course.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {t.grantedBy} {grant.grantedBy?.name ?? t.deletedAdmin} {t.grantedOn}{' '}
                    {formatAdminDate(grant.createdAt, locale)}
                  </p>
                  {grant.note && (
                    <p className="mt-0.5 text-xs text-ink-secondary break-words">
                      {[t.note, grant.note].join(" : ")}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="info" className="tabular-nums">
                    {formatCoursePriceBadge(grant.course.priceDzd, locale)}
                  </Badge>
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<TrashIcon className="h-4 w-4" />}
                    isLoading={
                      revokeMutation.isPending && revokeMutation.variables === grant.course.id
                    }
                    onClick={() => setRevokeTarget(grant)}
                  >
                    {t.revoke}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={submitGrant}
          className="flex flex-col gap-3 rounded-[var(--radius-md)] bg-surface-secondary/60 p-3 sm:p-4"
        >
          <h3 className="text-sm font-bold text-ink-primary">{t.addGrant}</h3>
          {coursesQuery.isError ? (
            <Alert
              variant="danger"
              title={t.coursesError}
              action={
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                  onClick={() => void coursesQuery.refetch()}
                >
                  {t.retry}
                </Button>
              }
            >
              {errorMessage(coursesQuery.error, t)}
            </Alert>
          ) : (
            <>
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t.searchCourse}
                aria-label={t.searchCourse}
                leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
                disabled={coursesQuery.isLoading}
              />
              <Select
                label={t.selectCourse}
                value={selectedCourseId}
                onChange={(event) => setCourseId(event.target.value)}
                placeholder={coursesQuery.isLoading ? t.loading : t.selectPlaceholder}
                disabled={coursesQuery.isLoading || availableCourses.length === 0}
                options={availableCourses.map((course) => ({
                  value: course.id,
                  label: `${course.title} — ${formatCoursePriceBadge(course.priceDzd, locale)}`,
                }))}
              />
              {!coursesQuery.isLoading && availableCourses.length === 0 && (
                <p className="text-xs text-ink-muted">{t.noPaidCourses}</p>
              )}
              <Input
                label={t.note}
                value={note}
                maxLength={500}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t.notePlaceholder}
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={!selectedCourseId}
                  isLoading={grantMutation.isPending}
                >
                  {t.grant}
                </Button>
              </div>
            </>
          )}
        </form>
      </div>

      <Dialog open={Boolean(revokeTarget)} onOpenChange={(open) => !open && setRevokeTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t.revokeTitle}</DialogTitle>
            <DialogDescription>
              {revokeTarget ? `${revokeTarget.course.title}. ` : ''}
              {t.revokeText}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
            <Button variant="outline" onClick={() => setRevokeTarget(null)}>
              {t.cancel}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (revokeTarget) {
                  setFeedback(null);
                  revokeMutation.mutate(revokeTarget.course.id);
                }
                setRevokeTarget(null);
              }}
            >
              {t.confirm}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
