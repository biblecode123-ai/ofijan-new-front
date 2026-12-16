/**
 * Local autosave for in-progress exam attempts (test, real-exam, gaming...).
 *
 * The exam runners keep answers in React state and only send them to the
 * server at submit time, so a refresh used to wipe every answer while the
 * server-side timer kept running. These helpers persist the answers, the
 * current question and the attempt's deadline in localStorage, keyed by exam
 * id + mode + user id, and restore them only when the saved entry belongs to
 * the same exam/mode/user (and attempt, when both sides know it).
 *
 * Pure functions only — storage is injected — so they run under node:test.
 */

export type AutosaveAnswer = string | number;

export interface ExamAutosaveEntry {
  v: 1;
  examId: string;
  mode: string;
  /** null = guest / unknown user. */
  userId: string | null;
  /** The server attempt the answers belong to, when known. */
  attemptId: string | null;
  /** Keyed by question id (or by question index where the runner uses indexes). */
  answers: Record<string, AutosaveAnswer>;
  currentIndex: number;
  /** Epoch ms when the attempt's time runs out; null = no time limit / unknown. */
  deadline: number | null;
  /** Epoch ms of the last save. */
  savedAt: number;
  /** Optional mode-specific state (e.g. gaming score); plain JSON object. */
  extra?: Record<string, unknown>;
}

export interface AutosaveIdentity {
  examId: string | number;
  mode: string;
  userId?: string | number | null;
}

export interface AutosaveExpectation extends AutosaveIdentity {
  /** When given, an entry saved for a DIFFERENT attempt is discarded. */
  attemptId?: string | number | null;
}

/** Minimal Storage surface (window.localStorage satisfies it). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Entries older than this are ignored and removed. */
export const AUTOSAVE_MAX_AGE_MS = 2 * 24 * 60 * 60 * 1000;

const KEY_PREFIX = 'ofijan:exam-autosave:v1';

const idString = (v: string | number | null | undefined): string | null => {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s === '' ? null : s;
};

export const examAutosaveKey = ({ examId, mode, userId }: AutosaveIdentity): string =>
  `${KEY_PREFIX}:${mode}:${String(examId)}:${idString(userId) ?? 'guest'}`;

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

/** Keep only string / finite-number answers; drop everything else. */
const cleanAnswers = (raw: unknown): Record<string, AutosaveAnswer> | null => {
  if (!isPlainObject(raw)) return null;
  const out: Record<string, AutosaveAnswer> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) out[k] = v;
  }
  return out;
};

export function buildAutosaveEntry(
  identity: AutosaveExpectation,
  state: {
    answers: Record<string | number, AutosaveAnswer | null | undefined>;
    currentIndex: number;
    deadline: number | null;
    extra?: Record<string, unknown>;
  },
  now: number,
): ExamAutosaveEntry {
  return {
    v: 1,
    examId: String(identity.examId),
    mode: identity.mode,
    userId: idString(identity.userId),
    attemptId: idString(identity.attemptId),
    answers: cleanAnswers(state.answers) ?? {},
    currentIndex: Number.isInteger(state.currentIndex) && state.currentIndex >= 0 ? state.currentIndex : 0,
    deadline: typeof state.deadline === 'number' && Number.isFinite(state.deadline) ? state.deadline : null,
    savedAt: now,
    ...(state.extra && isPlainObject(state.extra) ? { extra: state.extra } : {}),
  };
}

/**
 * Parse a stored entry and check it belongs to the expected exam/mode/user
 * (and attempt). Returns null for anything malformed, stale or foreign.
 */
export function parseAutosaveEntry(
  raw: string | null | undefined,
  expected: AutosaveExpectation,
  now: number,
): ExamAutosaveEntry | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isPlainObject(data) || data.v !== 1) return null;
  if (String(data.examId) !== String(expected.examId)) return null;
  if (data.mode !== expected.mode) return null;
  const savedUser = typeof data.userId === 'string' ? data.userId : null;
  if (savedUser !== idString(expected.userId)) return null;

  const savedAttempt = typeof data.attemptId === 'string' ? data.attemptId : null;
  const expectedAttempt = idString(expected.attemptId);
  if (savedAttempt && expectedAttempt && savedAttempt !== expectedAttempt) return null;

  const savedAt = typeof data.savedAt === 'number' && Number.isFinite(data.savedAt) ? data.savedAt : NaN;
  if (!Number.isFinite(savedAt) || now - savedAt > AUTOSAVE_MAX_AGE_MS) return null;

  const answers = cleanAnswers(data.answers);
  if (!answers) return null;

  const currentIndex =
    typeof data.currentIndex === 'number' && Number.isInteger(data.currentIndex) && data.currentIndex >= 0
      ? data.currentIndex
      : 0;
  const deadline = typeof data.deadline === 'number' && Number.isFinite(data.deadline) ? data.deadline : null;

  return {
    v: 1,
    examId: String(data.examId),
    mode: String(data.mode),
    userId: savedUser,
    attemptId: savedAttempt,
    answers,
    currentIndex,
    deadline,
    savedAt,
    ...(isPlainObject(data.extra) ? { extra: data.extra } : {}),
  };
}

/** Read the entry for this exam/mode/user; removes a stale or foreign one. */
export function loadExamAutosave(
  storage: StorageLike | null | undefined,
  expected: AutosaveExpectation,
  now: number,
): ExamAutosaveEntry | null {
  if (!storage) return null;
  const key = examAutosaveKey(expected);
  try {
    const raw = storage.getItem(key);
    const entry = parseAutosaveEntry(raw, expected, now);
    if (!entry && raw) storage.removeItem(key);
    return entry;
  } catch {
    // Storage disabled (private mode, quota, SSR) — autosave is best effort.
    return null;
  }
}

/** Persist an entry. Returns false when storage is unavailable or full. */
export function saveExamAutosave(storage: StorageLike | null | undefined, entry: ExamAutosaveEntry): boolean {
  if (!storage) return false;
  try {
    storage.setItem(
      examAutosaveKey({ examId: entry.examId, mode: entry.mode, userId: entry.userId }),
      JSON.stringify(entry),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearExamAutosave(storage: StorageLike | null | undefined, identity: AutosaveIdentity): void {
  if (!storage) return;
  try {
    storage.removeItem(examAutosaveKey(identity));
  } catch {
    // ignore
  }
}

/**
 * Restore only answers for questions that are still in the exam, converting
 * the stored string keys back to numbers.
 */
export function restoreAnswers<T extends AutosaveAnswer = AutosaveAnswer>(
  saved: Record<string, AutosaveAnswer>,
  validKeys: Array<string | number>,
): Record<number, T> {
  const valid = new Set(validKeys.map((k) => String(k)));
  const out: Record<number, T> = {};
  for (const [k, v] of Object.entries(saved)) {
    if (valid.has(k) && Number.isFinite(Number(k))) out[Number(k)] = v as T;
  }
  return out;
}

const isAnswered = (v: unknown): boolean =>
  v !== undefined && v !== null && !(typeof v === 'string' && v.trim() === '');

/** How many of `keys` have no answer. */
export function countUnanswered(
  keys: Array<string | number>,
  answers: Record<string | number, unknown>,
): number {
  return keys.reduce<number>((n, k) => (isAnswered(answers[k as keyof typeof answers]) ? n : n + 1), 0);
}

/** Duration in minutes → whether the exam has a time limit at all. */
export const hasTimeLimit = (durationMinutes: unknown): boolean => {
  const d = Number(durationMinutes);
  return Number.isFinite(d) && d > 0;
};

const parseTime = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string' || v.trim() === '') return null;
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : t;
};

/**
 * When the attempt's time runs out (epoch ms), or null for "no time limit".
 * The server deadline wins, then a locally saved one, then now + duration;
 * none may exceed now + duration. Duration 0/missing = no time limit.
 */
export function resolveExamDeadline(opts: {
  durationMinutes: unknown;
  serverExpiresAt?: unknown;
  savedDeadline?: number | null;
  now: number;
}): number | null {
  if (!hasTimeLimit(opts.durationMinutes)) return null;
  const fullEnd = opts.now + Number(opts.durationMinutes) * 60_000;
  const server = parseTime(opts.serverExpiresAt);
  if (server !== null) return Math.min(server, fullEnd);
  const saved = parseTime(opts.savedDeadline);
  if (saved !== null) return Math.min(saved, fullEnd);
  return fullEnd;
}

/** Whole seconds left until `deadline` (never negative). */
export const secondsUntil = (deadline: number, now: number): number =>
  Math.max(0, Math.ceil((deadline - now) / 1000));

/**
 * Screen-reader time warning. The text only changes when a threshold is
 * crossed, so an aria-live region announces it twice per exam, not every
 * second.
 */
export function timeWarningMessage(secondsLeft: number | null): string {
  if (secondsLeft === null || !Number.isFinite(secondsLeft)) return '';
  if (secondsLeft <= 0) return 'Time is up.';
  if (secondsLeft <= 60) return 'Less than 1 minute remaining.';
  if (secondsLeft <= 300) return 'Less than 5 minutes remaining.';
  return '';
}

/**
 * The backend's "not accepted" message for a finish/submit response that
 * resolved with `success: false` (fetch only throws on HTTP errors), or null
 * when the response does not report a failure.
 */
export function submitRejectionMessage(res: unknown): string | null {
  if (!res || typeof res !== 'object') return null;
  const r = res as { success?: unknown; message?: unknown; error?: unknown };
  if (r.success !== false) return null;
  const msg = typeof r.message === 'string' && r.message.trim()
    ? r.message
    : typeof r.error === 'string' && r.error.trim()
      ? r.error
      : r.error && typeof r.error === 'object' && typeof (r.error as { message?: unknown }).message === 'string'
        ? String((r.error as { message: string }).message)
        : '';
  return msg || 'The server did not accept the submission.';
}
