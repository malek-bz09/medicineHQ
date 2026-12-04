'use client';

import { useLocale } from 'next-intl';
import React, { useMemo, useState } from 'react';
import {
  ArrowSquareOutIcon,
  BroadcastIcon,
  CalendarBlankIcon,
  ClockIcon,
  PencilSimpleIcon,
  PlayIcon,
  PlusIcon,
  TrashIcon,
  UsersIcon,
} from '@phosphor-icons/react';
import {
  Alert,
  Badge,
  Button,
  Card,
  FilterBar,
  FilterTabButton,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import {
  createLiveSession,
  deleteLiveSession,
  updateLiveSession,
  updateLiveSessionStatus,
  type LiveSession,
  type LiveSessionStatus,
  type TeacherIdentity,
} from '@/lib/api';
import {
  ACADEMIC_LEVELS_STUDENT,
  MEDICAL_SPECIALTIES,
} from '@/services/mocks/mockData';

const STRINGS = {
  fr: {
    scheduleLive: 'Planifier un Live',
    noSession: 'Aucune session live',
    noSessionHint: 'Planifiez un atelier clinique ou un webinaire interactif avec vos étudiants.',
    scheduleSession: 'Planifier une session',
    minutes: 'min',
    registered: 'inscrits',
    videoLink: 'Lien visio',
    startLive: 'Démarrer le live',
    finish: 'Terminer',
    edit: 'Modifier',
    cancel: 'Annuler',
    formHint: 'Définissez la date, le créneau horaire, la capacité d’accueil et le lien de visioconférence.',
  },
  ar: {
    scheduleLive: 'برمجة جلسة مباشرة',
    noSession: 'لا توجد جلسة مباشرة',
    noSessionHint: 'برمج ورشة سريرية أو ندوة تفاعلية عبر الإنترنت مع طلابك.',
    scheduleSession: 'برمجة جلسة',
    minutes: 'د',
    registered: 'مسجّلين',
    videoLink: 'رابط الفيديو',
    startLive: 'بدء البث المباشر',
    finish: 'إنهاء',
    edit: 'تعديل',
    cancel: 'إلغاء',
    formHint: 'حدّد التاريخ والفترة الزمنية وطاقة الاستيعاب ورابط مؤتمر الفيديو.',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

export interface CreatorLiveSessionsSectionProps {
  sessions: LiveSession[];
  teacher: TeacherIdentity;
  onSessionsChange: (sessions: LiveSession[]) => void;
}

const STATUS_LABEL: Record<LiveSessionStatus, string> = {
  scheduled: 'Planifié',
  live: 'En direct',
  completed: 'Terminé',
  cancelled: 'Annulé',
};

const STATUS_BADGE: Record<LiveSessionStatus, 'info' | 'success' | 'neutral' | 'danger'> = {
  scheduled: 'info',
  live: 'success',
  completed: 'neutral',
  cancelled: 'danger',
};

export const CreatorLiveSessionsSection: React.FC<CreatorLiveSessionsSectionProps> = ({
  sessions,
  teacher,
  onSessionsChange,
}) => {
  const ui = useUi();
  const [statusFilter, setStatusFilter] = useState<'all' | LiveSessionStatus>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<LiveSession | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState(teacher.specialty || 'Cardiologie');
  const [academicYear, setAcademicYear] = useState('DFASM2 (5e année)');
  const [scheduledDate, setScheduledDate] = useState('2026-12-03');
  const [scheduledTime, setScheduledTime] = useState('18:30');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [maxParticipants, setMaxParticipants] = useState('80');
  const [meetingUrl, setMeetingUrl] = useState('https://visio.medhq.edu/salle/live-session');
  const [description, setDescription] = useState('');

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return sessions;
    return sessions.filter((s) => s.status === statusFilter);
  }, [sessions, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSpecialty(teacher.specialty || 'Cardiologie');
    setAcademicYear('DFASM2 (5e année)');
    setScheduledDate('2026-12-03');
    setScheduledTime('18:30');
    setDurationMinutes('60');
    setMaxParticipants('80');
    setMeetingUrl('https://visio.medhq.edu/salle/atelier-cardio');
    setDescription('');
    setDialogOpen(true);
  };

  const openEdit = (session: LiveSession) => {
    setEditing(session);
    setTitle(session.title);
    setSpecialty(session.specialty);
    setAcademicYear(session.academicYear);
    setScheduledDate(session.scheduledDate);
    setScheduledTime(session.scheduledTime);
    setDurationMinutes(String(session.durationMinutes));
    setMaxParticipants(String(session.maxParticipants));
    setMeetingUrl(session.meetingUrl);
    setDescription(session.description);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        specialty,
        academicYear,
        scheduledDate,
        scheduledTime,
        durationMinutes: Math.max(15, Number(durationMinutes) || 60),
        maxParticipants: Math.max(5, Number(maxParticipants) || 50),
        meetingUrl: meetingUrl.trim(),
        description: description.trim() || 'Session clinique interactive en direct.',
        status: editing ? editing.status : ('scheduled' as LiveSessionStatus),
      };

      if (editing) {
        const updated = await updateLiveSession(editing.id, payload);
        onSessionsChange(sessions.map((s) => (s.id === updated.id ? updated : s)));
        setFeedback(`Session « ${updated.title} » mise à jour.`);
      } else {
        const created = await createLiveSession(payload, teacher);
        onSessionsChange([created, ...sessions]);
        setFeedback(`Session live « ${created.title} » planifiée.`);
      }
      setDialogOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (sessionId: string, nextStatus: LiveSessionStatus) => {
    const updated = await updateLiveSessionStatus(sessionId, nextStatus);
    onSessionsChange(sessions.map((s) => (s.id === updated.id ? updated : s)));
    setFeedback(`Statut mis à jour : ${STATUS_LABEL[nextStatus]}.`);
  };

  const handleDelete = async (session: LiveSession) => {
    await deleteLiveSession(session.id);
    onSessionsChange(sessions.filter((s) => s.id !== session.id));
    setFeedback(`Session « ${session.title} » supprimée.`);
  };

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {feedback && <Alert variant="success">{feedback}</Alert>}

      <Card variant="frosted" padding="sm">
        <FilterBar
          navLabel="Filtres des sessions live"
          rightSlot={
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={openCreate}
            >
              {ui.scheduleLive}
            </Button>
          }
        >
          {(
            [
              { id: 'all', label: 'Toutes' },
              { id: 'scheduled', label: 'Planifiées' },
              { id: 'live', label: 'En direct' },
              { id: 'completed', label: 'Terminées' },
              { id: 'cancelled', label: 'Annulées' },
            ] as const
          ).map((tab) => (
            <FilterTabButton
              key={tab.id}
              isActive={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </FilterTabButton>
          ))}
        </FilterBar>
      </Card>

      {filtered.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <BroadcastIcon className="h-9 w-9 text-brand-azure mx-auto mb-3" />
          <h2 className="text-lg font-bold text-ink-primary">{ui.noSession}</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {ui.noSessionHint}
          </p>
          <Button
            variant="primary"
            size="sm"
            className="mt-4"
            leftIcon={<PlusIcon className="h-4 w-4" />}
            onClick={openCreate}
          >
            {ui.scheduleSession}
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-[var(--space-4)]">
          {filtered.map((session) => (
            <Card key={session.id} variant="default" padding="md">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <Badge variant={STATUS_BADGE[session.status]}>
                      {STATUS_LABEL[session.status]}
                    </Badge>
                    <span className="text-xs text-ink-muted">
                      {session.specialty} · {session.academicYear}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-ink-primary">{session.title}</h3>
                  <p className="mt-1 text-sm text-ink-secondary">{session.description}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-ink-muted">
                    <span className="inline-flex items-center gap-1.5 text-brand-navy font-semibold">
                      <CalendarBlankIcon className="h-3.5 w-3.5 text-brand-azure" />
                      {session.scheduledDate} · {session.scheduledTime}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ClockIcon className="h-3.5 w-3.5" />
                      {session.durationMinutes} {ui.minutes}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <UsersIcon className="h-3.5 w-3.5" />
                      {session.registeredCount} / {session.maxParticipants} {ui.registered}
                    </span>
                    <a
                      href={session.meetingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-brand-azure hover:underline font-sans"
                    >
                      <span>{ui.videoLink}</span>
                      <ArrowSquareOutIcon className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {session.status === 'scheduled' && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<PlayIcon className="h-3.5 w-3.5" />}
                      onClick={() => void handleStatusChange(session.id, 'live')}
                    >
                      {ui.startLive}
                    </Button>
                  )}
                  {session.status === 'live' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleStatusChange(session.id, 'completed')}
                    >
                      {ui.finish}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<PencilSimpleIcon className="h-3.5 w-3.5" />}
                    onClick={() => openEdit(session)}
                  >
                    {ui.edit}
                  </Button>
                  {session.status === 'scheduled' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleStatusChange(session.id, 'cancelled')}
                    >
                      {ui.cancel}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-[var(--color-semantic-danger-text)]"
                    aria-label="Supprimer la session"
                    onClick={() => void handleDelete(session)}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Modifier la session live' : 'Planifier une session live'}
            </DialogTitle>
            <DialogDescription>
              {ui.formHint}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
            <Input
              label="Titre de la session"
              placeholder="Ex. Atelier ECG en direct : Cas critiques d’USIC"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Spécialité"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                options={MEDICAL_SPECIALTIES.map((s) => ({ value: s, label: s }))}
              />
              <Select
                label="Public cible"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                options={ACADEMIC_LEVELS_STUDENT.map((y) => ({ value: y, label: y }))}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Input
                label="Date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
              <Input
                label="Heure"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
              />
              <Input
                label="Durée (min)"
                type="number"
                min={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
              <Input
                label="Places max"
                type="number"
                min={5}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(e.target.value)}
              />
            </div>

            <Input
              label="Lien de salle virtuelle"
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
            />

            <Textarea
              label="Programme de la séance"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {ui.cancel}
              </Button>
              <Button type="submit" variant="primary" isLoading={saving}>
                {editing ? 'Enregistrer' : 'Planifier la session'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
