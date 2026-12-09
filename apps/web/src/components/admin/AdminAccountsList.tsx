'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowsClockwiseIcon, CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import type { AccountStatus, AdminAccountList, SignUpRole } from '@mhq/contracts';
import { Alert, Badge, Button, Card, Select } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import {
  ACCOUNT_ROLE_LABELS,
  ACCOUNT_STATUS_LABELS,
  ADMIN_ACCOUNT_STRINGS,
  accountStatusVariant,
  formatAdminDate,
} from './adminAccountStrings';

const PAGE_SIZE = 20;
const STATUSES: AccountStatus[] = ['pending', 'validated', 'refused', 'suspended', 'incomplete'];

type RoleFilter = SignUpRole | 'all';
const ROLES: RoleFilter[] = ['all', 'student', 'teacher'];

export interface AdminAccountsListProps {
  /** Initial role filter: the nav section the list was opened from. */
  role: SignUpRole;
  locale: 'fr' | 'ar';
}

/**
 * Account queue (GET /admin/accounts): role and status filters, oldest first
 * (the API sorts pending accounts by submission), each row opening /admin/accounts/<id>.
 */
export function AdminAccountsList({ role: initialRole, locale }: AdminAccountsListProps) {
  const t = ADMIN_ACCOUNT_STRINGS[locale];
  const statusLabels = ACCOUNT_STATUS_LABELS[locale];
  const [role, setRole] = useState<RoleFilter>(initialRole);
  const [status, setStatus] = useState<AccountStatus>('pending');
  const [page, setPage] = useState(1);

  const filters = { role, status, page, pageSize: PAGE_SIZE };
  const query = useQuery({
    queryKey: queryKeys.admin.accounts(filters),
    queryFn: () => {
      const params = new URLSearchParams({
        status,
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (role !== 'all') params.set('role', role);
      return api<AdminAccountList>(`/admin/accounts?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <Card variant="default" padding="none" className="overflow-hidden min-w-0">
      <div className="border-b border-line-subtle px-4 sm:px-5 py-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-ink-primary truncate">{t.listTitle}</h2>
          <p className="text-xs text-ink-muted">
            {role === 'all'
              ? t.listSubtitleAll
              : role === 'teacher'
                ? t.listSubtitleTeacher
                : t.listSubtitleStudent}
            {data ? ` · ${data.total} ${t.total}` : ''}
          </p>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:w-auto sm:grid-cols-2">
          <Select
            label={t.role}
            value={role}
            onChange={(event) => {
              setRole(event.target.value as RoleFilter);
              setPage(1);
            }}
            options={ROLES.map((value) => ({
              value,
              label: value === 'all' ? t.allRoles : ACCOUNT_ROLE_LABELS[locale][value],
            }))}
          />
          <Select
            label={t.status}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as AccountStatus);
              setPage(1);
            }}
            options={STATUSES.map((value) => ({ value, label: statusLabels[value] }))}
          />
        </div>
      </div>

      {query.isLoading ? (
        <div className="flex flex-col gap-2 p-4 sm:p-5" aria-busy="true">
          <span className="sr-only">{t.loading}</span>
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-12 rounded-[var(--radius-md)] bg-surface-secondary animate-pulse"
            />
          ))}
        </div>
      ) : query.isError ? (
        <div className="p-4 sm:p-5">
          <Alert
            variant="danger"
            title={t.loadError}
            action={
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowsClockwiseIcon className="h-4 w-4" />}
                onClick={() => void query.refetch()}
              >
                {t.retry}
              </Button>
            }
          >
            {query.error.message}
          </Alert>
        </div>
      ) : !data || data.items.length === 0 ? (
        <p className="px-4 sm:px-5 py-10 text-center text-sm text-ink-muted">
          {status === 'pending' ? t.emptyPending : t.empty}
        </p>
      ) : (
        <ul className="divide-y divide-line-subtle">
          {data.items.map((account) => (
            <li key={account.id}>
              <Link
                to={`/admin/accounts/${account.id}`}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-5 py-3.5 hover:bg-surface-secondary/45 origami-transition"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink-primary truncate">{account.name}</p>
                  <p className="text-xs text-brand-azure truncate" dir="ltr">
                    {account.email}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-ink-muted tabular-nums">
                    {account.submittedAt
                      ? `${t.submittedAt} ${formatAdminDate(account.submittedAt, locale)}`
                      : `${t.createdAt} ${formatAdminDate(account.createdAt, locale)}`}
                  </span>
                  {role === 'all' && (
                    <Badge variant="neutral">{ACCOUNT_ROLE_LABELS[locale][account.role]}</Badge>
                  )}
                  <Badge variant={accountStatusVariant(account.status)}>
                    {statusLabels[account.status]}
                  </Badge>
                  <span className="text-sm font-semibold text-brand-azure">{t.open}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data && data.total > data.pageSize && (
        <div className="flex items-center justify-between gap-3 border-t border-line-subtle px-4 sm:px-5 py-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || query.isFetching}
            leftIcon={<CaretLeftIcon className="h-4 w-4 rtl:rotate-180" />}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            {t.previous}
          </Button>
          <span className="text-xs text-ink-muted tabular-nums">
            {t.page} {page} {t.of} {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pageCount || query.isFetching}
            rightIcon={<CaretRightIcon className="h-4 w-4 rtl:rotate-180" />}
            onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
          >
            {t.next}
          </Button>
        </div>
      )}
    </Card>
  );
}
