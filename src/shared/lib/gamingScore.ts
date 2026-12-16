/**
 * Scoring for gaming mode (quizzes run there). Pure functions so they can be
 * unit-tested under node:test.
 *
 * The questions payload carries no answer key, so the verdict comes from the
 * server's practice check (POST /questions/{id}/submit-answer), which returns
 * the correct answer as text ("B - Option text", the option text, or the
 * question's stored answer). When that check fails, is rate limited or its
 * key matches no option, the verdict is 'unknown' and the UI says "Answer
 * recorded", never "Wrong!".
 */

export type GamingVerdict = 'correct' | 'wrong' | 'unknown';

export interface GamingPoints {
  basePoints: number;
  timeBonus: number;
  streakBonus: number;
  totalPoints: number;
}

/** What the practice check told us, normalised. */
export interface ServerAnswerCheck {
  /** The correct answer as the server wrote it, or null when it gave none. */
  correctAnswer: string | null;
  /** A real explanation (not the "currently unavailable" placeholder), or null. */
  explanation: string | null;
}

const norm = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Read the practice-check response: `{ success, data: { question_id,
 * correct_answer, explanation, source } }` (the error fallback uses
 * `correctAnswer: null` and `source: 'error'`).
 */
export function parseServerAnswerCheck(res: unknown): ServerAnswerCheck {
  const body = res && typeof res === 'object' ? (res as Record<string, unknown>) : {};
  const data = body.data && typeof body.data === 'object' ? (body.data as Record<string, unknown>) : body;
  const rawKey = data.correct_answer ?? data.correctAnswer;
  const key = typeof rawKey === 'string' && rawKey.trim() && norm(rawKey) !== 'not specified' ? rawKey.trim() : null;
  const source = String(data.source ?? '');
  const rawExplanation = typeof data.explanation === 'string' ? data.explanation.trim() : '';
  const explanation = rawExplanation && (source === 'database' || source === 'ai_generated') ? rawExplanation : null;
  return { correctAnswer: key, explanation };
}

/**
 * Index of the option the server's key names, or -1 when it can't be told
 * for sure. Accepts the option's text, the backend's "B - text" / "B. text"
 * form (the text must then match an option — a label alone is not trusted
 * when text is given), or a bare letter.
 */
export function serverKeyIndex(correctAnswer: string | null | undefined, options: string[]): number {
  if (!correctAnswer) return -1;
  const key = norm(correctAnswer);
  if (!key) return -1;
  const byText = (t: string) => options.findIndex((o) => norm(o) === t);
  const whole = byText(key);
  if (whole >= 0) return whole;
  const labelled = key.match(/^\(?([a-j])\)?\s*[.):-]\s*(.+)$/);
  if (labelled) return byText(labelled[2].trim());
  const bare = key.match(/^\(?([a-j])\)?$/);
  if (bare) {
    const i = 'abcdefghij'.indexOf(bare[1]);
    return i < options.length ? i : -1;
  }
  return -1;
}

/** Verdict for the student's answer (option text) against the server's key. */
export function gradeAgainstServerKey(
  userAnswer: string | null | undefined,
  options: string[],
  correctAnswer: string | null | undefined,
): GamingVerdict {
  const correctIndex = serverKeyIndex(correctAnswer, options);
  if (correctIndex < 0) return 'unknown';
  if (userAnswer === undefined || userAnswer === null || userAnswer === '') return 'unknown';
  const userIndex = options.findIndex((o) => norm(o) === norm(userAnswer));
  if (userIndex < 0) return 'unknown';
  return userIndex === correctIndex ? 'correct' : 'wrong';
}

/** The correct option's text for display (drops the "B - " label). */
export function correctOptionText(correctAnswer: string | null | undefined, options: string[]): string | null {
  const i = serverKeyIndex(correctAnswer, options);
  return i >= 0 ? options[i] : null;
}

/** The time bonus applies while more than 80% of the attempt's time is left. */
export function timeBonusActive(secondsRemaining: number, totalSeconds: number): boolean {
  return totalSeconds > 0 && secondsRemaining > totalSeconds * 0.8;
}

/**
 * Points for one answer. Only a correct answer earns points; a wrong or
 * ungradable answer earns nothing. `streak` is the streak BEFORE this answer;
 * `secondsRemaining`/`totalSeconds` are both in seconds.
 */
export function scoreGamingAnswer(opts: {
  verdict: GamingVerdict;
  points: number | null | undefined;
  streak: number;
  secondsRemaining: number;
  totalSeconds: number;
}): GamingPoints {
  if (opts.verdict !== 'correct') return { basePoints: 0, timeBonus: 0, streakBonus: 0, totalPoints: 0 };
  const base = Number(opts.points) > 0 ? Number(opts.points) : 1;
  const timeBonus = timeBonusActive(opts.secondsRemaining, opts.totalSeconds) ? Math.floor(base * 0.2) : 0;
  const streakBonus = opts.streak > 2 ? Math.floor(base * 0.1 * opts.streak) : 0;
  return { basePoints: base, timeBonus, streakBonus, totalPoints: base + timeBonus + streakBonus };
}

/**
 * The server's verdict for one answer in Game Mode, from
 * POST /student/exams/attempts/{id}/check-answer. The server keeps the first
 * answer to each question; `selectedOptionId` is the one it kept, which can
 * differ from the one just sent when the question was already answered
 * (another tab, a refresh). During a quiz the server gives only the verdict:
 * `correctAnswer` and `explanation` stay null until the quiz is submitted.
 */
export interface GamingAnswerCheck {
  verdict: GamingVerdict;
  alreadyAnswered: boolean;
  selectedOptionId: number | null;
  selectedAnswer: string | null;
  correctAnswer: string | null;
  explanation: string | null;
}

export function parseGamingAnswerCheck(res: unknown): GamingAnswerCheck {
  const body = res && typeof res === 'object' ? (res as Record<string, unknown>) : {};
  const data = body.data && typeof body.data === 'object' ? (body.data as Record<string, unknown>) : body;
  const raw = String(data.verdict ?? '');
  const verdict: GamingVerdict = raw === 'correct' || raw === 'wrong' ? raw : 'unknown';
  const reveals = data.reveals_answer === true;
  const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const id = Number(data.selected_option_id);
  return {
    verdict,
    alreadyAnswered: data.already_answered === true,
    selectedOptionId: Number.isFinite(id) && id > 0 ? id : null,
    selectedAnswer: text(data.selected_answer),
    correctAnswer: reveals ? text(data.correct_answer) : null,
    explanation: reveals ? text(data.explanation) : null,
  };
}

/**
 * True when the attempt-bound answer check is not on the server yet, so the
 * game should use the practice check instead. A backend without the route
 * answers 404, or 405 when another route shares the path (Laravel answers
 * "method not allowed" then). Any other failure is a real error.
 */
export function attemptCheckMissing(status: unknown): boolean {
  return status === 404 || status === 405;
}
