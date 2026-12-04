'use client';

import { useLocale } from 'next-intl';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from '@/i18n/navigation';
import {
  ArrowSquareOutIcon,
  CheckCircleIcon,
  ClockIcon,
  DownloadSimpleIcon,
  ExamIcon,
  FileArrowUpIcon,
  FileTextIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  TimerIcon,
  TrashIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import {
  Alert,
  Badge,
  Button,
  Card,
  FilterBar,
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
  createCreatorQuiz,
  deleteCreatorQuiz,
  updateCreatorQuiz,
  type Course,
  type Quiz,
  type QuizUpsertPayload,
  type TeacherIdentity,
} from '@/lib/api';
import {
  ACADEMIC_LEVELS_STUDENT,
  MEDICAL_SPECIALTIES,
} from '@/services/mocks/mockData';

const STRINGS = {
  fr: {
    uploadQuiz: 'Téléverser un QCM',
    createQuiz: 'Créer un QCM',
    noQuiz: 'Aucune série QCM',
    noQuizHint: 'Rédigez ou téléversez des cas cliniques progressifs et fixez le chronomètre de l\'épreuve.',
    uploadQuizFile: 'Téléverser un fichier QCM',
    createQuizSeries: 'Créer une série QCM',
    questionsPlural: 'questions',
    minTimed: 'min chronométré',
    testAsStudent: 'Tester en mode étudiant',
    editAndTimer: 'Éditer & Chronomètre',
    editorHint: 'Paramétrez les détails de la série, définissez le chronomètre de l\'examen, puis rédigez vos questions cliniques.',
    examTimer: 'Chronomètre de l\'examen (en minutes)',
    realCountdown: 'Compte à rebours réel',
    minutes: 'min',
    timerHint: 'L\'étudiant dispose de ce temps imparti dès qu\'il clique sur « Commencer le QCM ». À 00:00, l\'épreuve est soumise automatiquement.',
    questionsCountOpen: 'Questions (',
    parenClose: ')',
    addQuestion: 'Ajouter une question',
    question: 'Question',
    remove: 'Retirer',
    cancel: 'Annuler',
    uploadQuizSeries: 'Téléverser une série QCM',
    uploadHint: 'Importez un fichier de questions (JSON ou CSV) et configurez le chronomètre de l\'examen avant publication.',
    acceptedFormats: 'Formats acceptés : .json (recommandé) ou .csv avec colonnes stem, optionA, optionB, etc.',
    downloadJsonTemplate: 'Télécharger modèle JSON',
    detectedValidSingular: 'question détectée et valide',
    detectedValidPlural: 'questions détectées et valides',
    uploadedTimer: 'Chronomètre de l\'épreuve téléversée (en minutes)',
    uploadedTimerHint: 'Ce chronomètre s\'activera dès que l\'étudiant cliquera sur « Commencer le QCM » et soumettra l\'épreuve à zéro.',
  },
  ar: {
    uploadQuiz: 'رفع اختبار',
    createQuiz: 'إنشاء اختبار',
    noQuiz: 'لا توجد سلسلة اختبارات',
    noQuizHint: 'اكتب أو ارفع حالات سريرية متدرّجة وحدّد مؤقّت الامتحان.',
    uploadQuizFile: 'رفع ملف اختبار',
    createQuizSeries: 'إنشاء سلسلة اختبارات',
    questionsPlural: 'أسئلة',
    minTimed: 'د محسوبة',
    testAsStudent: 'التجربة بوضع الطالب',
    editAndTimer: 'التعديل والمؤقّت',
    editorHint: 'اضبط تفاصيل السلسلة وحدّد مؤقّت الامتحان ثم اكتب أسئلتك السريرية.',
    examTimer: 'مؤقّت الامتحان (بالدقائق)',
    realCountdown: 'عدّ تنازلي فعلي',
    minutes: 'د',
    timerHint: 'يملك الطالب هذا الوقت المحدّد بمجرد نقره على « بدء الاختبار ». عند 00:00 يُرسَل الامتحان تلقائيًا.',
    questionsCountOpen: 'الأسئلة (',
    parenClose: ')',
    addQuestion: 'إضافة سؤال',
    question: 'السؤال',
    remove: 'إزالة',
    cancel: 'إلغاء',
    uploadQuizSeries: 'رفع سلسلة اختبارات',
    uploadHint: 'استورد ملف أسئلة (JSON أو CSV) واضبط مؤقّت الامتحان قبل النشر.',
    acceptedFormats: 'الصيغ المقبولة: ‎.json (موصى بها) أو ‎.csv مع الأعمدة stem وoptionA وoptionB إلخ.',
    downloadJsonTemplate: 'تنزيل نموذج JSON',
    detectedValidSingular: 'سؤال مكتشف وصالح',
    detectedValidPlural: 'أسئلة مكتشفة وصالحة',
    uploadedTimer: 'مؤقّت الامتحان المرفوع (بالدقائق)',
    uploadedTimerHint: 'سيتفعّل هذا المؤقّت بمجرد نقر الطالب على « بدء الاختبار » وسيُرسل الامتحان عند الصفر.',
  },
} as const;

function useUi() {
  return STRINGS[useLocale() === 'ar' ? 'ar' : 'fr'];
}

export interface CreatorQuizzesSectionProps {
  quizzes: Quiz[];
  courses: Course[];
  teacher: TeacherIdentity;
  onQuizzesChange: (quizzes: Quiz[]) => void;
}

interface EditableQuestionDraft {
  id?: string;
  clinicalContext: string;
  stem: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOptionId: 'a' | 'b' | 'c' | 'd';
  explanation: string;
}

interface ParsedUploadedQuestion {
  stem: string;
  clinicalContext?: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: 'a' | 'b' | 'c' | 'd';
  explanation: string;
}

/** Shape of one question in an uploaded JSON file; every field is untrusted input. */
interface RawUploadedQuestion {
  stem?: unknown;
  question?: unknown;
  title?: unknown;
  clinicalContext?: unknown;
  context?: unknown;
  options?: unknown;
  optionA?: unknown;
  optionB?: unknown;
  optionC?: unknown;
  optionD?: unknown;
  correctOptionId?: unknown;
  correctOption?: unknown;
  answer?: unknown;
  correctAnswer?: unknown;
  explanation?: unknown;
  correction?: unknown;
}

const TIMER_PRESETS = [5, 10, 15, 20, 30, 45, 60];

const createEmptyQuestion = (): EditableQuestionDraft => ({
  clinicalContext: '',
  stem: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOptionId: 'a',
  explanation: '',
});

function parseQcmFile(
  content: string,
  fileName: string
): {
  title?: string;
  timeLimitMinutes?: number;
  questions: ParsedUploadedQuestion[];
} {
  const isJson = fileName.endsWith('.json') || content.trim().startsWith('{') || content.trim().startsWith('[');

  if (isJson) {
    try {
      const data = JSON.parse(content);
      const rawQuestions = Array.isArray(data) ? data : (Array.isArray(data.questions) ? data.questions : []);
      const questions: ParsedUploadedQuestion[] = rawQuestions.map((q: RawUploadedQuestion) => {
        const stem = String(q.stem || q.question || q.title || '').trim();
        const clinicalContext = q.clinicalContext || q.context || undefined;
        let optionTexts: string[] = [];

        if (Array.isArray(q.options)) {
          optionTexts = q.options.map((opt: unknown) =>
            typeof opt === 'string' ? opt : String((opt as { text?: unknown } | null | undefined)?.text || '')
          );
        } else {
          if (q.optionA) optionTexts.push(String(q.optionA));
          if (q.optionB) optionTexts.push(String(q.optionB));
          if (q.optionC) optionTexts.push(String(q.optionC));
          if (q.optionD) optionTexts.push(String(q.optionD));
        }

        const options = optionTexts.slice(0, 4).map((text, idx) => ({
          id: ['a', 'b', 'c', 'd'][idx],
          text: text.trim(),
        }));

        let correctOptionId: 'a' | 'b' | 'c' | 'd' = 'a';
        const rawAns = q.correctOptionId || q.correctOption || q.answer || q.correctAnswer;
        if (typeof rawAns === 'number' && rawAns >= 0 && rawAns < options.length) {
          correctOptionId = ['a', 'b', 'c', 'd'][rawAns] as 'a' | 'b' | 'c' | 'd';
        } else if (typeof rawAns === 'string') {
          const lower = rawAns.trim().toLowerCase();
          if (['a', 'b', 'c', 'd'].includes(lower)) {
            correctOptionId = lower as 'a' | 'b' | 'c' | 'd';
          } else {
            const matchIdx = options.findIndex((o) => o.text.toLowerCase() === lower);
            if (matchIdx !== -1) {
              correctOptionId = ['a', 'b', 'c', 'd'][matchIdx] as 'a' | 'b' | 'c' | 'd';
            }
          }
        }

        return {
          stem,
          clinicalContext: clinicalContext ? String(clinicalContext).trim() : undefined,
          options,
          correctOptionId,
          explanation: String(q.explanation || q.correction || 'Référez-vous au cours associé pour le détail physiopathologique.').trim(),
        };
      }).filter((q: ParsedUploadedQuestion) => q.stem.length >= 3 && q.options.length >= 2);

      return {
        title: typeof data.title === 'string' ? data.title : undefined,
        timeLimitMinutes: typeof data.timeLimitMinutes === 'number' ? data.timeLimitMinutes : (typeof data.estimatedMinutes === 'number' ? data.estimatedMinutes : undefined),
        questions,
      };
    } catch {
      return { questions: [] };
    }
  }

  // Fallback CSV parsing
  const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return { questions: [] };

  const delimiter = lines[0].includes(';') ? ';' : ',';
  const parseRow = (line: string): string[] => {
    const parts: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === delimiter && !inQuotes) {
        parts.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    parts.push(current.trim());
    return parts;
  };

  const headers = parseRow(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const stemIdx = headers.findIndex((h) => h.includes('stem') || h.includes('question') || h.includes('enonce'));
  const optAIdx = headers.findIndex((h) => h === 'optiona' || h === 'a');
  const optBIdx = headers.findIndex((h) => h === 'optionb' || h === 'b');
  const optCIdx = headers.findIndex((h) => h === 'optionc' || h === 'c');
  const optDIdx = headers.findIndex((h) => h === 'optiond' || h === 'd');
  const correctIdx = headers.findIndex((h) => h.includes('correct') || h.includes('reponse') || h.includes('answer'));
  const explIdx = headers.findIndex((h) => h.includes('explan') || h.includes('justif') || h.includes('correct'));
  const contextIdx = headers.findIndex((h) => h.includes('context') || h.includes('vignette') || h.includes('clinique'));

  const questions: ParsedUploadedQuestion[] = [];
  for (let i = 1; i < lines.length; i++) {
    const row = parseRow(lines[i]);
    const stem = stemIdx !== -1 ? row[stemIdx] : row[0];
    const optA = optAIdx !== -1 ? row[optAIdx] : row[1];
    const optB = optBIdx !== -1 ? row[optBIdx] : row[2];
    const optC = optCIdx !== -1 ? row[optCIdx] : row[3];
    const optD = optDIdx !== -1 ? row[optDIdx] : row[4];
    const rawCorrect = correctIdx !== -1 ? row[correctIdx] : 'a';
    const explanation = explIdx !== -1 ? row[explIdx] : '';
    const clinicalContext = contextIdx !== -1 ? row[contextIdx] : undefined;

    if (!stem || !optA || !optB) continue;

    const options = [
      { id: 'a', text: optA },
      { id: 'b', text: optB },
      ...(optC ? [{ id: 'c', text: optC }] : []),
      ...(optD ? [{ id: 'd', text: optD }] : []),
    ];

    let correctOptionId: 'a' | 'b' | 'c' | 'd' = 'a';
    const cLower = (rawCorrect || 'a').toLowerCase().trim();
    if (['a', 'b', 'c', 'd'].includes(cLower)) {
      correctOptionId = cLower as 'a' | 'b' | 'c' | 'd';
    }

    questions.push({
      stem,
      clinicalContext: clinicalContext || undefined,
      options,
      correctOptionId,
      explanation: explanation || 'Référez-vous au cours pour la justification.',
    });
  }

  return { questions };
}

export const CreatorQuizzesSection: React.FC<CreatorQuizzesSectionProps> = ({
  quizzes,
  courses,
  teacher,
  onQuizzesChange,
}) => {
  const ui = useUi();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Manual QCM form states
  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState(teacher.specialty || 'Cardiologie');
  const [academicYear, setAcademicYear] = useState('DFASM2 (5e année)');
  const [courseId, setCourseId] = useState('');
  const [difficulty, setDifficulty] = useState<Quiz['difficulty']>('Intermédiaire');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState('15');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<EditableQuestionDraft[]>([createEmptyQuestion()]);

  // QCM File Upload form states
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadSaving, setUploadSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadSpecialty, setUploadSpecialty] = useState(teacher.specialty || 'Cardiologie');
  const [uploadAcademicYear, setUploadAcademicYear] = useState('DFASM2 (5e année)');
  const [uploadCourseId, setUploadCourseId] = useState('');
  const [uploadDifficulty, setUploadDifficulty] = useState<Quiz['difficulty']>('Intermédiaire');
  const [uploadTimeLimitMinutes, setUploadTimeLimitMinutes] = useState('15');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [parsedQuestions, setParsedQuestions] = useState<ParsedUploadedQuestion[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openCreate = () => {
    setEditingQuiz(null);
    setError(null);
    setTitle('');
    setSpecialty(teacher.specialty || 'Cardiologie');
    setAcademicYear('DFASM2 (5e année)');
    setCourseId('');
    setDifficulty('Intermédiaire');
    setTimeLimitMinutes('15');
    setDescription('');
    setQuestions([createEmptyQuestion()]);
    setDialogOpen(true);
  };

  const openEdit = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setError(null);
    setTitle(quiz.title);
    setSpecialty(quiz.specialty);
    setAcademicYear(quiz.academicYear);
    setCourseId(quiz.courseId || '');
    setDifficulty(quiz.difficulty);
    setTimeLimitMinutes(String(quiz.timeLimitMinutes || quiz.estimatedMinutes || 15));
    setDescription(quiz.description);
    setQuestions(
      quiz.questions.map((q) => ({
        id: q.id,
        clinicalContext: q.clinicalContext || '',
        stem: q.stem,
        optionA: q.options[0]?.text || '',
        optionB: q.options[1]?.text || '',
        optionC: q.options[2]?.text || '',
        optionD: q.options[3]?.text || '',
        correctOptionId: (q.correctOptionId as 'a' | 'b' | 'c' | 'd') || 'a',
        explanation: q.explanation,
      }))
    );
    setDialogOpen(true);
  };

  const openUploadDialog = () => {
    setUploadError(null);
    setUploadTitle('');
    setUploadSpecialty(teacher.specialty || 'Cardiologie');
    setUploadAcademicYear('DFASM2 (5e année)');
    setUploadCourseId('');
    setUploadDifficulty('Intermédiaire');
    setUploadTimeLimitMinutes('15');
    setUploadedFileName('');
    setParsedQuestions([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setUploadDialogOpen(true);
  };

  // Handle ?new=1 or ?edit=<id> shortcuts. State is adjusted during render when
  // the shortcut changes (no setState in an effect); the effect below only clears
  // the query string.
  const shortcutNew = searchParams.get('new');
  const shortcutEditId = searchParams.get('edit');
  const shortcutKey =
    shortcutNew === '1' ? 'new' : shortcutEditId ? `edit:${shortcutEditId}` : null;
  const [handledShortcutKey, setHandledShortcutKey] = useState<string | null>(null);
  if (shortcutKey !== handledShortcutKey) {
    setHandledShortcutKey(shortcutKey);
    if (shortcutNew === '1') {
      openCreate();
    } else if (shortcutEditId) {
      const target = quizzes.find((q) => q.id === shortcutEditId);
      if (target) openEdit(target);
    }
  }

  useEffect(() => {
    if (shortcutKey) {
      setSearchParams({}, { replace: true });
    }
  }, [shortcutKey, setSearchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quizzes;
    return quizzes.filter((item) =>
      `${item.title} ${item.specialty} ${item.academicYear} ${item.difficulty}`
        .toLowerCase()
        .includes(q)
    );
  }, [quizzes, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      setError('Veuillez saisir un intitulé de série QCM.');
      return;
    }

    const validQuestions = questions.filter(
      (q) => q.stem.trim().length >= 3 && q.optionA.trim() && q.optionB.trim()
    );
    if (validQuestions.length === 0) {
      setError('Ajoutez au moins une question complète avec minimum 2 propositions.');
      return;
    }

    const timerNum = Math.max(1, Number(timeLimitMinutes) || 15);

    setError(null);
    setSaving(true);
    try {
      const payload: QuizUpsertPayload = {
        title: title.trim(),
        specialty,
        academicYear,
        courseId: courseId || undefined,
        description:
          description.trim() ||
          'Série d’entraînement clinique avec corrections commentées.',
        difficulty,
        estimatedMinutes: timerNum,
        timeLimitMinutes: timerNum,
        questions: validQuestions.map((q) => {
          const opts = [
            { id: 'a', text: q.optionA.trim() },
            { id: 'b', text: q.optionB.trim() },
            ...(q.optionC.trim() ? [{ id: 'c', text: q.optionC.trim() }] : []),
            ...(q.optionD.trim() ? [{ id: 'd', text: q.optionD.trim() }] : []),
          ];
          const safeCorrect = opts.some((o) => o.id === q.correctOptionId)
            ? q.correctOptionId
            : 'a';
          return {
            id: q.id,
            clinicalContext: q.clinicalContext.trim() || undefined,
            stem: q.stem.trim(),
            options: opts,
            correctOptionId: safeCorrect,
            explanation:
              q.explanation.trim() || 'Référez-vous au cours associé pour le détail physiopathologique.',
          };
        }),
      };

      if (editingQuiz) {
        const updated = await updateCreatorQuiz(editingQuiz.id, payload);
        onQuizzesChange(quizzes.map((item) => (item.id === updated.id ? updated : item)));
        setFeedback(`Série QCM « ${updated.title} » mise à jour (${updated.questionsCount} questions, chronomètre : ${updated.timeLimitMinutes || updated.estimatedMinutes} min).`);
      } else {
        const created = await createCreatorQuiz(payload, teacher);
        onQuizzesChange([created, ...quizzes]);
        setFeedback(`Série QCM « ${created.title} » publiée avec chronomètre (${created.timeLimitMinutes || created.estimatedMinutes} min).`);
      }
      setDialogOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    setUploadError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) {
        setUploadError('Fichier vide ou illisible.');
        return;
      }

      const parsed = parseQcmFile(content, file.name);
      if (parsed.questions.length === 0) {
        setUploadError('Aucune question valide trouvée dans le fichier. Vérifiez le format JSON ou CSV.');
        setParsedQuestions([]);
        return;
      }

      setParsedQuestions(parsed.questions);
      if (parsed.title && !uploadTitle) {
        setUploadTitle(parsed.title);
      }
      if (parsed.timeLimitMinutes) {
        setUploadTimeLimitMinutes(String(parsed.timeLimitMinutes));
      } else if (!uploadTitle) {
        // Derive clean title from filename if title empty
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
        setUploadTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
      }
    };
    reader.onerror = () => {
      setUploadError('Erreur lors de la lecture du fichier.');
    };
    reader.readAsText(file);
  };

  const handleSaveUploadedQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) {
      setUploadError('Veuillez renseigner un titre pour la série QCM.');
      return;
    }

    if (parsedQuestions.length === 0) {
      setUploadError('Veuillez téléverser un fichier contenant au moins une question valide.');
      return;
    }

    const timerNum = Math.max(1, Number(uploadTimeLimitMinutes) || 15);
    setUploadSaving(true);
    setUploadError(null);

    try {
      const payload: QuizUpsertPayload = {
        title: uploadTitle.trim(),
        specialty: uploadSpecialty,
        academicYear: uploadAcademicYear,
        courseId: uploadCourseId || undefined,
        description: `Série de ${parsedQuestions.length} questions importée. Épreuve chronométrée de ${timerNum} minutes.`,
        difficulty: uploadDifficulty,
        estimatedMinutes: timerNum,
        timeLimitMinutes: timerNum,
        questions: parsedQuestions.map((q) => ({
          stem: q.stem,
          clinicalContext: q.clinicalContext,
          options: q.options,
          correctOptionId: q.correctOptionId,
          explanation: q.explanation,
        })),
      };

      const created = await createCreatorQuiz(payload, teacher);
      onQuizzesChange([created, ...quizzes]);
      setFeedback(`Série QCM « ${created.title} » téléversée avec succès (${created.questionsCount} questions, chronomètre : ${created.timeLimitMinutes || created.estimatedMinutes} min).`);
      setUploadDialogOpen(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Erreur lors du téléversement du QCM.');
    } finally {
      setUploadSaving(false);
    }
  };

  const handleDownloadSampleJson = () => {
    const sample = {
      title: 'Exemple de série QCM - Urgences Cardiologiques',
      timeLimitMinutes: 15,
      questions: [
        {
          clinicalContext: 'Un patient de 64 ans consulte pour tachycardie à 170 bpm avec palpitations brutales et lipothymie.',
          stem: 'Quel examen réalisez-vous immédiatement pour orienter le diagnostic étiologique ?',
          options: [
            'Électrocardiogramme 12 dérivations per-critique',
            'Dosage plasmatique de troponine ultrasensible seule',
            'Radiographie thoracique de face en position assise',
            'Scanner thoracique injecté en phase artérielle'
          ],
          correctOption: 'a',
          explanation: 'L’ECG 12 dérivations immédiat est l’examen clé pour analyser le mécanisme du trouble du rythme (QRS fins vs larges).'
        },
        {
          clinicalContext: 'L’ECG montre un flutter auriculaire commun. La pression artérielle est à 75/40 mmHg avec marbrures.',
          stem: 'Quelle est la prise en charge thérapeutique urgente de première intention ?',
          options: [
            'Cardioversion électrique synchronisée en urgence sous sédation',
            'Administration d’un bêtabloquant intraveineux',
            'Prescription d’amiodarone per os',
            'Manœuvre vagale isolée sans monitorage'
          ],
          correctOption: 'a',
          explanation: 'La mauvaise tolérance hémodynamique (hypotension, marbrures) impose le choc électrique externe synchronisé sans délai.'
        }
      ]
    };

    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modele_qcm_medicineHQ.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (quiz: Quiz) => {
    await deleteCreatorQuiz(quiz.id);
    onQuizzesChange(quizzes.filter((q) => q.id !== quiz.id));
    setFeedback(`Série QCM « ${quiz.title} » supprimée.`);
  };

  return (
    <div className="flex flex-col gap-[var(--space-5)]">
      {feedback && <Alert variant="success">{feedback}</Alert>}

      <Card variant="frosted" padding="sm">
        <FilterBar
          search={
            <Input
              placeholder="Rechercher une série QCM..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<MagnifyingGlassIcon className="h-4 w-4" />}
              aria-label="Rechercher une série QCM"
            />
          }
          rightSlot={
            <>
              <Button
                variant="outline"
                size="sm"
                className="!bg-white/60 hover:!bg-white/85 border-brand-navy/15"
                leftIcon={<UploadSimpleIcon className="h-4 w-4" />}
                onClick={openUploadDialog}
              >
                {ui.uploadQuiz}
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<PlusIcon className="h-4 w-4" />}
                onClick={openCreate}
              >
                {ui.createQuiz}
              </Button>
            </>
          }
        />
      </Card>

      {filtered.length === 0 ? (
        <Card variant="layered" padding="lg" className="text-center">
          <ExamIcon className="h-9 w-9 text-brand-azure mx-auto mb-3" />
          <h2 className="text-lg font-bold text-ink-primary">{ui.noQuiz}</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {ui.noQuizHint}
          </p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<UploadSimpleIcon className="h-4 w-4" />}
              onClick={openUploadDialog}
            >
              {ui.uploadQuizFile}
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon className="h-4 w-4" />}
              onClick={openCreate}
            >
              {ui.createQuizSeries}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-[var(--space-4)]">
          {filtered.map((quiz) => {
            const timerVal = quiz.timeLimitMinutes || quiz.estimatedMinutes;
            return (
              <Card key={quiz.id} variant="default" padding="md">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <Badge
                        variant={
                          quiz.difficulty === 'Clinique avancé'
                            ? 'warning'
                            : quiz.difficulty === 'Intermédiaire'
                              ? 'info'
                              : 'neutral'
                        }
                      >
                        {quiz.difficulty}
                      </Badge>
                      <span className="text-xs text-ink-muted">
                        {quiz.specialty} · {quiz.academicYear}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-ink-primary">{quiz.title}</h3>
                    <p className="mt-1 text-sm text-ink-secondary">{quiz.description}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-ink-muted">
                      <span>{quiz.questionsCount} {ui.questionsPlural}</span>
                      <span className="inline-flex items-center gap-1.5 text-brand-azure font-semibold">
                        <TimerIcon className="h-3.5 w-3.5" />
                        {timerVal} {ui.minTimed}
                      </span>
                      <Link
                        to={`/qcm/${quiz.id}`}
                        className="inline-flex items-center gap-1 text-brand-azure hover:underline font-sans font-semibold"
                      >
                        <span>{ui.testAsStudent}</span>
                        <ArrowSquareOutIcon className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<PencilSimpleIcon className="h-3.5 w-3.5" />}
                      onClick={() => openEdit(quiz)}
                    >
                      {ui.editAndTimer}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[var(--color-semantic-danger-text)]"
                      aria-label={`Supprimer ${quiz.title}`}
                      onClick={() => void handleDelete(quiz)}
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

      {/* Manual QCM Builder Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingQuiz ? 'Éditer la série QCM et le chronomètre' : 'Créer une nouvelle série QCM'}
            </DialogTitle>
            <DialogDescription>
              {ui.editorHint}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-5">
            {error && <Alert variant="danger">{error}</Alert>}

            <div className="grid grid-cols-1 gap-4 p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-secondary/50 border border-line-subtle">
              <Input
                label="Titre de la série QCM"
                placeholder="Ex. Troubles du rythme supraventriculaire en urgence"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  label="Spécialité"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  options={MEDICAL_SPECIALTIES.map((s) => ({ value: s, label: s }))}
                />
                <Select
                  label="Niveau ciblé"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  options={ACADEMIC_LEVELS_STUDENT.map((y) => ({ value: y, label: y }))}
                />
                <Select
                  label="Difficulté"
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as Quiz['difficulty'])
                  }
                  options={[
                    { value: 'Fondamental', label: 'Fondamental' },
                    { value: 'Intermédiaire', label: 'Intermédiaire' },
                    { value: 'Clinique avancé', label: 'Clinique avancé' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-1 gap-3">
                <Select
                  label="Cours associé (optionnel)"
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  options={[
                    { value: '', label: 'Série autonome (Banque QCM)' },
                    ...courses.map((c) => ({ value: c.id, label: c.title })),
                  ]}
                />
              </div>

              {/* Explicit Countdown Timer Configuration */}
              <div className="p-3.5 rounded-[var(--radius-sm)] bg-surface-primary border border-line-subtle flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
                    <TimerIcon className="h-4 w-4 text-brand-azure" />
                    {ui.examTimer}
                  </label>
                  <span className="text-xs text-brand-azure font-medium">{ui.realCountdown}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {TIMER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTimeLimitMinutes(String(preset))}
                      className={`px-3 py-1 text-xs rounded-full border transition-colors cursor-pointer ${
                        timeLimitMinutes === String(preset)
                          ? 'bg-brand-azure text-white border-brand-azure font-bold shadow-sm'
                          : 'bg-surface-secondary text-ink-secondary border-line-subtle hover:bg-surface-tertiary'
                      }`}
                    >
                      {preset} {ui.minutes}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-1">
                  <div className="w-36">
                    <Input
                      type="number"
                      min={1}
                      max={240}
                      value={timeLimitMinutes}
                      onChange={(e) => setTimeLimitMinutes(e.target.value)}
                      placeholder="Minutes"
                    />
                  </div>
                  <span className="text-xs text-ink-muted">
                    {ui.timerHint}
                  </span>
                </div>
              </div>

              <Textarea
                label="Présentation courte"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Dynamic Questions Builder */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-ink-primary">
                  {ui.questionsCountOpen}{questions.length}{ui.parenClose}
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<PlusIcon className="h-3.5 w-3.5" />}
                  onClick={() =>
                    setQuestions((prev) => [...prev, createEmptyQuestion()])
                  }
                >
                  {ui.addQuestion}
                </Button>
              </div>

              {questions.map((q, idx) => (
                <div
                  key={idx}
                  className="p-[var(--space-4)] rounded-[var(--radius-sm)] bg-surface-primary border border-line-subtle flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold font-mono uppercase tracking-wider text-brand-navy">
                      {ui.question} {idx + 1}
                    </span>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-xs font-semibold text-[var(--color-semantic-danger-text)] hover:underline cursor-pointer"
                      >
                        {ui.remove}
                      </button>
                    )}
                  </div>

                  <Textarea
                    label="Vignette clinique (optionnel)"
                    placeholder="Ex. Un patient de 68 ans présente une dyspnée aiguë..."
                    value={q.clinicalContext}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, clinicalContext: e.target.value } : item
                        )
                      )
                    }
                  />

                  <Input
                    label="Énoncé de la question"
                    placeholder="Quelle est votre conduite diagnostique immédiate ?"
                    required
                    value={q.stem}
                    onChange={(e) =>
                      setQuestions((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, stem: e.target.value } : item
                        )
                      )
                    }
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Option A"
                      required
                      value={q.optionA}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, optionA: e.target.value } : item
                          )
                        )
                      }
                    />
                    <Input
                      label="Option B"
                      required
                      value={q.optionB}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, optionB: e.target.value } : item
                          )
                        )
                      }
                    />
                    <Input
                      label="Option C"
                      value={q.optionC}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, optionC: e.target.value } : item
                          )
                        )
                      }
                    />
                    <Input
                      label="Option D"
                      value={q.optionD}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, optionD: e.target.value } : item
                          )
                        )
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                    <Select
                      label="Bonne réponse"
                      value={q.correctOptionId}
                      onChange={(e) =>
                        setQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  correctOptionId: e.target.value as 'a' | 'b' | 'c' | 'd',
                                }
                              : item
                          )
                        )
                      }
                      options={[
                        { value: 'a', label: 'Option A' },
                        { value: 'b', label: 'Option B' },
                        { value: 'c', label: 'Option C' },
                        { value: 'd', label: 'Option D' },
                      ]}
                    />

                    <div className="sm:col-span-2">
                      <Textarea
                        label="Explication pédagogique corrigée"
                        placeholder="Justifiez la réponse exacte et les pièges des distracteurs..."
                        value={q.explanation}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, explanation: e.target.value } : item
                            )
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-line-subtle">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {ui.cancel}
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={saving}
                leftIcon={<CheckCircleIcon className="h-4 w-4" />}
              >
                {editingQuiz ? 'Enregistrer les modifications' : 'Publier le QCM'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Upload QCM Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileArrowUpIcon className="h-5 w-5 text-brand-azure" />
              {ui.uploadQuizSeries}
            </DialogTitle>
            <DialogDescription>
              {ui.uploadHint}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSaveUploadedQuiz(e)} className="flex flex-col gap-5">
            {uploadError && <Alert variant="danger">{uploadError}</Alert>}

            {/* File Drop / Selection Area */}
            <div className="p-4 border-2 border-dashed border-line-subtle hover:border-brand-azure/60 rounded-[var(--radius-md)] bg-surface-secondary/40 transition-colors text-center flex flex-col items-center justify-center gap-2">
              <FileTextIcon className="h-8 w-8 text-brand-azure" />
              <div className="text-sm font-semibold text-ink-primary">
                {uploadedFileName ? (
                  <span className="text-brand-azure font-mono">{uploadedFileName}</span>
                ) : (
                  'Glissez-déposez un fichier JSON ou CSV ici'
                )}
              </div>
              <p className="text-xs text-ink-muted">
                {ui.acceptedFormats}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.csv,text/csv,application/json"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  leftIcon={<UploadSimpleIcon className="h-4 w-4" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadedFileName ? 'Changer de fichier' : 'Sélectionner un fichier'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  leftIcon={<DownloadSimpleIcon className="h-3.5 w-3.5" />}
                  onClick={handleDownloadSampleJson}
                >
                  {ui.downloadJsonTemplate}
                </Button>
              </div>

              {parsedQuestions.length > 0 && (
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-success/15 text-semantic-success text-xs font-semibold">
                  <CheckCircleIcon className="h-4 w-4" />
                  {parsedQuestions.length} {parsedQuestions.length > 1 ? ui.detectedValidPlural : ui.detectedValidSingular}
                </div>
              )}
            </div>

            {/* Timer setting (prominent) */}
            <div className="p-3.5 rounded-[var(--radius-sm)] bg-surface-primary border border-line-subtle flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-ink-primary flex items-center gap-1.5">
                  <TimerIcon className="h-4 w-4 text-brand-azure" />
                  {ui.uploadedTimer}
                </label>
                <span className="text-xs text-brand-azure font-medium">{ui.realCountdown}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {TIMER_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setUploadTimeLimitMinutes(String(preset))}
                    className={`px-3 py-1 text-xs rounded-full border transition-colors cursor-pointer ${
                      uploadTimeLimitMinutes === String(preset)
                        ? 'bg-brand-azure text-white border-brand-azure font-bold shadow-sm'
                        : 'bg-surface-secondary text-ink-secondary border-line-subtle hover:bg-surface-tertiary'
                    }`}
                  >
                    {preset} {ui.minutes}
                  </button>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-1">
                <div className="w-36">
                  <Input
                    type="number"
                    min={1}
                    max={240}
                    value={uploadTimeLimitMinutes}
                    onChange={(e) => setUploadTimeLimitMinutes(e.target.value)}
                    placeholder="Minutes"
                  />
                </div>
                <span className="text-xs text-ink-muted">
                  {ui.uploadedTimerHint}
                </span>
              </div>
            </div>

            {/* QCM Meta Fields */}
            <div className="grid grid-cols-1 gap-3 p-3.5 rounded-[var(--radius-sm)] bg-surface-secondary/40 border border-line-subtle">
              <Input
                label="Titre de la série QCM"
                placeholder="Ex. Évaluation clinique cardiologie"
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  label="Spécialité"
                  value={uploadSpecialty}
                  onChange={(e) => setUploadSpecialty(e.target.value)}
                  options={MEDICAL_SPECIALTIES.map((s) => ({ value: s, label: s }))}
                />
                <Select
                  label="Niveau ciblé"
                  value={uploadAcademicYear}
                  onChange={(e) => setUploadAcademicYear(e.target.value)}
                  options={ACADEMIC_LEVELS_STUDENT.map((y) => ({ value: y, label: y }))}
                />
                <Select
                  label="Difficulté"
                  value={uploadDifficulty}
                  onChange={(e) =>
                    setUploadDifficulty(e.target.value as Quiz['difficulty'])
                  }
                  options={[
                    { value: 'Fondamental', label: 'Fondamental' },
                    { value: 'Intermédiaire', label: 'Intermédiaire' },
                    { value: 'Clinique avancé', label: 'Clinique avancé' },
                  ]}
                />
              </div>

              <Select
                label="Cours associé (optionnel)"
                value={uploadCourseId}
                onChange={(e) => setUploadCourseId(e.target.value)}
                options={[
                  { value: '', label: 'Série autonome (Banque QCM)' },
                  ...courses.map((c) => ({ value: c.id, label: c.title })),
                ]}
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-line-subtle">
              <Button type="button" variant="outline" onClick={() => setUploadDialogOpen(false)}>
                {ui.cancel}
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={uploadSaving}
                disabled={parsedQuestions.length === 0}
                leftIcon={<CheckCircleIcon className="h-4 w-4" />}
              >
                {parsedQuestions.length > 0
                  ? `Publier le QCM (${parsedQuestions.length} questions · ${uploadTimeLimitMinutes} min)`
                  : 'Publier le QCM'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
