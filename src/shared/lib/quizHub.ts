/**
 * Pure helpers for the Quiz Hub (standalone quizzes). Kept free of React so
 * they run under `node --test`.
 */

export type QuestionType = "single_choice" | "multiple_choice" | "true_false" | "fill_blank";

/** The answer set after a student taps an option. */
export function toggleSelection(type: QuestionType, current: number[], optionId: number): number[] {
  if (type !== "multiple_choice") return current.includes(optionId) ? [] : [optionId];
  return current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId];
}

export interface HubBonus { type: string; label: string; xp: number }

export interface HubGamification {
  xp_earned?: number;
  awards_withheld?: string | null;
  question_xp?: number;
  bonuses?: HubBonus[];
  streak_reward_xp?: number;
  milestone?: { name?: string; required_days?: number } | null;
  streak_freeze_awarded?: number;
  total_xp_this_quiz?: number;
  total_xp?: number;
  league?: { id: number; name: string; slug?: string } | null;
  league_points?: number;
  league_member?: boolean;
  league_rank?: number | null;
  quiz_rank?: number | null;
  streak?: { current_streak?: number; longest_streak?: number; freezes_available?: number; freezes_used_now?: number };
  daily_participation_current?: number;
  consecutive_correct_current?: number;
}

export interface XpLine { key: string; label: string; xp: number }

/** The XP the student just won, one line per source, largest share first after correct answers. */
export function xpLines(g: HubGamification | null | undefined): XpLine[] {
  if (!g) return [];
  const lines: XpLine[] = [];
  if ((g.question_xp ?? 0) > 0) lines.push({ key: "QUESTION_CORRECT", label: "Correct answers", xp: Number(g.question_xp) });
  for (const b of g.bonuses ?? []) {
    if ((b?.xp ?? 0) > 0) lines.push({ key: b.type, label: b.label || b.type, xp: Number(b.xp) });
  }
  if ((g.streak_reward_xp ?? 0) > 0) {
    const name = g.milestone?.name ? `Streak milestone: ${g.milestone.name}` : "Streak milestone";
    lines.push({ key: "STREAK_MILESTONE", label: name, xp: Number(g.streak_reward_xp) });
  }
  // Old backends only send xp_earned.
  if (lines.length === 0 && (g.xp_earned ?? 0) > 0) lines.push({ key: "XP", label: "Quiz XP", xp: Number(g.xp_earned) });
  return lines;
}

/** Total of the XP lines, or the server's own total when it sends one. */
export function xpTotal(g: HubGamification | null | undefined): number {
  if (!g) return 0;
  if (typeof g.total_xp_this_quiz === "number") return g.total_xp_this_quiz;
  return xpLines(g).reduce((sum, l) => sum + l.xp, 0);
}

/** Seconds left on a timed attempt, from when it started; null when untimed. */
export function attemptSecondsLeft(startedAtIso: string | null | undefined, durationSeconds: number | null | undefined, nowMs: number): number | null {
  if (!durationSeconds || durationSeconds <= 0) return null;
  const started = startedAtIso ? Date.parse(startedAtIso) : NaN;
  if (Number.isNaN(started)) return durationSeconds;
  return Math.max(0, Math.ceil((started + durationSeconds * 1000 - nowMs) / 1000));
}

/** How many questions have an answer picked or typed. */
export function answeredCount(questionIds: number[], selected: Record<number, number[]>, typed: Record<number, string> = {}): number {
  return questionIds.filter((id) => (selected[id] ?? []).length > 0 || (typed[id] ?? "").trim() !== "").length;
}

/** What the API wants for one question: picked options, or the typed answer for fill in the blank. */
export function answerPayload(
  question: { id: number; question_type: QuestionType },
  selected: Record<number, number[]>,
  typed: Record<number, string>
): { question_id: number; selected_option_ids: number[]; answer_text?: string | null } {
  if (question.question_type === "fill_blank") {
    const text = (typed[question.id] ?? "").trim();
    return { question_id: question.id, selected_option_ids: [], answer_text: text || null };
  }
  return { question_id: question.id, selected_option_ids: selected[question.id] ?? [] };
}

/** Answers the server kept for an attempt in progress, split into picks and typed text. */
export function restoreSaved(saved: Array<{ question_id: number | string; selected_option_ids?: number[] | null; answer_text?: string | null }> | undefined): {
  selected: Record<number, number[]>;
  typed: Record<number, string>;
} {
  const selected: Record<number, number[]> = {};
  const typed: Record<number, string> = {};
  (saved ?? []).forEach((answer) => {
    const id = Number(answer.question_id);
    selected[id] = answer.selected_option_ids ?? [];
    if (answer.answer_text) typed[id] = answer.answer_text;
  });
  return { selected, typed };
}

export interface HubLeague { id: number; name: string }

/** The leagues that quizzes in the list belong to, sorted by name, without repeats. */
export function leaguesOf(quizzes: Array<{ league?: HubLeague | null }>): HubLeague[] {
  const seen = new Map<number, HubLeague>();
  for (const q of quizzes) {
    if (q.league && !seen.has(q.league.id)) seen.set(q.league.id, { id: q.league.id, name: q.league.name });
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Quiz ids the student has already finished, from their history rows. */
export function finishedQuizIds(history: Array<{ quiz_id?: number | string; status?: string }>): Set<number> {
  return new Set(
    history
      .filter((h) => h && h.status && h.status !== "in_progress")
      .map((h) => Number(h.quiz_id))
      .filter((id) => Number.isFinite(id) && id > 0)
  );
}

const QUIZ_IMAGE_PATH = /(?:^|\/storage\/)(standalone-quizzes\/[A-Za-z0-9_-]+\.(?:png|jpe?g|gif|webp))$/i;

/**
 * Where to load a quiz image from. The API may send a stored path or a full
 * URL built from the server's own host (which can come back as http behind a
 * proxy), so stored quiz images are always loaded from the configured backend.
 */
export function quizImageUrl(src: string | null | undefined, backendOrigin: string): string | null {
  const value = (src ?? "").trim();
  if (!value) return null;
  if (value.startsWith("data:image/")) return value;
  const stored = value.match(QUIZ_IMAGE_PATH);
  if (stored) return `${backendOrigin.replace(/\/+$/, "")}/storage/${stored[1]}`;
  return /^https?:\/\//i.test(value) ? value : null;
}
