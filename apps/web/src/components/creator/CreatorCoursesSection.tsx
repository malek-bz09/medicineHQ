'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from '@/i18n/navigation';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  ExternalLink,
  FileDown,
  Layers,
  Pencil,
  Plus,
  Search,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { LESSON_TYPE_LABELS, LessonTypeIcon } from '@/components/student/LessonTypeIcon';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/shadcn/accordion';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/shadcn/dialog';
import {
  addCourseModule,
  addCourseSupport,
  addModuleLesson,
  createCreatorCourse,
  deleteCourseModule,
  deleteCourseSupport,
  deleteCreatorCourse,
  deleteModuleLesson,
  reorderCourseModule,
  reorderModuleLesson,
  updateCourseModule,
  updateCreatorCourse,
  updateModuleLesson,
  type Course,
  type CourseType,
  type CourseUpsertPayload,
  type Lesson,
  type LessonType,
  type LessonUpsertPayload,
  type Module,
  type PublicationStatus,
  type TeacherIdentity,
} from '@/lib/api';
import {
  ACADEMIC_LEVELS_STUDENT,
  MEDICAL_SPECIALTIES,
} from '@/services/mocks/mockData';

export interface CreatorCoursesSectionProps {
  courses: Course[];
  teacher: TeacherIdentity;
  onCoursesChange: (courses: Course[]) => void;
}

const COVER_PRESETS = [
  {
    value: '/src/assets/images/category_featured_cardiology_1794661802726.jpg',
    label: 'Cardiologie & ECG',
  },
  {
    value: '/src/assets/images/category_neurology_1794668368656.jpg',
    label: 'Neurologie & Imagerie',
  },
  {
    value: '/src/assets/images/category_anatomy_1794668368498.jpg',
    label: 'Anatomie',
  },
  {
    value: '/src/assets/images/category_emergencies_1794668369000.jpg',
    label: 'Urgences & Réanimation',
  },
  {
    value: '/src/assets/images/category_pediatrics_1794668369178.jpg',
    label: 'Pédiatrie',
  },
  {
    value: '/src/assets/images/category_pharmacology_1794668367414.jpg',
    label: 'Pharmacologie',
  },
];

interface CourseFormState {
  title: string;
  subtitle: string;
  description: string;
  academicModule: string;
  specialty: string;
  courseType: CourseType;
  academicYear: string;
  isFree: boolean;
  priceAmount: string;
  objectivesText: string;
  coverUrl: string;
  publishStatus: PublicationStatus;
  reviewsEnabled: boolean;
}

const EMPTY_COURSE_FORM: CourseFormState = {
  title: '',
  subtitle: '',
  description: '',
  academicModule: 'Appareil Cardiovasculaire',
  specialty: 'Cardiologie',
  courseType: 'practical',
  academicYear: 'DFASM2 (5e année)',
  isFree: true,
  priceAmount: '45',
  objectivesText:
    'Appliquer la grille clinique pas à pas.\nIdentifier les drapeaux rouges en garde.',
  coverUrl: COVER_PRESETS[0].value,
  publishStatus: 'published',
  reviewsEnabled: true,
};

interface LessonFormState {
  title: string;
  type: LessonType;
  durationMinutes: string;
  summary: string;
  chaptersText: string;
  articleHeading: string;
  articleBody: string;
  articlePearl: string;
  slideTitle: string;
  slidePointsText: string;
  slideNote: string;
  fileName: string;
  fileFormat: string;
  fileSize: string;
  fileHighlightsText: string;
}

const EMPTY_LESSON_FORM: LessonFormState = {
  title: '',
  type: 'video',
  durationMinutes: '20',
  summary: '',
  chaptersText: '00:00 | Introduction et contexte clinique\n08:30 | Démonstration pas à pas',
  articleHeading: 'Points clés diagnostiques',
  articleBody: '',
  articlePearl: '',
  slideTitle: '1. Synthèse visuelle',
  slidePointsText: 'Critère clinique majeur\nPiège diagnostique fréquent',
  slideNote: '',
  fileName: 'Fiche_MedHQ_Synthese.pdf',
  fileFormat: 'PDF · 4 pages',
  fileSize: '950 Ko',
  fileHighlightsText: 'Arbre décisionnel\nTableau posologique',
};

export const CreatorCoursesSection: React.FC<CreatorCoursesSectionProps> = ({
  courses,
  teacher,
  onCoursesChange,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  // Curriculum Studio selected course ID
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  // Course Create / Edit Modal
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState<CourseFormState>(EMPTY_COURSE_FORM);
  const [courseSaving, setCourseSaving] = useState(false);
  const [courseError, setCourseError] = useState<string | null>(null);

  // Module Modal
  const [moduleDialogOpen, setModuleDialogOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleDescription, setModuleDescription] = useState('');
  const [moduleSaving, setModuleSaving] = useState(false);

  // Lesson Modal
  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [targetModuleId, setTargetModuleId] = useState<string | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonForm, setLessonForm] = useState<LessonFormState>(EMPTY_LESSON_FORM);
  const [lessonSaving, setLessonSaving] = useState(false);

  // Support Modal
  const [supportDialogOpen, setSupportDialogOpen] = useState(false);
  const [supportTitle, setSupportTitle] = useState('');
  const [supportFormat, setSupportFormat] = useState('PDF · 4 pages');
  const [supportSize, setSupportSize] = useState('1,1 Mo');
  const [supportDescription, setSupportDescription] = useState('');
  const [supportSaving, setSupportSaving] = useState(false);

  // Action feedback
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  // Handle ?new=1 or ?edit=<id> shortcuts coming from the student interface
  useEffect(() => {
    const isNew = searchParams.get('new');
    const editId = searchParams.get('edit');
    if (isNew === '1') {
      setEditingCourse(null);
      setCourseForm({
        ...EMPTY_COURSE_FORM,
        specialty: teacher.specialty || 'Cardiologie',
      });
      setCourseDialogOpen(true);
      setSearchParams({}, { replace: true });
    } else if (editId) {
      const target = courses.find((c) => c.id === editId);
      if (target) {
        setSelectedCourseId(target.id);
      }
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, courses, setSearchParams, teacher.specialty]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      const st = c.publishStatus ?? 'published';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return `${c.title} ${c.specialty} ${c.academicModule} ${c.academicYear}`
        .toLowerCase()
        .includes(q);
    });
  }, [courses, search, statusFilter]);

  const replaceCourseInList = (updated: Course) => {
    onCoursesChange(courses.map((c) => (c.id === updated.id ? updated : c)));
  };

  const openCreateCourse = () => {
    setEditingCourse(null);
    setCourseError(null);
    setCourseForm({
      ...EMPTY_COURSE_FORM,
      specialty: teacher.specialty || 'Cardiologie',
    });
    setCourseDialogOpen(true);
  };

  const openEditCourse = (course: Course) => {
    setEditingCourse(course);
    setCourseError(null);
    setCourseForm({
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      academicModule: course.academicModule,
      specialty: course.specialty,
      courseType: course.courseType,
      academicYear: course.academicYear,
      isFree: course.isFree,
      priceAmount: String(course.priceAmount || 35),
      objectivesText: course.objectives.join('\n'),
      coverUrl: course.coverUrl || COVER_PRESETS[0].value,
      publishStatus: course.publishStatus ?? 'published',
      reviewsEnabled: course.reviewsEnabled,
    });
    setCourseDialogOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (courseForm.title.trim().length < 5) {
      setCourseError('Le titre du cours doit contenir au moins 5 caractères.');
      return;
    }
    if (courseForm.subtitle.trim().length < 5) {
      setCourseError('Ajoutez un sous-titre descriptif.');
      return;
    }

    setCourseSaving(true);
    setCourseError(null);
    try {
      const payload: CourseUpsertPayload = {
        title: courseForm.title,
        subtitle: courseForm.subtitle,
        description:
          courseForm.description.trim() || courseForm.subtitle.trim(),
        academicModule: courseForm.academicModule,
        specialty: courseForm.specialty,
        courseType: courseForm.courseType,
        academicYear: courseForm.academicYear,
        isFree: courseForm.isFree,
        priceAmount: courseForm.isFree ? 0 : Number(courseForm.priceAmount) || 0,
        objectives: courseForm.objectivesText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        coverUrl: courseForm.coverUrl,
        publishStatus: courseForm.publishStatus,
        reviewsEnabled: courseForm.reviewsEnabled,
      };

      if (editingCourse) {
        const updated = await updateCreatorCourse(editingCourse.id, payload);
        replaceCourseInList(updated);
        setFeedback(`Cours « ${updated.title} » mis à jour.`);
      } else {
        const created = await createCreatorCourse(payload, teacher);
        onCoursesChange([created, ...courses]);
        setSelectedCourseId(created.id);
        setFeedback(`Cours « ${created.title} » créé. Ajoutez maintenant vos modules et leçons.`);
      }
      setCourseDialogOpen(false);
    } catch (err) {
      setCourseError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setCourseSaving(false);
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    await deleteCreatorCourse(course.id);
    onCoursesChange(courses.filter((c) => c.id !== course.id));
    if (selectedCourseId === course.id) setSelectedCourseId(null);
    setFeedback(`Cours « ${course.title} » supprimé.`);
  };

  const handleToggleCourseStatus = async (course: Course) => {
    const nextStatus: PublicationStatus =
      (course.publishStatus ?? 'published') === 'published' ? 'draft' : 'published';
    const updated = await updateCreatorCourse(course.id, { publishStatus: nextStatus });
    replaceCourseInList(updated);
    setFeedback(
      nextStatus === 'published'
        ? `« ${updated.title} » est désormais publié dans le catalogue.`
        : `« ${updated.title} » a été passé en brouillon.`
    );
  };

  /* -------------------- Module & Lesson Handlers (Brief 40) -------------------- */

  const openAddModule = () => {
    setEditingModule(null);
    setModuleTitle('');
    setModuleDescription('');
    setModuleDialogOpen(true);
  };

  const openEditModule = (mod: Module) => {
    setEditingModule(mod);
    setModuleTitle(mod.title);
    setModuleDescription(mod.description);
    setModuleDialogOpen(true);
  };

  const handleSaveModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || moduleTitle.trim().length < 3) return;
    setModuleSaving(true);
    try {
      const updated = editingModule
        ? await updateCourseModule(selectedCourse.id, editingModule.id, {
            title: moduleTitle,
            description: moduleDescription,
          })
        : await addCourseModule(selectedCourse.id, {
            title: moduleTitle,
            description: moduleDescription,
          });
      replaceCourseInList(updated);
      setModuleDialogOpen(false);
      setFeedback(editingModule ? 'Module mis à jour.' : 'Nouveau module ajouté au programme.');
    } finally {
      setModuleSaving(false);
    }
  };

  const handleDeleteModule = async (modId: string) => {
    if (!selectedCourse) return;
    const updated = await deleteCourseModule(selectedCourse.id, modId);
    replaceCourseInList(updated);
    setFeedback('Module supprimé.');
  };

  const handleReorderModule = async (modId: string, dir: 'up' | 'down') => {
    if (!selectedCourse) return;
    const updated = await reorderCourseModule(selectedCourse.id, modId, dir);
    replaceCourseInList(updated);
  };

  const openAddLesson = (moduleId: string) => {
    setTargetModuleId(moduleId);
    setEditingLesson(null);
    setLessonForm(EMPTY_LESSON_FORM);
    setLessonDialogOpen(true);
  };

  const openEditLesson = (moduleId: string, lesson: Lesson) => {
    setTargetModuleId(moduleId);
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title,
      type: lesson.type,
      durationMinutes: String(lesson.durationMinutes),
      summary: lesson.summary,
      chaptersText: (lesson.videoChapters || [])
        .map((c) => `${c.time} | ${c.title}`)
        .join('\n'),
      articleHeading: lesson.articleSections?.[0]?.heading || 'Points clés',
      articleBody: (lesson.articleSections?.[0]?.paragraphs || []).join('\n\n'),
      articlePearl: lesson.articleSections?.[0]?.clinicalPearl || '',
      slideTitle: lesson.slides?.[0]?.title || '1. Synthèse',
      slidePointsText: (lesson.slides?.[0]?.points || []).join('\n'),
      slideNote: lesson.slides?.[0]?.note || '',
      fileName: lesson.fileMeta?.name || 'Fiche_MedHQ.pdf',
      fileFormat: lesson.fileMeta?.format || 'PDF · 4 pages',
      fileSize: lesson.fileMeta?.sizeLabel || '1,0 Mo',
      fileHighlightsText: (lesson.fileMeta?.highlights || []).join('\n'),
    });
    setLessonDialogOpen(true);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !targetModuleId || lessonForm.title.trim().length < 3) return;
    setLessonSaving(true);
    try {
      const duration = Math.max(1, Number(lessonForm.durationMinutes) || 15);
      const payload: LessonUpsertPayload = {
        title: lessonForm.title,
        type: lessonForm.type,
        durationMinutes: duration,
        summary: lessonForm.summary.trim() || 'Ressource pédagogique du module.',
      };

      if (lessonForm.type === 'video') {
        payload.videoDurationLabel = `${duration} min · HD`;
        payload.videoChapters = lessonForm.chaptersText
          .split('\n')
          .map((line) => {
            const [time, ...rest] = line.split('|');
            if (!time || rest.length === 0) return null;
            return { time: time.trim(), title: rest.join('|').trim() };
          })
          .filter((x): x is { time: string; title: string } => Boolean(x?.title));
      } else if (lessonForm.type === 'article') {
        payload.articleSections = [
          {
            heading: lessonForm.articleHeading.trim() || 'Synthèse clinique',
            paragraphs: lessonForm.articleBody
              .split('\n\n')
              .map((p) => p.trim())
              .filter(Boolean),
            clinicalPearl: lessonForm.articlePearl.trim() || undefined,
          },
        ];
      } else if (lessonForm.type === 'slides') {
        payload.slides = [
          {
            title: lessonForm.slideTitle.trim() || 'Diapositive 1',
            points: lessonForm.slidePointsText
              .split('\n')
              .map((p) => p.trim())
              .filter(Boolean),
            note: lessonForm.slideNote.trim() || undefined,
          },
        ];
      } else if (lessonForm.type === 'file') {
        payload.fileMeta = {
          name: lessonForm.fileName.trim() || 'Support_MedHQ.pdf',
          format: lessonForm.fileFormat.trim() || 'PDF',
          sizeLabel: lessonForm.fileSize.trim() || '1 Mo',
          previewSummary: lessonForm.summary.trim() || 'Support PDF téléchargeable.',
          highlights: lessonForm.fileHighlightsText
            .split('\n')
            .map((h) => h.trim())
            .filter(Boolean),
        };
      }

      const updated = editingLesson
        ? await updateModuleLesson(
            selectedCourse.id,
            targetModuleId,
            editingLesson.id,
            payload
          )
        : await addModuleLesson(selectedCourse.id, targetModuleId, payload);

      replaceCourseInList(updated);
      setLessonDialogOpen(false);
      setFeedback(editingLesson ? 'Leçon mise à jour.' : 'Leçon ajoutée au module.');
    } finally {
      setLessonSaving(false);
    }
  };

  const handleDeleteLesson = async (moduleId: string, lessonId: string) => {
    if (!selectedCourse) return;
    const updated = await deleteModuleLesson(selectedCourse.id, moduleId, lessonId);
    replaceCourseInList(updated);
    setFeedback('Leçon retirée du programme.');
  };

  const handleReorderLesson = async (
    moduleId: string,
    lessonId: string,
    dir: 'up' | 'down'
  ) => {
    if (!selectedCourse) return;
    const updated = await reorderModuleLesson(selectedCourse.id, moduleId, lessonId, dir);
    replaceCourseInList(updated);
  };

  const handleAddSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || supportTitle.trim().length < 3) return;
    setSupportSaving(true);
    try {
      const updated = await addCourseSupport(selectedCourse.id, {
        title: supportTitle.trim(),
        format: supportFormat.trim() || 'PDF',
        sizeLabel: supportSize.trim() || '1 Mo',
        description: supportDescription.trim() || 'Support complémentaire de révision.',
        uploadedBy: teacher.name,
      });
      replaceCourseInList(updated);
      setSupportTitle('');
      setSupportDescription('');
      setSupportDialogOpen(false);
      setFeedback('Support de cours ajouté.');
    } finally {
      setSupportSaving(false);
    }
  };

  const handleDeleteSupport = async (supportId: string) => {
    if (!selectedCourse) return;
    const updated = await deleteCourseSupport(selectedCourse.id, supportId);
    replaceCourseInList(updated);
    setFeedback('Support supprimé.');
  };

  /* -------------------------------------------------------------------------- */
  /* Render: Curriculum Studio for Selected Course (Brief 39 & 40)              */
  /* -------------------------------------------------------------------------- */

  if (selectedCourse) {
    return (
      <div className="flex flex-col gap-[var(--space-6)]">
        {feedback && <Alert variant="success">{feedback}</Alert>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => setSelectedCourseId(null)}
          >
            Retour à mes cours
          </Button>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={`/courses/${selectedCourse.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-azure hover:underline px-2 py-1"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Voir la fiche publique</span>
            </Link>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Pencil className="h-4 w-4" />}
              onClick={() => openEditCourse(selectedCourse)}
            >
              Modifier les informations
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openAddModule}
            >
              Ajouter un module
            </Button>
          </div>
        </div>

        {/* Course Summary Header Card */}
        <Card variant="folded" padding="md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <Badge
                  variant={
                    (selectedCourse.publishStatus ?? 'published') === 'published'
                      ? 'success'
                      : 'warning'
                  }
                >
                  {(selectedCourse.publishStatus ?? 'published') === 'published'
                    ? 'Publié'
                    : 'Brouillon'}
                </Badge>
                <span className="text-xs text-ink-muted">
                  {selectedCourse.academicModule} · {selectedCourse.specialty} ·{' '}
                  {selectedCourse.academicYear}
                </span>
              </div>
              <h2 className="text-xl font-bold text-ink-primary">{selectedCourse.title}</h2>
              <p className="mt-1 text-sm text-ink-secondary">{selectedCourse.subtitle}</p>
            </div>

            <div className="flex items-center gap-5 shrink-0 font-mono tabular-nums text-xs">
              <div>
                <p className="text-ink-muted">Modules</p>
                <p className="text-lg font-bold text-brand-navy">
                  {selectedCourse.modulesCount}
                </p>
              </div>
              <div>
                <p className="text-ink-muted">Leçons</p>
                <p className="text-lg font-bold text-brand-navy">
                  {selectedCourse.lessonsCount}
                </p>
              </div>
              <div>
                <p className="text-ink-muted">Durée</p>
                <p className="text-lg font-bold text-brand-navy">
                  {selectedCourse.durationMinutes} min
                </p>
              </div>
              <div>
                <p className="text-ink-muted">Tarif</p>
                <p className="text-lg font-bold text-brand-azure">
                  {selectedCourse.isFree ? 'Gratuit' : `${selectedCourse.priceAmount} €`}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Modules & Lessons Manager */}
        <section aria-label="Modules et leçons du cours">
          <div className="flex items-center justify-between gap-3 mb-[var(--space-3)]">
            <h3 className="text-lg font-bold text-ink-primary">
              Structure des modules et leçons
            </h3>
          </div>

          {selectedCourse.modules.length === 0 ? (
            <Card variant="layered" padding="lg" className="text-center">
              <Layers className="h-8 w-8 text-brand-azure mx-auto mb-2" />
              <p className="text-base font-bold text-ink-primary">Aucun module créé</p>
              <p className="mt-1 text-sm text-ink-muted">
                Structurez votre cours en ajoutant un premier module thématique.
              </p>
              <Button
                variant="primary"
                size="sm"
                className="mt-4"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={openAddModule}
              >
                Créer le Module 1
              </Button>
            </Card>
          ) : (
            <Accordion
              type="multiple"
              defaultValue={selectedCourse.modules.map((m) => m.id)}
              className="flex flex-col gap-[var(--space-3)]"
            >
              {selectedCourse.modules.map((mod, mIdx) => (
                <AccordionItem key={mod.id} value={mod.id}>
                  <AccordionTrigger>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full pr-3">
                      <div className="text-left">
                        <p className="text-sm sm:text-base font-bold text-ink-primary">
                          {mod.title}
                        </p>
                        <p className="text-xs font-normal text-ink-muted font-mono tabular-nums">
                          {mod.lessons.length} leçon{mod.lessons.length > 1 ? 's' : ''} ·{' '}
                          {mod.durationMinutes} min
                        </p>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="!p-0">
                    {/* Module Toolbar */}
                    <div className="px-[var(--space-5)] py-2.5 bg-surface-secondary/50 border-b border-line-subtle flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-ink-secondary">{mod.description}</p>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="!min-h-[32px] !px-2"
                          aria-label="Monter le module"
                          disabled={mIdx === 0}
                          onClick={() => void handleReorderModule(mod.id, 'up')}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="!min-h-[32px] !px-2"
                          aria-label="Descendre le module"
                          disabled={mIdx === selectedCourse.modules.length - 1}
                          onClick={() => void handleReorderModule(mod.id, 'down')}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="!min-h-[32px] !px-2.5 text-xs"
                          leftIcon={<Pencil className="h-3 w-3" />}
                          onClick={() => openEditModule(mod)}
                        >
                          Éditer module
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          className="!min-h-[32px] !px-2.5 text-xs"
                          onClick={() => void handleDeleteModule(mod.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Lessons List */}
                    {mod.lessons.length === 0 ? (
                      <div className="p-[var(--space-5)] text-center">
                        <p className="text-xs text-ink-muted mb-3">
                          Ce module ne contient aucune leçon pour le moment.
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Plus className="h-3.5 w-3.5" />}
                          onClick={() => openAddLesson(mod.id)}
                        >
                          Ajouter une leçon
                        </Button>
                      </div>
                    ) : (
                      <ul className="divide-y divide-line-subtle">
                        {mod.lessons.map((lesson, lIdx) => (
                          <li
                            key={lesson.id}
                            className="px-[var(--space-5)] py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-canvas/70"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <LessonTypeIcon
                                type={lesson.type}
                                className="h-4 w-4 text-brand-azure shrink-0 mt-0.5"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-ink-primary truncate">
                                  {lesson.title}
                                </p>
                                <p className="text-xs text-ink-muted font-mono tabular-nums">
                                  {LESSON_TYPE_LABELS[lesson.type]} · {lesson.durationMinutes} min
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="!min-h-[32px] !px-2"
                                aria-label="Monter la leçon"
                                disabled={lIdx === 0}
                                onClick={() =>
                                  void handleReorderLesson(mod.id, lesson.id, 'up')
                                }
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="!min-h-[32px] !px-2"
                                aria-label="Descendre la leçon"
                                disabled={lIdx === mod.lessons.length - 1}
                                onClick={() =>
                                  void handleReorderLesson(mod.id, lesson.id, 'down')
                                }
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="!min-h-[32px] !px-2.5 text-xs"
                                leftIcon={<Pencil className="h-3 w-3" />}
                                onClick={() => openEditLesson(mod.id, lesson)}
                              >
                                Éditer
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="!min-h-[32px] !px-2 text-[var(--color-semantic-danger-text)]"
                                aria-label="Supprimer la leçon"
                                onClick={() => void handleDeleteLesson(mod.id, lesson.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="px-[var(--space-5)] py-3 border-t border-line-subtle bg-surface-canvas/50 flex justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Plus className="h-3.5 w-3.5" />}
                        onClick={() => openAddLesson(mod.id)}
                      >
                        Ajouter une leçon
                      </Button>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </section>

        {/* Course Downloadable Supports */}
        <Card variant="default" padding="md">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-[var(--space-4)]">
            <div>
              <h3 className="text-lg font-bold text-ink-primary">
                Supports téléchargeables du cours
              </h3>
              <p className="text-xs text-ink-muted">
                Fiches de garde, grilles ECOS et schémas annexes.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setSupportDialogOpen(true)}
            >
              Ajouter un support
            </Button>
          </div>

          {selectedCourse.supports.length === 0 ? (
            <p className="text-sm text-ink-muted">
              Aucun support attaché à ce cours pour l’instant.
            </p>
          ) : (
            <ul className="divide-y divide-line-subtle">
              {selectedCourse.supports.map((sup) => (
                <li
                  key={sup.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <FileDown className="h-4 w-4 text-brand-azure shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink-primary truncate">
                        {sup.title}
                      </p>
                      <p className="text-xs text-ink-muted font-mono tabular-nums">
                        {sup.format} · {sup.sizeLabel}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="!min-h-[32px] !px-2 text-[var(--color-semantic-danger-text)]"
                    aria-label="Supprimer le support"
                    onClick={() => void handleDeleteSupport(sup.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Module Create / Edit Dialog */}
        <Dialog open={moduleDialogOpen} onOpenChange={setModuleDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingModule ? 'Modifier le module' : 'Ajouter un module'}
              </DialogTitle>
              <DialogDescription>
                Organisez votre progression pédagogique par chapitres cliniques.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => void handleSaveModule(e)} className="flex flex-col gap-4">
              <Input
                label="Titre du module"
                placeholder="Ex. Module 3 · Troubles du rythme ventriculaire"
                required
                value={moduleTitle}
                onChange={(e) => setModuleTitle(e.target.value)}
              />
              <Textarea
                label="Description courte"
                placeholder="Objectifs et contenu principal de ce module..."
                value={moduleDescription}
                onChange={(e) => setModuleDescription(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModuleDialogOpen(false)}
                >
                  Annuler
                </Button>
                <Button type="submit" variant="primary" isLoading={moduleSaving}>
                  Enregistrer
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Lesson Create / Edit Dialog */}
        <Dialog open={lessonDialogOpen} onOpenChange={setLessonDialogOpen}>
          <DialogContent className="max-w-xl max-h-[88vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingLesson ? 'Modifier la leçon' : 'Ajouter une leçon'}
              </DialogTitle>
              <DialogDescription>
                Choisissez le format (Vidéo, Article, Diaporama ou Fiche PDF) et renseignez le contenu.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => void handleSaveLesson(e)} className="flex flex-col gap-4">
              <Input
                label="Titre de la leçon"
                placeholder="Ex. Vidéo : Analyse d’un bloc de branche gauche"
                required
                value={lessonForm.title}
                onChange={(e) =>
                  setLessonForm((prev) => ({ ...prev, title: e.target.value }))
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Format pédagogique"
                  value={lessonForm.type}
                  onChange={(e) =>
                    setLessonForm((prev) => ({
                      ...prev,
                      type: e.target.value as LessonType,
                    }))
                  }
                  options={[
                    { value: 'video', label: 'Vidéo commentée' },
                    { value: 'article', label: 'Article clinique' },
                    { value: 'slides', label: 'Diaporama' },
                    { value: 'file', label: 'Fiche PDF / Support' },
                  ]}
                />
                <Input
                  label="Durée estimée (min)"
                  type="number"
                  min={1}
                  max={180}
                  value={lessonForm.durationMinutes}
                  onChange={(e) =>
                    setLessonForm((prev) => ({ ...prev, durationMinutes: e.target.value }))
                  }
                />
              </div>

              <Textarea
                label="Résumé affiché aux étudiants"
                placeholder="Ce que l’étudiant va maîtriser dans cette leçon..."
                value={lessonForm.summary}
                onChange={(e) =>
                  setLessonForm((prev) => ({ ...prev, summary: e.target.value }))
                }
              />

              {lessonForm.type === 'video' && (
                <Textarea
                  label="Chapitres vidéo (format : mm:ss | Titre)"
                  value={lessonForm.chaptersText}
                  onChange={(e) =>
                    setLessonForm((prev) => ({ ...prev, chaptersText: e.target.value }))
                  }
                />
              )}

              {lessonForm.type === 'article' && (
                <>
                  <Input
                    label="Titre de section"
                    value={lessonForm.articleHeading}
                    onChange={(e) =>
                      setLessonForm((prev) => ({ ...prev, articleHeading: e.target.value }))
                    }
                  />
                  <Textarea
                    label="Contenu de l’article"
                    placeholder="Rédigez les explications cliniques..."
                    value={lessonForm.articleBody}
                    onChange={(e) =>
                      setLessonForm((prev) => ({ ...prev, articleBody: e.target.value }))
                    }
                  />
                  <Input
                    label="Perle clinique (optionnel)"
                    placeholder="Astuce de garde ou point de vigilance..."
                    value={lessonForm.articlePearl}
                    onChange={(e) =>
                      setLessonForm((prev) => ({ ...prev, articlePearl: e.target.value }))
                    }
                  />
                </>
              )}

              {lessonForm.type === 'slides' && (
                <>
                  <Input
                    label="Titre de la diapositive principale"
                    value={lessonForm.slideTitle}
                    onChange={(e) =>
                      setLessonForm((prev) => ({ ...prev, slideTitle: e.target.value }))
                    }
                  />
                  <Textarea
                    label="Points clés (un par ligne)"
                    value={lessonForm.slidePointsText}
                    onChange={(e) =>
                      setLessonForm((prev) => ({ ...prev, slidePointsText: e.target.value }))
                    }
                  />
                  <Input
                    label="Note de bas de diapo (optionnel)"
                    value={lessonForm.slideNote}
                    onChange={(e) =>
                      setLessonForm((prev) => ({ ...prev, slideNote: e.target.value }))
                    }
                  />
                </>
              )}

              {lessonForm.type === 'file' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Nom du fichier"
                    value={lessonForm.fileName}
                    onChange={(e) =>
                      setLessonForm((prev) => ({ ...prev, fileName: e.target.value }))
                    }
                  />
                  <Input
                    label="Format"
                    value={lessonForm.fileFormat}
                    onChange={(e) =>
                      setLessonForm((prev) => ({ ...prev, fileFormat: e.target.value }))
                    }
                  />
                  <Input
                    label="Poids"
                    value={lessonForm.fileSize}
                    onChange={(e) =>
                      setLessonForm((prev) => ({ ...prev, fileSize: e.target.value }))
                    }
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLessonDialogOpen(false)}
                >
                  Annuler
                </Button>
                <Button type="submit" variant="primary" isLoading={lessonSaving}>
                  {editingLesson ? 'Mettre à jour' : 'Ajouter la leçon'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Support Dialog */}
        <Dialog open={supportDialogOpen} onOpenChange={setSupportDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Ajouter un support PDF</DialogTitle>
              <DialogDescription>
                Document téléchargeable mis à disposition des étudiants inscrits.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => void handleAddSupport(e)} className="flex flex-col gap-4">
              <Input
                label="Intitulé du support"
                placeholder="Ex. Grille d’évaluation ECOS cardiologie"
                required
                value={supportTitle}
                onChange={(e) => setSupportTitle(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Format"
                  value={supportFormat}
                  onChange={(e) => setSupportFormat(e.target.value)}
                />
                <Input
                  label="Taille"
                  value={supportSize}
                  onChange={(e) => setSupportSize(e.target.value)}
                />
              </div>
              <Textarea
                label="Description"
                value={supportDescription}
                onChange={(e) => setSupportDescription(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSupportDialogOpen(false)}
                >
                  Annuler
                </Button>
                <Button type="submit" variant="primary" isLoading={supportSaving}>
                  Ajouter
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  /* -------------------------------------------------------------------------- */
  /* Render: Courses List + Create/Edit Course Modal (Brief 38 & 39)            */
  /* -------------------------------------------------------------------------- */

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {feedback && <Alert variant="success">{feedback}</Alert>}

      {/* Toolbar: Search + Status Filter + Create CTA */}
      <Card variant="default" padding="sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="w-full md:w-[300px]">
            <Input
              placeholder="Rechercher un cours, spécialité..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Tous' },
                { id: 'published', label: 'Publiés' },
                { id: 'draft', label: 'Brouillons' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={[
                  'px-3 min-h-[36px] rounded-[var(--radius-sm)] text-xs font-semibold origami-transition cursor-pointer',
                  statusFilter === tab.id
                    ? 'bg-surface-secondary text-brand-navy border border-[var(--color-semantic-info-border)]'
                    : 'text-ink-secondary hover:bg-surface-canvas',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}

            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openCreateCourse}
            >
              Nouveau cours
            </Button>
          </div>
        </div>
      </Card>

      {/* Courses List */}
      {filteredCourses.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <BookOpen className="h-9 w-9 text-brand-azure mx-auto mb-3" strokeWidth={1.75} />
          <h2 className="text-lg font-bold text-ink-primary">
            {courses.length === 0
              ? 'Créez votre premier cours MedHQ'
              : 'Aucun cours ne correspond à votre filtre'}
          </h2>
          <p className="mt-1 text-sm text-ink-muted max-w-md mx-auto">
            Publiez un module théorique ou pratique avec ses leçons vidéo, articles, diaporamas et fiches de garde.
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openCreateCourse}
            >
              Créer un cours
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-[var(--space-4)]">
          {filteredCourses.map((course) => {
            const isPublished = (course.publishStatus ?? 'published') === 'published';
            return (
              <Card key={course.id} variant="default" padding="md">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <Badge variant={isPublished ? 'success' : 'warning'}>
                        {isPublished ? 'Publié' : 'Brouillon'}
                      </Badge>
                      <Badge
                        variant={course.courseType === 'practical' ? 'info' : 'neutral'}
                        icon={
                          course.courseType === 'practical' ? (
                            <Stethoscope className="h-3 w-3" />
                          ) : (
                            <BookOpen className="h-3 w-3" />
                          )
                        }
                      >
                        {course.courseType === 'practical' ? 'Pratique' : 'Théorique'}
                      </Badge>
                      <span className="text-xs text-ink-muted">
                        {course.academicModule} · {course.academicYear}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-ink-primary">{course.title}</h3>
                    <p className="mt-1 text-sm text-ink-secondary line-clamp-2">
                      {course.subtitle}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-ink-muted">
                      <span>
                        {course.modulesCount} module{course.modulesCount > 1 ? 's' : ''} ·{' '}
                        {course.lessonsCount} leçon{course.lessonsCount > 1 ? 's' : ''}
                      </span>
                      <span>{course.durationMinutes} min</span>
                      <span>{course.enrolledStudentsCount ?? 0} inscrits</span>
                      <span className="font-bold text-brand-navy">
                        {course.isFree ? 'Gratuit' : `${course.priceAmount} ${course.currency}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Layers className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedCourseId(course.id)}
                    >
                      Programme & Leçons
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => openEditCourse(course)}
                    >
                      Modifier infos
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleToggleCourseStatus(course)}
                    >
                      {isPublished ? 'Mettre en brouillon' : 'Publier'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[var(--color-semantic-danger-text)]"
                      aria-label={`Supprimer ${course.title}`}
                      onClick={() => void handleDeleteCourse(course)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Course Metadata Dialog (Brief 38 & 39) */}
      <Dialog open={courseDialogOpen} onOpenChange={setCourseDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCourse ? 'Modifier le cours' : 'Créer un nouveau cours'}
            </DialogTitle>
            <DialogDescription>
              Renseignez les métadonnées académiques, la tarification et les objectifs d’apprentissage.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSaveCourse(e)} className="flex flex-col gap-4">
            {courseError && <Alert variant="danger">{courseError}</Alert>}

            <Input
              label="Titre du cours"
              placeholder="Ex. Valvulopathies aortiques & Échocardiographie au lit du malade"
              required
              value={courseForm.title}
              onChange={(e) => setCourseForm((prev) => ({ ...prev, title: e.target.value }))}
            />

            <Input
              label="Sous-titre"
              placeholder="Ex. Savoir grader une sténose aortique et poser l’indication interventionnelle."
              required
              value={courseForm.subtitle}
              onChange={(e) =>
                setCourseForm((prev) => ({ ...prev, subtitle: e.target.value }))
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Spécialité"
                value={courseForm.specialty}
                onChange={(e) =>
                  setCourseForm((prev) => ({ ...prev, specialty: e.target.value }))
                }
                options={MEDICAL_SPECIALTIES.map((s) => ({ value: s, label: s }))}
              />
              <Input
                label="Module médical"
                placeholder="Ex. Appareil Cardiovasculaire"
                required
                value={courseForm.academicModule}
                onChange={(e) =>
                  setCourseForm((prev) => ({ ...prev, academicModule: e.target.value }))
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select
                label="Format"
                value={courseForm.courseType}
                onChange={(e) =>
                  setCourseForm((prev) => ({
                    ...prev,
                    courseType: e.target.value as CourseType,
                  }))
                }
                options={[
                  { value: 'practical', label: 'Pratique' },
                  { value: 'theoretical', label: 'Théorique' },
                ]}
              />
              <Select
                label="Année ciblée"
                value={courseForm.academicYear}
                onChange={(e) =>
                  setCourseForm((prev) => ({ ...prev, academicYear: e.target.value }))
                }
                options={ACADEMIC_LEVELS_STUDENT.map((y) => ({ value: y, label: y }))}
              />
              <Select
                label="Statut de publication"
                value={courseForm.publishStatus}
                onChange={(e) =>
                  setCourseForm((prev) => ({
                    ...prev,
                    publishStatus: e.target.value as PublicationStatus,
                  }))
                }
                options={[
                  { value: 'published', label: 'Publié' },
                  { value: 'draft', label: 'Brouillon' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <Select
                label="Illustration de couverture"
                value={courseForm.coverUrl}
                onChange={(e) =>
                  setCourseForm((prev) => ({ ...prev, coverUrl: e.target.value }))
                }
                options={COVER_PRESETS}
              />

              <div className="flex items-center gap-4">
                <Checkbox
                  label="Cours gratuit"
                  checked={courseForm.isFree}
                  onChange={(e) =>
                    setCourseForm((prev) => ({ ...prev, isFree: e.target.checked }))
                  }
                />
                {!courseForm.isFree && (
                  <Input
                    label="Prix (€)"
                    type="number"
                    min={5}
                    value={courseForm.priceAmount}
                    onChange={(e) =>
                      setCourseForm((prev) => ({ ...prev, priceAmount: e.target.value }))
                    }
                  />
                )}
              </div>
            </div>

            <Textarea
              label="Description détaillée"
              placeholder="Présentation complète du cours et des compétences visées..."
              value={courseForm.description}
              onChange={(e) =>
                setCourseForm((prev) => ({ ...prev, description: e.target.value }))
              }
            />

            <Textarea
              label="Objectifs pédagogiques (un objectif par ligne)"
              value={courseForm.objectivesText}
              onChange={(e) =>
                setCourseForm((prev) => ({ ...prev, objectivesText: e.target.value }))
              }
            />

            <Checkbox
              label="Autoriser les avis étudiants sur ce cours"
              checked={courseForm.reviewsEnabled}
              onChange={(e) =>
                setCourseForm((prev) => ({ ...prev, reviewsEnabled: e.target.checked }))
              }
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-line-subtle">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCourseDialogOpen(false)}
              >
                Annuler
              </Button>
              <Button type="submit" variant="primary" isLoading={courseSaving}>
                {editingCourse ? 'Enregistrer les modifications' : 'Créer le cours'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
