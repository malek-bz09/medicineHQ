'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PencilSimpleIcon, PlusIcon, ProhibitIcon } from '@phosphor-icons/react';
import {
  createAdminSchema,
  permissionSchema,
  type AccountStatus,
  type AdminMember,
  type AdminMemberList,
  type CreateAdminBody,
  type Permission,
} from '@mhq/contracts';
import { Alert, Badge, Button, Card, Checkbox, Input } from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import { queryKeys } from '@/lib/query-keys';
import { apiRequest } from '@/services/apiClient';
import { formatAdminDate } from './adminAccountStrings';
import { errorStatus, QueueError, QueueLoading, type AdminLocale } from './adminReviewShared';

const STRINGS = {
  fr: {
    title: 'Administrateurs',
    subtitle:
      'Chaque administrateur ne voit que les files de ses permissions. Les changements s’appliquent à sa prochaine requête.',
    newAdmin: 'Nouvel administrateur',
    loadError: 'Impossible de charger l’équipe.',
    empty: 'Aucun administrateur pour l’instant.',
    noPermission: 'Aucune permission',
    createdAt: 'Créé le',
    editPermissions: 'Permissions',
    deactivate: 'Désactiver',
    cancel: 'Annuler',
    save: 'Enregistrer',
    create: 'Créer et envoyer l’invitation',
    createTitle: 'Nouvel administrateur',
    createText:
      'Un e-mail d’invitation est envoyé avec un lien pour choisir le mot de passe.',
    name: 'Nom complet',
    email: 'E-mail',
    permissions: 'Permissions',
    nameRequired: 'Saisissez un nom.',
    emailInvalid: 'Saisissez une adresse e-mail valide.',
    emailTaken: 'Cette adresse e-mail est déjà utilisée par un compte.',
    created: 'Administrateur créé, invitation envoyée.',
    editTitle: 'Modifier les permissions',
    saved: 'Permissions enregistrées.',
    deactivateTitle: 'Désactiver cet administrateur ?',
    deactivateText:
      'Il est déconnecté immédiatement et ne peut plus se connecter. Cette action ne peut pas être annulée depuis cet écran.',
    deactivated: 'Administrateur désactivé.',
    notActive: 'Cet administrateur est déjà désactivé.',
    notFound: 'Cet administrateur n’existe plus.',
    actionError: 'L’action a échoué.',
  },
  ar: {
    title: 'المشرفون',
    subtitle: 'لا يرى كل مشرف إلا قوائم صلاحياته. تُطبَّق التغييرات عند طلبه التالي.',
    newAdmin: 'مشرف جديد',
    loadError: 'تعذّر تحميل الفريق.',
    empty: 'لا يوجد أي مشرف حالياً.',
    noPermission: 'بلا صلاحيات',
    createdAt: 'أُنشئ في',
    editPermissions: 'الصلاحيات',
    deactivate: 'تعطيل',
    cancel: 'إلغاء',
    save: 'حفظ',
    create: 'إنشاء وإرسال الدعوة',
    createTitle: 'مشرف جديد',
    createText: 'تُرسل رسالة دعوة برابط لاختيار كلمة المرور.',
    name: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    permissions: 'الصلاحيات',
    nameRequired: 'أدخل الاسم.',
    emailInvalid: 'أدخل بريداً إلكترونياً صالحاً.',
    emailTaken: 'هذا البريد الإلكتروني مستخدم من قبل حساب آخر.',
    created: 'تم إنشاء المشرف وإرسال الدعوة.',
    editTitle: 'تعديل الصلاحيات',
    saved: 'تم حفظ الصلاحيات.',
    deactivateTitle: 'تعطيل هذا المشرف؟',
    deactivateText: 'يُسجَّل خروجه فوراً ولا يمكنه الدخول مجدداً. لا يمكن التراجع عن ذلك من هذه الشاشة.',
    deactivated: 'تم تعطيل المشرف.',
    notActive: 'هذا المشرف معطّل مسبقاً.',
    notFound: 'هذا المشرف لم يعد موجوداً.',
    actionError: 'فشل الإجراء.',
  },
} as const satisfies Record<AdminLocale, Record<string, string>>;

type Strings = (typeof STRINGS)[AdminLocale];

/** The three admin permissions (spec §4). */
const PERMISSION_LABELS: Record<AdminLocale, Record<Permission, string>> = {
  fr: {
    review_accounts: 'Revue des comptes',
    review_courses: 'Revue des cours et QCM',
    review_opportunities: 'Revue des opportunités',
  },
  ar: {
    review_accounts: 'مراجعة الحسابات',
    review_courses: 'مراجعة الدورات والأسئلة',
    review_opportunities: 'مراجعة الفرص',
  },
};

const STATUS_LABELS: Record<AdminLocale, Partial<Record<AccountStatus, string>>> = {
  fr: { validated: 'Actif', suspended: 'Désactivé' },
  ar: { validated: 'نشط', suspended: 'معطّل' },
};

function actionErrorMessage(error: Error, t: Strings): string {
  switch (errorStatus(error)) {
    case 404:
      return t.notFound;
    default:
      return error.message || t.actionError;
  }
}

function PermissionCheckboxes({
  locale,
  value,
  onChange,
  disabled,
}: {
  locale: AdminLocale;
  value: Permission[];
  onChange: (next: Permission[]) => void;
  disabled: boolean;
}) {
  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="mb-1 text-sm font-medium text-ink-primary">
        {STRINGS[locale].permissions}
      </legend>
      {permissionSchema.options.map((permission) => (
        <Checkbox
          key={permission}
          label={PERMISSION_LABELS[locale][permission]}
          checked={value.includes(permission)}
          onChange={(event) =>
            onChange(
              event.target.checked
                ? permissionSchema.options.filter((p) => p === permission || value.includes(p))
                : value.filter((p) => p !== permission),
            )
          }
        />
      ))}
    </fieldset>
  );
}

function CreateAdminDialog({
  locale,
  open,
  onClose,
  onCreated,
}: {
  locale: AdminLocale;
  open: boolean;
  onClose: () => void;
  onCreated: (admin: AdminMember) => void;
}) {
  const t = STRINGS[locale];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  const create = useMutation({
    mutationFn: (body: CreateAdminBody) =>
      apiRequest<AdminMember>('/super/admins', { method: 'POST', body }),
    onSuccess: onCreated,
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (create.isPending) return;
    const parsed = createAdminSchema.safeParse({ name, email, permissions });
    if (!parsed.success) {
      const failed = new Set(parsed.error.issues.map((issue) => issue.path[0]));
      setErrors({
        name: failed.has('name') ? t.nameRequired : undefined,
        email: failed.has('email') ? t.emailInvalid : undefined,
      });
      return;
    }
    setErrors({});
    create.mutate(parsed.data);
  };

  const submitError = create.isError
    ? errorStatus(create.error) === 409
      ? t.emailTaken
      : create.error.message || t.actionError
    : null;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !create.isPending && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t.createTitle}</DialogTitle>
          <DialogDescription>{t.createText}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Input
            label={t.name}
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
            maxLength={100}
            autoComplete="off"
            required
            disabled={create.isPending}
          />
          <Input
            label={t.email}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
            dir="ltr"
            autoComplete="off"
            required
            disabled={create.isPending}
          />
          <PermissionCheckboxes
            locale={locale}
            value={permissions}
            onChange={setPermissions}
            disabled={create.isPending}
          />
          {submitError && <Alert variant="danger">{submitError}</Alert>}
          <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
            <Button type="button" variant="outline" onClick={onClose} disabled={create.isPending}>
              {t.cancel}
            </Button>
            <Button type="submit" isLoading={create.isPending}>
              {t.create}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditPermissionsDialog({
  locale,
  admin,
  onClose,
  onSaved,
}: {
  locale: AdminLocale;
  admin: AdminMember;
  onClose: () => void;
  onSaved: (admin: AdminMember) => void;
}) {
  const t = STRINGS[locale];
  const [permissions, setPermissions] = useState<Permission[]>(admin.permissions);

  const save = useMutation({
    mutationFn: (next: Permission[]) =>
      apiRequest<AdminMember>(`/super/admins/${encodeURIComponent(admin.id)}/permissions`, {
        method: 'PUT',
        body: { permissions: next },
      }),
    onSuccess: onSaved,
  });

  return (
    <Dialog open onOpenChange={(next) => !next && !save.isPending && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t.editTitle}</DialogTitle>
          <DialogDescription>{admin.name}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!save.isPending) save.mutate(permissions);
          }}
          className="flex flex-col gap-4"
        >
          <PermissionCheckboxes
            locale={locale}
            value={permissions}
            onChange={setPermissions}
            disabled={save.isPending}
          />
          {save.isError && <Alert variant="danger">{actionErrorMessage(save.error, t)}</Alert>}
          <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
            <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>
              {t.cancel}
            </Button>
            <Button type="submit" isLoading={save.isPending}>
              {t.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeactivateDialog({
  locale,
  admin,
  onClose,
  onDone,
}: {
  locale: AdminLocale;
  admin: AdminMember;
  onClose: () => void;
  onDone: (admin: AdminMember | null, message: string) => void;
}) {
  const t = STRINGS[locale];
  const deactivate = useMutation({
    mutationFn: () =>
      apiRequest<AdminMember>(`/super/admins/${encodeURIComponent(admin.id)}/deactivate`, {
        method: 'POST',
      }),
    onSuccess: (updated) => onDone(updated, t.deactivated),
    onError: (error) => {
      // 409: someone already deactivated it; close and let the list refresh.
      if (errorStatus(error) === 409) onDone(null, t.notActive);
    },
  });

  return (
    <Dialog open onOpenChange={(next) => !next && !deactivate.isPending && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t.deactivateTitle}</DialogTitle>
          <DialogDescription>{t.deactivateText}</DialogDescription>
        </DialogHeader>
        <p className="text-sm font-semibold text-ink-primary break-words">
          {admin.name}
          <span className="block text-xs font-normal text-ink-muted break-all" dir="ltr">
            {admin.email}
          </span>
        </p>
        {deactivate.isError && errorStatus(deactivate.error) !== 409 && (
          <Alert variant="danger">{actionErrorMessage(deactivate.error, t)}</Alert>
        )}
        <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
          <Button variant="outline" onClick={onClose} disabled={deactivate.isPending}>
            {t.cancel}
          </Button>
          <Button
            variant="danger"
            isLoading={deactivate.isPending}
            onClick={() => deactivate.mutate()}
          >
            {t.deactivate}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** /admin/team: GET/POST /super/admins, permission edits and deactivation (super admin only). */
export function AdminTeam({ locale }: { locale: AdminLocale }) {
  const t = STRINGS[locale];
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminMember | null>(null);
  const [deactivating, setDeactivating] = useState<AdminMember | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'warning'; text: string } | null>(
    null,
  );

  const adminsQuery = useQuery({
    queryKey: queryKeys.admin.admins,
    queryFn: () => apiRequest<AdminMemberList>('/super/admins'),
  });

  /** Puts the updated admin in the cached list (newest first), then refetches to be sure. */
  const applyUpdate = async (admin: AdminMember | null, message: string, success: boolean) => {
    if (admin) {
      queryClient.setQueryData<AdminMemberList>(queryKeys.admin.admins, (current) => {
        if (!current) return [admin];
        return current.some((item) => item.id === admin.id)
          ? current.map((item) => (item.id === admin.id ? admin : item))
          : [admin, ...current];
      });
    }
    setFeedback({ kind: success ? 'success' : 'warning', text: message });
    await queryClient.invalidateQueries({ queryKey: queryKeys.admin.admins });
  };

  const admins = adminsQuery.data;

  return (
    <div className="flex flex-col gap-[var(--space-4)] min-w-0">
      {feedback && (
        <Alert variant={feedback.kind} role="status">
          {feedback.text}
        </Alert>
      )}

      <Card variant="default" padding="none" className="overflow-hidden min-w-0">
        <div className="border-b border-line-subtle px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-ink-primary">{t.title}</h2>
            <p className="text-xs text-ink-muted">{t.subtitle}</p>
          </div>
          <Button
            size="sm"
            leftIcon={<PlusIcon className="h-4 w-4" weight="bold" />}
            onClick={() => {
              setFeedback(null);
              setCreating(true);
            }}
          >
            {t.newAdmin}
          </Button>
        </div>

        {adminsQuery.isLoading ? (
          <QueueLoading locale={locale} />
        ) : adminsQuery.isError ? (
          <div className="p-4 sm:p-5">
            <QueueError
              locale={locale}
              title={t.loadError}
              error={adminsQuery.error}
              onRetry={() => void adminsQuery.refetch()}
            />
          </div>
        ) : !admins || admins.length === 0 ? (
          <p className="px-4 sm:px-5 py-10 text-center text-sm text-ink-muted">{t.empty}</p>
        ) : (
          <ul className="divide-y divide-line-subtle">
            {admins.map((admin) => {
              const active = admin.status === 'validated';
              return (
                <li key={admin.id} className="px-4 sm:px-5 py-4 flex flex-col gap-3 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-bold text-ink-primary">
                        <span className="break-words">{admin.name}</span>
                        <Badge variant={active ? 'success' : 'danger'}>
                          {STATUS_LABELS[locale][admin.status] ?? admin.status}
                        </Badge>
                      </p>
                      <p className="text-sm text-brand-azure break-all" dir="ltr">
                        {admin.email}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {t.createdAt} {formatAdminDate(admin.createdAt, locale)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<PencilSimpleIcon className="h-4 w-4" />}
                        onClick={() => {
                          setFeedback(null);
                          setEditing(admin);
                        }}
                      >
                        {t.editPermissions}
                      </Button>
                      {active && (
                        <Button
                          size="sm"
                          variant="danger"
                          leftIcon={<ProhibitIcon className="h-4 w-4" />}
                          onClick={() => {
                            setFeedback(null);
                            setDeactivating(admin);
                          }}
                        >
                          {t.deactivate}
                        </Button>
                      )}
                    </div>
                  </div>
                  <ul className="flex flex-wrap gap-2" aria-label={t.permissions}>
                    {admin.permissions.length === 0 ? (
                      <li>
                        <Badge variant="neutral">{t.noPermission}</Badge>
                      </li>
                    ) : (
                      admin.permissions.map((permission) => (
                        <li key={permission}>
                          <Badge variant="info">{PERMISSION_LABELS[locale][permission]}</Badge>
                        </li>
                      ))
                    )}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {creating && (
        <CreateAdminDialog
          locale={locale}
          open={creating}
          onClose={() => setCreating(false)}
          onCreated={(admin) => {
            setCreating(false);
            void applyUpdate(admin, t.created, true);
          }}
        />
      )}
      {editing && (
        <EditPermissionsDialog
          key={editing.id}
          locale={locale}
          admin={editing}
          onClose={() => setEditing(null)}
          onSaved={(admin) => {
            setEditing(null);
            void applyUpdate(admin, t.saved, true);
          }}
        />
      )}
      {deactivating && (
        <DeactivateDialog
          key={deactivating.id}
          locale={locale}
          admin={deactivating}
          onClose={() => setDeactivating(null)}
          onDone={(admin, message) => {
            setDeactivating(null);
            void applyUpdate(admin, message, admin !== null);
          }}
        />
      )}
    </div>
  );
}
