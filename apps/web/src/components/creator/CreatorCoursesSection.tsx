'use client';

import { useLocale } from 'next-intl';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from '@/i18n/navigation';
import { UPLOAD_RULES } from '@mhq/contracts';
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  ArrowUpIcon,
  BookOpenIcon,
  FileArrowDownIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  StackIcon,
  StethoscopeIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { LESSON_TYPE_LABELS, LessonTypeIcon } from '@/components/student/LessonTypeIcon';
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
  submitCreatorCourse,
  updateCourseModule,
  updateCreatorCourse,
  updateModuleLesson,
  uploadCourseCover,
  uploadCourseLessonFile,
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
import { USE_MOCKS } from '@/services/apiClient';
import {
  ACADEMIC_LEVELS_STUDENT,
  MEDICAL_SPECIALTIES,
} from '@/services/mocks/mockData';

const STRINGS = {
  fr: {
    backToCourses: 'Retour à mes cours',
    viewPublicPage: 'Voir la fiche publique',
    editInfo: 'Modifier les informations',
    addModule: 'Ajouter un module',
    modules: 'Modules',
    lessons: 'Leçons',
    duration: 'Durée',
    minutes: 'min',
    price: 'Tarif',
    structureTitle: 'Structure des modules et leçons',
    noModule: 'Aucun module créé',
    noModuleHint: 'Structurez votre cours en ajoutant un premier module thématique.',
    createModule1: 'Créer le Module 1',
    lessonSingular: 'leçon',
    lessonPlural: 'leçons',
    editModule: 'Éditer module',
    moduleEmpty: 'Ce module ne contient aucune leçon pour le moment.',
    addLesson: 'Ajouter une leçon',
    edit: 'Éditer',
    resourcesTitle: 'Supports téléchargeables du cours',
    resourcesHint: 'Fiches de garde, grilles ECOS et schémas annexes.',
    addResource: 'Ajouter un support',
    noResource: 'Aucun support attaché à ce cours pour l’instant.',
    moduleFormHint: 'Organisez votre progression pédagogique par chapitres cliniques.',
    cancel: 'Annuler',
    save: 'Enregistrer',
    lessonFormHint: 'Choisissez le format (Vidéo, Article, Diaporama ou Fiche PDF) et renseignez le contenu.',
    addPdfResource: 'Ajouter un support PDF',
    pdfResourceHint: 'Document téléchargeable mis à disposition des étudiants inscrits.',
    add: 'Ajouter',
    newCourse: 'Nouveau cours',
    newCourseHint: 'Publiez un module théorique ou pratique avec ses leçons vidéo, articles, diaporamas et fiches de garde.',
    createCourse: 'Créer un cours',
    moduleSingular: 'module',
    modulePlural: 'modules',
    registered: 'inscrits',
    programAndLessons: 'Programme & Leçons',
    editInfoShort: 'Modifier infos',
    courseFormHint: 'Renseignez les métadonnées académiques, la tarification et les objectifs d’apprentissage.',
  },
  ar: {
    backToCourses: 'العودة إلى دروسي',
    viewPublicPage: 'عرض الصفحة العامة',
    editInfo: 'تعديل المعلومات',
    addModule: 'إضافة وحدة',
    modules: 'الوحدات',
    lessons: 'الدروس',
    duration: 'المدة',
    minutes: 'د',
    price: 'السعر',
    structureTitle: 'هيكلة الوحدات والدروس',
    noModule: 'لم يتم إنشاء أي وحدة',
    noModuleHint: 'نظّم درسك بإضافة أول وحدة موضوعاتية.',
    createModule1: 'إنشاء الوحدة 1',
    lessonSingular: 'درس',
    lessonPlural: 'دروس',
    editModule: 'تعديل الوحدة',
    moduleEmpty: 'لا تحتوي هذه الوحدة على أي درس حاليًا.',
    addLesson: 'إضافة درس',
    edit: 'تعديل',
    resourcesTitle: 'موارد الدرس القابلة للتنزيل',
    resourcesHint: 'بطاقات المناوبة وشبكات ECOS والمخططات الملحقة.',
    addResource: 'إضافة مورد',
    noResource: 'لا يوجد أي مورد مرفق بهذا الدرس حاليًا.',
    moduleFormHint: 'نظّم تدرّجك البيداغوجي حسب فصول سريرية.',
    cancel: 'إلغاء',
    save: 'حفظ',
    lessonFormHint: 'اختر الصيغة (فيديو، مقال، عرض شرائح أو بطاقة PDF) واملأ المحتوى.',
    addPdfResource: 'إضافة مورد PDF',
    pdfResourceHint: 'وثيقة قابلة للتنزيل متاحة للطلاب المسجّلين.',
    add: 'إضافة',
    newCourse: 'درس جديد',
    newCourseHint: 'انشر وحدة نظرية أو تطبيقية مع دروسها بالفيديو ومقالاتها وعروضها وبطاقات المناوبة.',
    createCourse: 'إنشاء درس',
    moduleSingular: 'وحدة',
    modulePlural: 'وحدات',
    registered: 'مسجّلين',
    programAndLessons: 'البرنامج والدروس',
    editInfoShort: 'تعديل المعلومات',
    courseFormHint: 'املأ البيانات الأكاديمية والتسعير وأهداف التعلّم.',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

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
  academicModule: '',
  specialty: '',
  courseType: 'practical',
  academicYear: '',
  isFree: true,
  priceAmount: '',
  objectivesText: '',
  coverUrl: '',
  publishStatus: 'draft',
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
  durationMinutes: '',
  summary: '',
  chaptersText: '',
  articleHeading: '',
  articleBody: '',
  articlePearl: '',
  slideTitle: '',
  slidePointsText: '',
  slideNote: '',
  fileName: '',
  fileFormat: '',
  fileSize: '',
  fileHighlightsText: '',
};

const SUBMIT_FOR_REVIEW_LABEL = 'Soumettre pour validation';
const LIVE_COURSE_DRAFT_NOTICE =
  'Les nouveaux cours seront créés en brouillon. Vous pourrez les soumettre après avoir ajouté leurs leçons et fichiers.';

export const CreatorCoursesSection: React.FC<CreatorCoursesSectionProps> = ({
  courses,
  teacher,
  onCoursesChange,
}) => {
  const ui = useUi();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'published' | 'draft' | 'pending_review'
  >('all');

  // Curriculum Studio selected course ID
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  // Course Create / Edit Modal
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState<CourseFormState>(EMPTY_COURSE_FORM);
  const [coverFile, setCoverFile] = useState<File | null>(null);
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
  const [lessonFile, setLessonFile] = useState<File | null>(null);
  const [lessonSaving, setLessonSaving] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);

  // Support Modal
  const [supportDialogOpen, setSupportDialogOpen] = useState(false);
  const [supportTitle, setSupportTitle] = useState('');
  const [supportFormat, setSupportFormat] = useState('PDF · 4 pages');
  const [supportSize, setSupportSize] = useState('1,1 Mo');
  const [supportDescription, setSupportDescription] = useState('');
  const [supportSaving, setSupportSaving] = useState(false);

  // Action feedback
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  // Handle ?new=1 or ?edit=<id> shortcuts coming from the student interface.
  // State is adjusted during render when the shortcut changes (no setState in an
  // effect); the effect below only clears the query string.
  const shortcutNew = searchParams.get('new');
  const shortcutEditId = searchParams.get('edit');
  const shortcutKey =
    shortcutNew === '1' ? 'new' : shortcutEditId ? `edit:${shortcutEditId}` : null;
  const [handledShortcutKey, setHandledShortcutKey] = useState<string | null>(null);
  if (shortcutKey !== handledShortcutKey) {
    setHandledShortcutKey(shortcutKey);
    if (shortcutNew === '1') {
      setEditingCourse(null);
      setCoverFile(null);
      setCourseForm({
        ...EMPTY_COURSE_FORM,
        specialty: teacher.specialty || '',
      });
      setCourseDialogOpen(true);
    } else if (shortcutEditId) {
      const target = courses.find((c) => c.id === shortcutEditId);
      if (target) {
        setSelectedCourseId(target.id);
      }
    }
  }

  useEffect(() => {
    if (shortcutKey) {
      setSearchParams({}, { replace: true });
    }
  }, [shortcutKey, setSearchParams]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      const st = c.publishStatus ?? 'published';
      if (
        statusFilter === 'draft' &&
        st !== 'draft' &&
        st !== 'refused'
      ) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'draft' &&
        st !== statusFilter
      ) return false;
      if (!q) return true;
      return `${c.title} ${c.specialty} ${c.academicModule} ${c.academicYear}`
        .toLowerCase()
        .includes(q);
    });
  }, [courses, search, statusFilter]);

  const replaceCourseInList = (updated: Course) => {
    onCoursesChange(
      courses.map((course) =>
        course.id === updated.id
          ? {
              ...course,
              ...updated,
              teacherId: updated.teacherId || course.teacherId,
              teacherName: updated.teacherName || course.teacherName,
            }
          : course
      )
    );
  };

  const openCreateCourse = () => {
    setEditingCourse(null);
    setCoverFile(null);
    setCourseError(null);
    setCourseForm({
      ...EMPTY_COURSE_FORM,
      specialty: teacher.specialty || '',
    });
    setCourseDialogOpen(true);
  };

  const openEditCourse = (course: Course) => {
    setEditingCourse(course);
    setCoverFile(null);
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
      coverUrl: course.coverUrl || '',
      publishStatus: course.publishStatus === 'published' ? 'published' : 'draft',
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
    if (!courseForm.specialty || !courseForm.academicModule.trim()) {
      setCourseError('Choisissez une spécialité et renseignez le module médical.');
      return;
    }
    if (courseForm.courseType === 'practical' && !courseForm.academicYear) {
      setCourseError('Choisissez l’année ciblée pour ce cours pratique.');
      return;
    }
    if (!courseForm.isFree && Number(courseForm.priceAmount) <= 0) {
      setCourseError('Indiquez un tarif valide pour ce cours payant.');
      return;
    }

    setCourseSaving(true);
    setCourseError(null);
    let createdCourse: Course | null = null;
    try {
      const uploadedCoverUrl =
        editingCourse && coverFile
          ? await uploadCourseCover(coverFile, editingCourse.id)
          : undefined;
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
        coverUrl: uploadedCoverUrl ?? courseForm.coverUrl,
        publishStatus: courseForm.publishStatus,
        reviewsEnabled: courseForm.reviewsEnabled,
      };

      let savedCourse: Course;
      if (editingCourse) {
        savedCourse = await updateCreatorCourse(editingCourse.id, payload);
      } else {
        savedCourse = await createCreatorCourse(payload, teacher);
        createdCourse = savedCourse;
        if (coverFile) {
          const coverUrl = await uploadCourseCover(coverFile, savedCourse.id);
          savedCourse = await updateCreatorCourse(savedCourse.id, { coverUrl });
        }
      }

      if (editingCourse) {
        replaceCourseInList(savedCourse);
        setFeedback(`Cours « ${savedCourse.title} » mis à jour.`);
      } else {
        onCoursesChange([savedCourse, ...courses]);
        setSelectedCourseId(savedCourse.id);
        setFeedback(`Cours « ${savedCourse.title} » créé. Ajoutez maintenant vos modules et leçons.`);
      }
      setCourseDialogOpen(false);
      setCoverFile(null);
    } catch (err) {
      if (createdCourse) {
        setEditingCourse(createdCourse);
        onCoursesChange([createdCourse, ...courses]);
      }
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
    setActionError(null);
    try {
      if (!USE_MOCKS) {
        if (course.publishStatus !== 'draft' && course.publishStatus !== 'refused') return;
        const submitted = await submitCreatorCourse(course.id);
        replaceCourseInList(submitted);
        setFeedback(`« ${submitted.title} » a été envoyé pour validation.`);
        return;
      }
      const nextStatus: PublicationStatus =
        (course.publishStatus ?? 'published') === 'published' ? 'draft' : 'published';
      const updated = await updateCreatorCourse(course.id, { publishStatus: nextStatus });
      replaceCourseInList(updated);
      setFeedback(
        nextStatus === 'published'
          ? `« ${updated.title} » est désormais publié dans le catalogue.`
          : `« ${updated.title} » a été passé en brouillon.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Impossible de modifier le statut du cours.'
      );
    }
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
    setLessonFile(null);
    setLessonError(null);
    setLessonForm(EMPTY_LESSON_FORM);
    setLessonDialogOpen(true);
  };

  const openEditLesson = (moduleId: string, lesson: Lesson) => {
    setTargetModuleId(moduleId);
    setEditingLesson(lesson);
    setLessonFile(null);
    setLessonError(null);
    setLessonForm({
      title: lesson.title,
      type: lesson.type,
      durationMinutes: String(lesson.durationMinutes),
      summary: lesson.summary,
      chaptersText: (lesson.videoChapters || [])
        .map((c) => `${c.time} | ${c.title}`)
        .join('\n'),
      articleHeading: lesson.articleSections?.[0]?.heading || '',
      articleBody: (lesson.articleSections?.[0]?.paragraphs || []).join('\n\n'),
      articlePearl: lesson.articleSections?.[0]?.clinicalPearl || '',
      slideTitle: lesson.slides?.[0]?.title || '',
      slidePointsText: (lesson.slides?.[0]?.points || []).join('\n'),
      slideNote: lesson.slides?.[0]?.note || '',
      fileName: lesson.fileMeta?.name || '',
      fileFormat: lesson.fileMeta?.format || '',
      fileSize: lesson.fileMeta?.sizeLabel || '',
      fileHighlightsText: (lesson.fileMeta?.highlights || []).join('\n'),
    });
    setLessonDialogOpen(true);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !targetModuleId) return;
    if (lessonForm.title.trim().length < 3) {
      setLessonError('Le titre de la leçon doit contenir au moins 3 caractères.');
      return;
    }
    if (!lessonForm.summary.trim()) {
      setLessonError('Ajoutez un résumé rédigé par l’enseignant.');
      return;
    }
    if (!Number.isFinite(Number(lessonForm.durationMinutes)) || Number(lessonForm.durationMinutes) <= 0) {
      setLessonError('Indiquez une durée en minutes.');
      return;
    }
    if (lessonForm.type === 'article' && !lessonForm.articleBody.trim()) {
      setLessonError('Ajoutez le contenu de l’article.');
      return;
    }
    setLessonSaving(true);
    setLessonError(null);
    try {
      const duration = Number(lessonForm.durationMinutes);
      const payload: LessonUpsertPayload = {
        title: lessonForm.title,
        type: lessonForm.type,
        durationMinutes: duration,
        summary: lessonForm.summary.trim(),
      };

      if (
        !USE_MOCKS &&
        (lessonForm.type === 'video' || lessonForm.type === 'slides' || lessonForm.type === 'file')
      ) {
        const fileKey = lessonFile
          ? await uploadCourseLessonFile(lessonFile, selectedCourse.id, lessonForm.type)
          : editingLesson?.fileKey;
        if (!fileKey) {
          throw new Error(
            lessonForm.type === 'video'
              ? 'Ajoutez une vidéo MP4 avant d’enregistrer.'
              : 'Ajoutez un fichier PDF avant d’enregistrer.'
          );
        }
        payload.fileKey = fileKey;
      }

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
            heading: lessonForm.articleHeading.trim() || lessonForm.title.trim(),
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
            title: lessonForm.slideTitle.trim() || lessonForm.title.trim(),
            points: lessonForm.slidePointsText
              .split('\n')
              .map((p) => p.trim())
              .filter(Boolean),
            note: lessonForm.slideNote.trim() || undefined,
          },
        ];
      } else if (lessonForm.type === 'file') {
        payload.fileMeta = {
          name: lessonForm.fileName.trim() || lessonFile?.name || lessonForm.title.trim(),
          format: lessonForm.fileFormat.trim() || (lessonFile?.type === 'application/pdf' ? 'PDF' : ''),
          sizeLabel: lessonForm.fileSize.trim() || (lessonFile ? `${Math.ceil(lessonFile.size / 1024)} Ko` : ''),
          previewSummary: lessonForm.summary.trim(),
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
      setLessonFile(null);
      setFeedback(editingLesson ? 'Leçon mise à jour.' : 'Leçon ajoutée au module.');
    } catch (err) {
      setLessonError(
        err instanceof Error ? err.message : 'Erreur lors de l’enregistrement de la leçon.'
      );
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
        {actionError && <Alert variant="danger">{actionError}</Alert>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeftIcon className="h-4 w-4" />}
            onClick={() => setSelectedCourseId(null)}
          >
            {ui.backToCourses}
          </Button>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={`/courses/${selectedCourse.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-azure hover:underline px-2 py-1"
            >
              <ArrowSquareOutIcon className="h-3.5 w-3.5" />
              <span>{ui.viewPublicPage}</span>
            </Link>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<PencilSimpleIcon className="h-4 w-4" />}
              onClick={() => openEditCourse(selectedCourse)}
            >
              {ui.editInfo}
            </Button>
            {!USE_MOCKS &&
              (selectedCourse.publishStatus === 'draft' ||
                selectedCourse.publishStatus === 'refused') && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleToggleCourseStatus(selectedCourse)}
                >
                  {SUBMIT_FOR_REVIEW_LABEL}
                </Button>
              )}
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={openAddModule}
            >
              {ui.addModule}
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
                    selectedCourse.publishStatus === 'published'
                      ? 'success'
                      : selectedCourse.publishStatus === 'pending_review'
                        ? 'info'
                        : selectedCourse.publishStatus === 'refused'
                          ? 'danger'
                          : 'warning'
                  }
                >
                  {selectedCourse.publishStatus === 'published'
                    ? 'Publié'
                    : selectedCourse.publishStatus === 'pending_review'
                      ? 'En révision'
                      : selectedCourse.publishStatus === 'refused'
                        ? 'Refusé'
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
                <p className="text-ink-muted">{ui.modules}</p>
                <p className="text-lg font-bold text-brand-navy">
                  {selectedCourse.modulesCount}
                </p>
              </div>
              <div>
                <p className="text-ink-muted">{ui.lessons}</p>
                <p className="text-lg font-bold text-brand-navy">
                  {selectedCourse.lessonsCount}
                </p>
              </div>
              <div>
                <p className="text-ink-muted">{ui.duration}</p>
                <p className="text-lg font-bold text-brand-navy">
                  {selectedCourse.durationMinutes} {ui.minutes}
                </p>
              </div>
              <div>
                <p className="text-ink-muted">{ui.price}</p>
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
              {ui.structureTitle}
            </h3>
          </div>

          {selectedCourse.modules.length === 0 ? (
            <Card variant="layered" padding="lg" className="text-center">
              <StackIcon className="h-8 w-8 text-brand-azure mx-auto mb-2" />
              <p className="text-base font-bold text-ink-primary">{ui.noModule}</p>
              <p className="mt-1 text-sm text-ink-muted">
                {ui.noModuleHint}
              </p>
              <Button
                variant="primary"
                size="sm"
                className="mt-4"
                leftIcon={<PlusIcon className="h-4 w-4" />}
                onClick={openAddModule}
              >
                {ui.createModule1}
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
                          {mod.lessons.length} {mod.lessons.length > 1 ? ui.lessonPlural : ui.lessonSingular} ·{' '}
                          {mod.durationMinutes} {ui.minutes}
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
                          <ArrowUpIcon className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="!min-h-[32px] !px-2"
                          aria-label="Descendre le module"
                          disabled={mIdx === selectedCourse.modules.length - 1}
                          onClick={() => void handleReorderModule(mod.id, 'down')}
                        >
                          <ArrowDownIcon className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="!min-h-[32px] !px-2.5 text-xs"
                          leftIcon={<PencilSimpleIcon className="h-3 w-3" />}
                          onClick={() => openEditModule(mod)}
                        >
                          {ui.editModule}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          className="!min-h-[32px] !px-2.5 text-xs"
                          onClick={() => void handleDeleteModule(mod.id)}
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Lessons List */}
                    {mod.lessons.length === 0 ? (
                      <div className="p-[var(--space-5)] text-center">
                        <p className="text-xs text-ink-muted mb-3">
                          {ui.moduleEmpty}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<PlusIcon className="h-3.5 w-3.5" />}
                          onClick={() => openAddLesson(mod.id)}
                        >
                          {ui.addLesson}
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
                                  {LESSON_TYPE_LABELS[lesson.type]} · {lesson.durationMinutes} {ui.minutes}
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
                                <ArrowUpIcon className="h-3.5 w-3.5" />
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
                                <ArrowDownIcon className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="!min-h-[32px] !px-2.5 text-xs"
                                leftIcon={<PencilSimpleIcon className="h-3 w-3" />}
                                onClick={() => openEditLesson(mod.id, lesson)}
                              >
                                {ui.edit}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="!min-h-[32px] !px-2 text-[var(--color-semantic-danger-text)]"
                                aria-label="Supprimer la leçon"
                                onClick={() => void handleDeleteLesson(mod.id, lesson.id)}
                              >
                                <TrashIcon className="h-3.5 w-3.5" />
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
                        leftIcon={<PlusIcon className="h-3.5 w-3.5" />}
                        onClick={() => openAddLesson(mod.id)}
                      >
                        {ui.addLesson}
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
                {ui.resourcesTitle}
              </h3>
              <p className="text-xs text-ink-muted">
                {ui.resourcesHint}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={() => setSupportDialogOpen(true)}
            >
              {ui.addResource}
            </Button>
          </div>

          {selectedCourse.supports.length === 0 ? (
            <p className="text-sm text-ink-muted">
              {ui.noResource}
            </p>
          ) : (
            <ul className="divide-y divide-line-subtle">
              {selectedCourse.supports.map((sup) => (
                <li
                  key={sup.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <FileArrowDownIcon className="h-4 w-4 text-brand-azure shrink-0 mt-0.5" />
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
                    <TrashIcon className="h-3.5 w-3.5" />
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
                {ui.moduleFormHint}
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
                  {ui.cancel}
                </Button>
                <Button type="submit" variant="primary" isLoading={moduleSaving}>
                  {ui.save}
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
                {ui.lessonFormHint}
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
                  disabled={!USE_MOCKS && Boolean(editingLesson)}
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
                  required
                  value={lessonForm.durationMinutes}
                  onChange={(e) =>
                    setLessonForm((prev) => ({ ...prev, durationMinutes: e.target.value }))
                  }
                />
              </div>

              <Textarea
                label="Résumé affiché aux étudiants"
                placeholder="Ce que l’étudiant va maîtriser dans cette leçon..."
                required
                value={lessonForm.summary}
                onChange={(e) =>
                  setLessonForm((prev) => ({ ...prev, summary: e.target.value }))
                }
              />

              {lessonError && <Alert variant="danger">{lessonError}</Alert>}

              {!USE_MOCKS &&
                (lessonForm.type === 'video' ||
                  lessonForm.type === 'slides' ||
                  lessonForm.type === 'file') && (
                  <label className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-line-subtle bg-surface-secondary p-3 text-sm">
                    <span className="font-semibold text-ink-primary">
                      {lessonForm.type === 'video' ? 'Vidéo MP4' : 'Fichier PDF'}
                    </span>
                    <input
                      type="file"
                      accept={
                        lessonForm.type === 'video' ? 'video/mp4' : 'application/pdf'
                      }
                      onChange={(event) => {
                        setLessonError(null);
                        setLessonFile(event.target.files?.[0] ?? null);
                      }}
                      className="block w-full text-xs text-ink-secondary file:mr-3 file:rounded-md file:border-0 file:bg-brand-navy file:px-3 file:py-2 file:font-semibold file:text-white"
                    />
                    <span className="text-xs text-ink-muted">
                      {lessonFile?.name ||
                        (editingLesson?.fileKey
                          ? 'Un fichier est déjà associé. Choisissez-en un nouveau pour le remplacer.'
                          : lessonForm.type === 'video'
                            ? `MP4 · ${UPLOAD_RULES.lesson_video.maxBytes / (1024 * 1024)} Mo maximum`
                            : `PDF · ${UPLOAD_RULES[lessonForm.type === 'slides' ? 'lesson_file_slides' : 'lesson_file'].maxBytes / (1024 * 1024)} Mo maximum`)}
                    </span>
                  </label>
                )}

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
                  {ui.cancel}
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
              <DialogTitle>{ui.addPdfResource}</DialogTitle>
              <DialogDescription>
                {ui.pdfResourceHint}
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
                  {ui.cancel}
                </Button>
                <Button type="submit" variant="primary" isLoading={supportSaving}>
                  {ui.add}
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
      {actionError && <Alert variant="danger">{actionError}</Alert>}

      {/* Toolbar: Search + Status Filter + Create CTA */}
      <Card variant="frosted" padding="sm">
        <FilterBar
          navLabel="Filtres des cours"
          search={
            <Input
              placeholder="Rechercher un cours, spécialité..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
              aria-label="Rechercher un cours"
            />
          }
          rightSlot={
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={openCreateCourse}
            >
              {ui.newCourse}
            </Button>
          }
        >
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'published', label: 'Publiés' },
              { id: 'draft', label: 'Brouillons' },
              { id: 'pending_review', label: 'En révision' },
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

      {/* Courses List */}
      {filteredCourses.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <BookOpenIcon className="h-9 w-9 text-brand-azure mx-auto mb-3" />
          <h2 className="text-lg font-bold text-ink-primary">
            {courses.length === 0
              ? 'Créez votre premier cours MedHQ'
              : 'Aucun cours ne correspond à votre filtre'}
          </h2>
          <p className="mt-1 text-sm text-ink-muted max-w-md mx-auto">
            {ui.newCourseHint}
          </p>
          <div className="mt-4">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={openCreateCourse}
            >
              {ui.createCourse}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-[var(--space-4)]">
          {filteredCourses.map((course) => {
            const isPublished = (course.publishStatus ?? 'published') === 'published';
            const courseStatus = course.publishStatus ?? 'published';
            const statusLabel =
              courseStatus === 'published'
                ? 'Publié'
                : courseStatus === 'pending_review'
                  ? 'En révision'
                  : courseStatus === 'refused'
                    ? 'Refusé'
                    : 'Brouillon';
            return (
              <Card key={course.id} variant="default" padding="md">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <Badge
                        variant={
                          isPublished
                            ? 'success'
                            : courseStatus === 'pending_review'
                              ? 'info'
                              : 'warning'
                        }
                      >
                        {statusLabel}
                      </Badge>
                      <Badge
                        variant={course.courseType === 'practical' ? 'info' : 'neutral'}
                        icon={
                          course.courseType === 'practical' ? (
                            <StethoscopeIcon className="h-3 w-3" />
                          ) : (
                            <BookOpenIcon className="h-3 w-3" />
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
                        {course.modulesCount} {course.modulesCount > 1 ? ui.modulePlural : ui.moduleSingular} ·{' '}
                        {course.lessonsCount} {course.lessonsCount > 1 ? ui.lessonPlural : ui.lessonSingular}
                      </span>
                      <span>{course.durationMinutes} {ui.minutes}</span>
                      <span>{course.enrolledStudentsCount ?? 0} {ui.registered}</span>
                      <span className="font-bold text-brand-navy">
                        {course.isFree ? 'Gratuit' : `${course.priceAmount} ${course.currency}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<StackIcon className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedCourseId(course.id)}
                    >
                      {ui.programAndLessons}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<PencilSimpleIcon className="h-3.5 w-3.5" />}
                      onClick={() => openEditCourse(course)}
                    >
                      {ui.editInfoShort}
                    </Button>
                    {(USE_MOCKS || courseStatus === 'draft' || courseStatus === 'refused') && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleToggleCourseStatus(course)}
                      >
                        {USE_MOCKS
                          ? isPublished
                            ? 'Mettre en brouillon'
                            : 'Publier'
                          : 'Soumettre pour validation'}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[var(--color-semantic-danger-text)]"
                      aria-label={`Supprimer ${course.title}`}
                      onClick={() => void handleDeleteCourse(course)}
                    >
                      <TrashIcon className="h-4 w-4" />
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
              {ui.courseFormHint}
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
                options={[
                  { value: '', label: 'Choisir une spécialité' },
                  ...MEDICAL_SPECIALTIES.map((s) => ({ value: s, label: s })),
                ]}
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
                options={[
                  { value: '', label: 'Choisir une année' },
                  ...ACADEMIC_LEVELS_STUDENT.map((y) => ({ value: y, label: y })),
                ]}
              />
              {USE_MOCKS ? (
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
              ) : (
                <p className="self-end text-xs text-ink-muted">
                  {LIVE_COURSE_DRAFT_NOTICE}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <Select
                label="Illustration de couverture"
                value={
                  COVER_PRESETS.some((preset) => preset.value === courseForm.coverUrl)
                    ? courseForm.coverUrl
                    : courseForm.coverUrl
                      ? 'uploaded-cover'
                      : ''
                }
                onChange={(e) => {
                  if (e.target.value !== 'uploaded-cover') {
                    setCoverFile(null);
                    setCourseForm((prev) => ({ ...prev, coverUrl: e.target.value }));
                  }
                }}
                options={[
                  { value: '', label: 'Aucune couverture' },
                  { value: 'uploaded-cover', label: 'Couverture importée' },
                  ...(USE_MOCKS ? COVER_PRESETS : []),
                ]}
              />

              <Input
                key={coverFile?.name ?? 'empty-cover'}
                label="Importer une couverture"
                type="file"
                accept={Object.keys(UPLOAD_RULES.cover.contentTypes).join(',')}
                helperText={
                  coverFile?.name ||
                  `JPEG, PNG ou WebP · ${UPLOAD_RULES.cover.maxBytes / (1024 * 1024)} Mo maximum`
                }
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  if (!file) {
                    setCoverFile(null);
                    return;
                  }
                  if (!Object.hasOwn(UPLOAD_RULES.cover.contentTypes, file.type)) {
                    setCoverFile(null);
                    setCourseError('Choisissez une image JPEG, PNG ou WebP.');
                    event.target.value = '';
                    return;
                  }
                  if (file.size === 0 || file.size > UPLOAD_RULES.cover.maxBytes) {
                    setCoverFile(null);
                    setCourseError('La couverture doit peser 2 Mo maximum.');
                    event.target.value = '';
                    return;
                  }
                  setCourseError(null);
                  setCoverFile(file);
                }}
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
              placeholder="Ajoutez les objectifs réellement couverts par ce cours."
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
                {ui.cancel}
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
