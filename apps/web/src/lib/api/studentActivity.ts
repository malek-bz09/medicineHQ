export interface StudentActivityDay {
  date: string;
  activeSeconds: number;
}

const STORAGE_KEY_PREFIX = 'medhq_student_activity_v1';
const DEMO_ACTIVITY_MINUTES = [38, 64, 27, 82, 49, 31, 57];

const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;

function isStudentActivityDay(value: unknown): value is StudentActivityDay {
  if (!value || typeof value !== 'object') return false;
  const day = value as Record<string, unknown>;
  return (
    typeof day.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(day.date) &&
    typeof day.activeSeconds === 'number' &&
    Number.isFinite(day.activeSeconds) &&
    day.activeSeconds >= 0
  );
}

function createDemoActivity(now: Date): StudentActivityDay[] {
  return DEMO_ACTIVITY_MINUTES.map((minutes, index) => {
    const date = new Date(now);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (DEMO_ACTIVITY_MINUTES.length - index - 1));
    return { date: toDateKey(date), activeSeconds: minutes * 60 };
  });
}

function readActivity(studentId: string, now: Date): StudentActivityDay[] {
  const storageKey = `${STORAGE_KEY_PREFIX}:${studentId}`;
  const stored = localStorage.getItem(storageKey);
  if (stored === null) {
    const demoActivity = createDemoActivity(now);
    localStorage.setItem(storageKey, JSON.stringify(demoActivity));
    return demoActivity;
  }

  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every(isStudentActivityDay)) {
    throw new Error('Les données d’activité enregistrées sont invalides.');
  }
  return parsed;
}

export function getStudentActivity(
  studentId: string,
  days = 7,
  now = new Date()
): StudentActivityDay[] {
  if (!studentId.trim()) {
    throw new Error('Un identifiant étudiant est nécessaire pour charger l’activité.');
  }
  if (!Number.isInteger(days) || days < 1) {
    throw new Error('La période d’activité doit contenir au moins un jour.');
  }

  const start = new Date(now);
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  const activityByDate = new Map(
    readActivity(studentId, now).map((entry) => [entry.date, entry.activeSeconds])
  );

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const dateKey = toDateKey(date);
    return { date: dateKey, activeSeconds: activityByDate.get(dateKey) ?? 0 };
  });
}

export function recordStudentActivity(
  studentId: string,
  seconds: number,
  now = new Date()
): void {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  if (!studentId.trim()) {
    throw new Error('Un identifiant étudiant est nécessaire pour enregistrer l’activité.');
  }

  const storageKey = `${STORAGE_KEY_PREFIX}:${studentId}`;
  const activity = readActivity(studentId, now);
  const date = toDateKey(now);
  const existing = activity.find((entry) => entry.date === date);

  if (existing) {
    existing.activeSeconds += Math.floor(seconds);
  } else {
    activity.push({ date, activeSeconds: Math.floor(seconds) });
  }

  localStorage.setItem(storageKey, JSON.stringify(activity));
}
