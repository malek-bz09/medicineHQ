'use client';

import { useLocale } from 'next-intl';
import React, { useMemo, useState } from 'react';
import {
  BookBookmarkIcon,
  CalendarBlankIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  PencilSimpleIcon,
  PlusIcon,
  StethoscopeIcon,
  TrashIcon,
  UsersIcon,
  WrenchIcon,
} from '@phosphor-icons/react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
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
  createBookPublication,
  createPracticalTraining,
  createProfessionalTraining,
  deleteBookPublication,
  deletePracticalTraining,
  deleteProfessionalTraining,
  updateBookPublication,
  updatePracticalTraining,
  updateProfessionalTraining,
  type BookPublication,
  type PracticalTraining,
  type ProfessionalTraining,
  type PublicationStatus,
  type TeacherIdentity,
} from '@/lib/api';
import {
  ACADEMIC_LEVELS_STUDENT,
  MEDICAL_SPECIALTIES,
} from '@/services/mocks/mockData';

const STRINGS = {
  fr: {
    noPublication: 'Aucune publication pour le moment',
    noPublicationHint: 'Ajoutez votre premier contenu pour le rendre accessible à la communauté MedHQ.',
    pages: 'pages',
    isbn: 'ISBN :',
    distributions: 'diffusions',
    edit: 'Modifier',
    parenOpen: '(',
    hoursParenClose: 'h)',
    seats: 'places',
    cmeCredits: 'h DPC / Crédits',
    totalDuration: 'Durée totale :',
    hours: 'h',
    enrolledPractitioners: 'praticiens inscrits',
    formHint: 'Renseignez les détails académiques, modalités d’accès et tarification.',
    cancel: 'Annuler',
    save: 'Enregistrer',
  },
  ar: {
    noPublication: 'لا توجد منشورات حاليًا',
    noPublicationHint: 'أضف أول محتوى لك لإتاحته لمجتمع MedHQ.',
    pages: 'صفحة',
    isbn: 'ISBN:',
    distributions: 'نسخة موزّعة',
    edit: 'تعديل',
    parenOpen: '(',
    hoursParenClose: 'سا)',
    seats: 'مقاعد',
    cmeCredits: 'سا تكوين مستمر / أرصدة',
    totalDuration: 'المدة الإجمالية:',
    hours: 'سا',
    enrolledPractitioners: 'ممارسين مسجّلين',
    formHint: 'املأ التفاصيل الأكاديمية وطرق الوصول والتسعير.',
    cancel: 'إلغاء',
    save: 'حفظ',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

export type PublicationMode = 'books' | 'practical' | 'professional';

export interface CreatorPublicationsSectionProps {
  mode: PublicationMode;
  books: BookPublication[];
  practicalTrainings: PracticalTraining[];
  professionalTrainings: ProfessionalTraining[];
  teacher: TeacherIdentity;
  onBooksChange: (items: BookPublication[]) => void;
  onPracticalChange: (items: PracticalTraining[]) => void;
  onProfessionalChange: (items: ProfessionalTraining[]) => void;
}

export const CreatorPublicationsSection: React.FC<CreatorPublicationsSectionProps> = ({
  mode,
  books,
  practicalTrainings,
  professionalTrainings,
  teacher,
  onBooksChange,
  onPracticalChange,
  onProfessionalChange,
}) => {
  const ui = useUi();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PublicationStatus>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Editing IDs
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [editingPracticalId, setEditingPracticalId] = useState<string | null>(null);
  const [editingProfessionalId, setEditingProfessionalId] = useState<string | null>(null);

  // Shared fields
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [specialty, setSpecialty] = useState(teacher.specialty || 'Cardiologie');
  const [academicYear, setAcademicYear] = useState('DFASM2 (5e année)');
  const [isFree, setIsFree] = useState(false);
  const [priceAmount, setPriceAmount] = useState('35');
  const [status, setStatus] = useState<PublicationStatus>('published');
  const [summary, setSummary] = useState('');

  // Book fields
  const [bookFormat, setBookFormat] = useState<BookPublication['format']>('Print & PDF');
  const [pagesCount, setPagesCount] = useState('160');
  const [isbn, setIsbn] = useState('978-2-490812-20-2');

  // Practical fields
  const [location, setLocation] = useState('Hospices Civils de Lyon · Centre de Simulation');
  const [sessionDate, setSessionDate] = useState('2026-12-18');
  const [durationHours, setDurationHours] = useState('4');
  const [seatsTotal, setSeatsTotal] = useState('16');

  // Professional fields
  const [targetAudience, setTargetAudience] = useState(
    'Médecins urgentistes, généralistes & internes DES'
  );
  const [proFormat, setProFormat] = useState<ProfessionalTraining['format']>('Hybride');
  const [cmeCreditsHours, setCmeCreditsHours] = useState('10');

  const openCreateModal = () => {
    setEditingBookId(null);
    setEditingPracticalId(null);
    setEditingProfessionalId(null);
    setTitle('');
    setSubtitle('');
    setSpecialty(teacher.specialty || 'Cardiologie');
    setAcademicYear('DFASM2 (5e année)');
    setIsFree(false);
    setPriceAmount(mode === 'books' ? '29' : mode === 'practical' ? '75' : '190');
    setStatus('published');
    setSummary('');
    setBookFormat('Print & PDF');
    setPagesCount('160');
    setIsbn('978-2-490812-24-0');
    setLocation('Centre de Simulation Universitaire');
    setSessionDate('2026-12-18');
    setDurationHours(mode === 'practical' ? '4' : '12');
    setSeatsTotal('18');
    setTargetAudience('Praticiens hospitaliers, généralistes & internes DES');
    setProFormat('Hybride');
    setCmeCreditsHours('10');
    setDialogOpen(true);
  };

  const openEditBook = (item: BookPublication) => {
    setEditingBookId(item.id);
    setTitle(item.title);
    setSubtitle(item.subtitle);
    setSpecialty(item.specialty);
    setAcademicYear(item.academicYear);
    setBookFormat(item.format);
    setPagesCount(String(item.pagesCount));
    setIsbn(item.isbn);
    setIsFree(item.isFree);
    setPriceAmount(String(item.priceAmount || 29));
    setStatus(item.status);
    setSummary(item.summary);
    setDialogOpen(true);
  };

  const openEditPractical = (item: PracticalTraining) => {
    setEditingPracticalId(item.id);
    setTitle(item.title);
    setSpecialty(item.specialty);
    setAcademicYear(item.academicYear);
    setLocation(item.location);
    setSessionDate(item.sessionDate);
    setDurationHours(String(item.durationHours));
    setSeatsTotal(String(item.seatsTotal));
    setIsFree(item.isFree);
    setPriceAmount(String(item.priceAmount || 60));
    setStatus(item.status);
    setSummary(item.objectives);
    setDialogOpen(true);
  };

  const openEditProfessional = (item: ProfessionalTraining) => {
    setEditingProfessionalId(item.id);
    setTitle(item.title);
    setSpecialty(item.specialty);
    setTargetAudience(item.targetAudience);
    setProFormat(item.format);
    setCmeCreditsHours(String(item.cmeCreditsHours));
    setDurationHours(String(item.durationHours));
    setIsFree(item.isFree);
    setPriceAmount(String(item.priceAmount || 180));
    setStatus(item.status);
    setSummary(item.summary);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) return;
    setSaving(true);
    try {
      const numericPrice = isFree ? 0 : Math.max(0, Number(priceAmount) || 0);

      if (mode === 'books') {
        const payload = {
          title: title.trim(),
          subtitle: subtitle.trim() || 'Manuel médical MedHQ',
          specialty,
          academicYear,
          format: bookFormat,
          pagesCount: Math.max(10, Number(pagesCount) || 120),
          isbn: isbn.trim(),
          summary: summary.trim() || 'Ouvrage médical complet avec fiches cliniques.',
          isFree,
          priceAmount: numericPrice,
          currency: '€',
          status,
        };
        if (editingBookId) {
          const updated = await updateBookPublication(editingBookId, payload);
          onBooksChange(books.map((b) => (b.id === updated.id ? updated : b)));
          setFeedback(`Ouvrage « ${updated.title} » mis à jour.`);
        } else {
          const created = await createBookPublication(payload, teacher);
          onBooksChange([created, ...books]);
          setFeedback(`Ouvrage « ${created.title} » publié.`);
        }
      } else if (mode === 'practical') {
        const payload = {
          title: title.trim(),
          specialty,
          academicYear,
          location: location.trim(),
          sessionDate,
          durationHours: Math.max(1, Number(durationHours) || 4),
          seatsTotal: Math.max(4, Number(seatsTotal) || 16),
          isFree,
          priceAmount: numericPrice,
          currency: '€',
          objectives: summary.trim() || 'Atelier pratique clinique encadré.',
          status,
        };
        if (editingPracticalId) {
          const updated = await updatePracticalTraining(editingPracticalId, payload);
          onPracticalChange(
            practicalTrainings.map((p) => (p.id === updated.id ? updated : p))
          );
          setFeedback(`Formation pratique « ${updated.title} » mise à jour.`);
        } else {
          const created = await createPracticalTraining(payload, teacher);
          onPracticalChange([created, ...practicalTrainings]);
          setFeedback(`Formation pratique « ${created.title} » créée.`);
        }
      } else {
        const payload = {
          title: title.trim(),
          specialty,
          targetAudience: targetAudience.trim(),
          format: proFormat,
          cmeCreditsHours: Math.max(1, Number(cmeCreditsHours) || 8),
          durationHours: Math.max(1, Number(durationHours) || 10),
          isFree,
          priceAmount: numericPrice,
          currency: '€',
          summary: summary.trim() || 'Programme certifiant de formation continue.',
          status,
        };
        if (editingProfessionalId) {
          const updated = await updateProfessionalTraining(editingProfessionalId, payload);
          onProfessionalChange(
            professionalTrainings.map((p) => (p.id === updated.id ? updated : p))
          );
          setFeedback(`Formation professionnelle « ${updated.title} » mise à jour.`);
        } else {
          const created = await createProfessionalTraining(payload, teacher);
          onProfessionalChange([created, ...professionalTrainings]);
          setFeedback(`Formation professionnelle « ${created.title} » créée.`);
        }
      }
      setDialogOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return `${b.title} ${b.subtitle} ${b.specialty} ${b.isbn}`.toLowerCase().includes(q);
    });
  }, [books, search, statusFilter]);

  const filteredPractical = useMemo(() => {
    const q = search.trim().toLowerCase();
    return practicalTrainings.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.specialty} ${p.location}`.toLowerCase().includes(q);
    });
  }, [practicalTrainings, search, statusFilter]);

  const filteredProfessional = useMemo(() => {
    const q = search.trim().toLowerCase();
    return professionalTrainings.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.specialty} ${p.targetAudience}`.toLowerCase().includes(q);
    });
  }, [professionalTrainings, search, statusFilter]);

  const ctaLabel =
    mode === 'books'
      ? 'Publier un livre'
      : mode === 'practical'
        ? 'Publier un atelier pratique'
        : 'Publier une formation pro';

  const EmptyIcon =
    mode === 'books' ? BookBookmarkIcon : mode === 'practical' ? WrenchIcon : StethoscopeIcon;

  const currentCount =
    mode === 'books'
      ? filteredBooks.length
      : mode === 'practical'
        ? filteredPractical.length
        : filteredProfessional.length;

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {feedback && <Alert variant="success">{feedback}</Alert>}

      <Card variant="frosted" padding="sm">
        <FilterBar
          navLabel="Filtres des publications"
          search={
            <Input
              placeholder="Rechercher par titre, spécialité..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
              aria-label="Rechercher une publication"
            />
          }
          rightSlot={
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={openCreateModal}
            >
              {ctaLabel}
            </Button>
          }
        >
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'published', label: 'Publiés' },
              { id: 'draft', label: 'Brouillons' },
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

      {currentCount === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <EmptyIcon className="h-9 w-9 text-brand-azure mx-auto mb-3" />
          <h2 className="text-lg font-bold text-ink-primary">
            {ui.noPublication}
          </h2>
          <p className="mt-1 text-sm text-ink-muted max-w-md mx-auto">
            {ui.noPublicationHint}
          </p>
          <Button
            variant="primary"
            size="sm"
            className="mt-4"
            leftIcon={<PlusIcon className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            {ctaLabel}
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-[var(--space-4)]">
          {/* 43. Books */}
          {mode === 'books' &&
            filteredBooks.map((book) => (
              <Card key={book.id} variant="default" padding="md">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <Badge variant={book.status === 'published' ? 'success' : 'warning'}>
                        {book.status === 'published' ? 'Publié' : 'Brouillon'}
                      </Badge>
                      <span className="text-xs text-ink-muted">
                        {book.specialty} · {book.academicYear} · {book.format}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-ink-primary">{book.title}</h3>
                    <p className="mt-0.5 text-sm text-ink-secondary">{book.subtitle}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-ink-muted">
                      <span>{book.pagesCount} {ui.pages}</span>
                      <span>{ui.isbn} {book.isbn}</span>
                      <span>{book.salesCount} {ui.distributions}</span>
                      <span className="font-bold text-brand-navy">
                        {book.isFree ? 'Gratuit' : `${book.priceAmount} ${book.currency}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<PencilSimpleIcon className="h-3.5 w-3.5" />}
                      onClick={() => openEditBook(book)}
                    >
                      {ui.edit}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        const nextStatus: PublicationStatus =
                          book.status === 'published' ? 'draft' : 'published';
                        const updated = await updateBookPublication(book.id, {
                          status: nextStatus,
                        });
                        onBooksChange(books.map((b) => (b.id === updated.id ? updated : b)));
                      }}
                    >
                      {book.status === 'published' ? 'Passer en brouillon' : 'Publier'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[var(--color-semantic-danger-text)]"
                      aria-label={`Supprimer ${book.title}`}
                      onClick={async () => {
                        await deleteBookPublication(book.id);
                        onBooksChange(books.filter((b) => b.id !== book.id));
                        setFeedback(`Ouvrage « ${book.title} » supprimé.`);
                      }}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}

          {/* 44. Practical Trainings */}
          {mode === 'practical' &&
            filteredPractical.map((item) => (
              <Card key={item.id} variant="default" padding="md">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <Badge variant={item.status === 'published' ? 'success' : 'warning'}>
                        {item.status === 'published' ? 'Ouvert' : 'Brouillon'}
                      </Badge>
                      <span className="text-xs text-ink-muted">
                        {item.specialty} · {item.academicYear}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-ink-primary">{item.title}</h3>
                    <p className="mt-1 text-sm text-ink-secondary">{item.objectives}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPinIcon className="h-3.5 w-3.5 text-brand-azure" />
                        {item.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <CalendarBlankIcon className="h-3.5 w-3.5 text-brand-azure" />
                        {item.sessionDate} {ui.parenOpen}{item.durationHours}{ui.hoursParenClose}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <UsersIcon className="h-3.5 w-3.5" />
                        {item.seatsBooked} / {item.seatsTotal} {ui.seats}
                      </span>
                      <span className="font-bold font-mono tabular-nums text-brand-navy">
                        {item.isFree ? 'Gratuit' : `${item.priceAmount} ${item.currency}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<PencilSimpleIcon className="h-3.5 w-3.5" />}
                      onClick={() => openEditPractical(item)}
                    >
                      {ui.edit}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        const nextStatus: PublicationStatus =
                          item.status === 'published' ? 'draft' : 'published';
                        const updated = await updatePracticalTraining(item.id, {
                          status: nextStatus,
                        });
                        onPracticalChange(
                          practicalTrainings.map((p) => (p.id === updated.id ? updated : p))
                        );
                      }}
                    >
                      {item.status === 'published' ? 'Mettre en brouillon' : 'Publier'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[var(--color-semantic-danger-text)]"
                      aria-label={`Supprimer ${item.title}`}
                      onClick={async () => {
                        await deletePracticalTraining(item.id);
                        onPracticalChange(
                          practicalTrainings.filter((p) => p.id !== item.id)
                        );
                        setFeedback(`Atelier « ${item.title} » supprimé.`);
                      }}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}

          {/* 45. Professional Trainings */}
          {mode === 'professional' &&
            filteredProfessional.map((item) => (
              <Card key={item.id} variant="default" padding="md">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <Badge variant={item.status === 'published' ? 'success' : 'warning'}>
                        {item.status === 'published' ? 'Publié' : 'Brouillon'}
                      </Badge>
                      <span className="text-xs text-ink-muted">
                        {item.specialty} · {item.format} · {item.targetAudience}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-ink-primary">{item.title}</h3>
                    <p className="mt-1 text-sm text-ink-secondary">{item.summary}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-ink-muted">
                      <span>{item.cmeCreditsHours}{ui.cmeCredits}</span>
                      <span>{ui.totalDuration} {item.durationHours}{ui.hours}</span>
                      <span>{item.enrolledCount} {ui.enrolledPractitioners}</span>
                      <span className="font-bold text-brand-navy">
                        {item.isFree ? 'Gratuit' : `${item.priceAmount} ${item.currency}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<PencilSimpleIcon className="h-3.5 w-3.5" />}
                      onClick={() => openEditProfessional(item)}
                    >
                      {ui.edit}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        const nextStatus: PublicationStatus =
                          item.status === 'published' ? 'draft' : 'published';
                        const updated = await updateProfessionalTraining(item.id, {
                          status: nextStatus,
                        });
                        onProfessionalChange(
                          professionalTrainings.map((p) => (p.id === updated.id ? updated : p))
                        );
                      }}
                    >
                      {item.status === 'published' ? 'Mettre en brouillon' : 'Publier'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[var(--color-semantic-danger-text)]"
                      aria-label={`Supprimer ${item.title}`}
                      onClick={async () => {
                        await deleteProfessionalTraining(item.id);
                        onProfessionalChange(
                          professionalTrainings.filter((p) => p.id !== item.id)
                        );
                        setFeedback(`Formation « ${item.title} » supprimée.`);
                      }}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
        </div>
      )}

      {/* Create / Edit Dialog tailored to current mode */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{ctaLabel}</DialogTitle>
            <DialogDescription>
              {ui.formHint}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
            <Input
              label="Titre"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            {mode === 'books' && (
              <Input
                label="Sous-titre"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Spécialité"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                options={MEDICAL_SPECIALTIES.map((s) => ({ value: s, label: s }))}
              />

              {mode !== 'professional' ? (
                <Select
                  label="Niveau ciblé"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  options={ACADEMIC_LEVELS_STUDENT.map((y) => ({ value: y, label: y }))}
                />
              ) : (
                <Select
                  label="Format"
                  value={proFormat}
                  onChange={(e) =>
                    setProFormat(e.target.value as ProfessionalTraining['format'])
                  }
                  options={[
                    { value: 'Hybride', label: 'Hybride' },
                    { value: 'Présentiel', label: 'Présentiel' },
                    { value: 'E-learning', label: 'E-learning' },
                  ]}
                />
              )}
            </div>

            {mode === 'books' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  label="Format"
                  value={bookFormat}
                  onChange={(e) =>
                    setBookFormat(e.target.value as BookPublication['format'])
                  }
                  options={[
                    { value: 'Print & PDF', label: 'Print & PDF' },
                    { value: 'PDF', label: 'PDF numérique' },
                    { value: 'ePub', label: 'ePub' },
                  ]}
                />
                <Input
                  label="Pages"
                  type="number"
                  min={10}
                  value={pagesCount}
                  onChange={(e) => setPagesCount(e.target.value)}
                />
                <Input
                  label="ISBN"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                />
              </div>
            )}

            {mode === 'practical' && (
              <>
                <Input
                  label="Lieu / Centre de simulation"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
                <div className="grid grid-cols-3 gap-3">
                  <Input
                    label="Date"
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                  />
                  <Input
                    label="Durée (h)"
                    type="number"
                    min={1}
                    value={durationHours}
                    onChange={(e) => setDurationHours(e.target.value)}
                  />
                  <Input
                    label="Places"
                    type="number"
                    min={4}
                    value={seatsTotal}
                    onChange={(e) => setSeatsTotal(e.target.value)}
                  />
                </div>
              </>
            )}

            {mode === 'professional' && (
              <>
                <Input
                  label="Public professionnel ciblé"
                  required
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Crédits DPC (h)"
                    type="number"
                    min={1}
                    value={cmeCreditsHours}
                    onChange={(e) => setCmeCreditsHours(e.target.value)}
                  />
                  <Input
                    label="Durée totale (h)"
                    type="number"
                    min={1}
                    value={durationHours}
                    onChange={(e) => setDurationHours(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <Select
                label="Statut"
                value={status}
                onChange={(e) => setStatus(e.target.value as PublicationStatus)}
                options={[
                  { value: 'published', label: 'Publié' },
                  { value: 'draft', label: 'Brouillon' },
                ]}
              />

              <div className="flex items-center gap-3">
                <Checkbox
                  label="Accès gratuit"
                  checked={isFree}
                  onChange={(e) => setIsFree(e.target.checked)}
                />
                {!isFree && (
                  <Input
                    label="Prix (€)"
                    type="number"
                    min={5}
                    value={priceAmount}
                    onChange={(e) => setPriceAmount(e.target.value)}
                  />
                )}
              </div>
            </div>

            <Textarea
              label={mode === 'practical' ? 'Objectifs cliniques de l’atelier' : 'Résumé'}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {ui.cancel}
              </Button>
              <Button type="submit" variant="primary" isLoading={saving}>
                {ui.save}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
