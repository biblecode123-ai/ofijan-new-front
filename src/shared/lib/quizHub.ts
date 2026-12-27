/**
 * Pure helpers for the Quiz Hub (standalone quizzes). Kept free of React so
 * they run under `node --test`.
 */

export type QuestionType = "single_choice" | "multiple_choice" | "true_false" | "fill_blank" | "ordering" | "matching";

/** One left item matched to a right-hand choice (matching questions). */
export interface MatchPair { option_id: number; match: string }

/** Matching answers per question: left option id to the chosen right-hand text. */
export type PairMap = Record<number, Record<number, string>>;

/** The parts of a question the answer helpers need. */
export interface AnswerableQuestion {
  id: number;
  question_type: QuestionType;
  options?: Array<{ id: number }>;
  matches?: string[];
}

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

/** How many questions have an answer picked or typed (choice and fill in the blank only). */
export function answeredCount(questionIds: number[], selected: Record<number, number[]>, typed: Record<number, string> = {}): number {
  return questionIds.filter((id) => (selected[id] ?? []).length > 0 || (typed[id] ?? "").trim() !== "").length;
}

/**
 * The student's order for an ordering question: the saved or arranged order
 * when it holds exactly this question's options, else the order they arrived in.
 */
export function orderFor(question: AnswerableQuestion, selected: Record<number, number[]>): number[] {
  const ids = (question.options ?? []).map((o) => o.id);
  const saved = selected[question.id] ?? [];
  const same = saved.length === ids.length && new Set(saved).size === ids.length && saved.every((id) => ids.includes(id));
  return same ? [...saved] : ids;
}

/** A copy of the order with the item at `from` moved to `to` (clamped to the list). */
export function moveItemTo(order: number[], from: number, to: number): number[] {
  if (from < 0 || from >= order.length) return [...order];
  const target = Math.max(0, Math.min(order.length - 1, to));
  const next = [...order];
  const [item] = next.splice(from, 1);
  next.splice(target, 0, item);
  return next;
}

/** A copy of the order with the item at `index` moved one place up (-1) or down (+1). */
export function moveItem(order: number[], index: number, delta: -1 | 1): number[] {
  return moveItemTo(order, index, index + delta);
}

/** The matching answers with one left item set (or cleared, for an empty match). */
export function setPair(pairs: PairMap, questionId: number, optionId: number, match: string): PairMap {
  const forQuestion = { ...(pairs[questionId] ?? {}) };
  if (match === "") delete forQuestion[optionId];
  else forQuestion[optionId] = match;
  return { ...pairs, [questionId]: forQuestion };
}

/** The pairs the student made for a matching question, in left-item order. */
export function pairsFor(question: AnswerableQuestion, pairs: PairMap): MatchPair[] {
  const chosen = pairs[question.id] ?? {};
  const allowed = question.matches ? new Set(question.matches) : null;
  return (question.options ?? [])
    .filter((o) => typeof chosen[o.id] === "string" && chosen[o.id] !== "" && (!allowed || allowed.has(chosen[o.id])))
    .map((o) => ({ option_id: o.id, match: chosen[o.id] }));
}

/**
 * Has the student answered this question? An ordering question always holds a
 * full order (the one it arrived in until moved), so it counts as answered.
 * A matching question needs a match for every left item.
 */
export function isAnswered(question: AnswerableQuestion, selected: Record<number, number[]>, typed: Record<number, string> = {}, pairs: PairMap = {}): boolean {
  switch (question.question_type) {
    case "fill_blank":
      return (typed[question.id] ?? "").trim() !== "";
    case "ordering":
      return (question.options ?? []).length > 0;
    case "matching": {
      const options = question.options ?? [];
      return options.length > 0 && pairsFor(question, pairs).length === options.length;
    }
    default:
      return (selected[question.id] ?? []).length > 0;
  }
}

/** How many of these questions are answered. */
export function answeredQuestionCount(questions: AnswerableQuestion[], selected: Record<number, number[]>, typed: Record<number, string> = {}, pairs: PairMap = {}): number {
  return questions.filter((q) => isAnswered(q, selected, typed, pairs)).length;
}

export interface AnswerBody {
  question_id: number;
  time_taken_seconds?: number;
  selected_option_ids?: number[];
  answer_text?: string | null;
  pairs?: MatchPair[];
}

/** What the API wants for one question, for both saving one answer and submitting. */
export function queueAnswerPayload(queue: Record<number, AnswerBody>, body: AnswerBody): Record<number, AnswerBody> {
  return { ...queue, [body.question_id]: body };
}

export function removeQueuedAnswerPayload(queue: Record<number, AnswerBody>, body: AnswerBody): Record<number, AnswerBody> {
  const current = queue[body.question_id];
  if (!current || JSON.stringify(current) !== JSON.stringify(body)) return queue;
  const next = { ...queue };
  delete next[body.question_id];
  return next;
}

export function answerPayload(question: AnswerableQuestion, selected: Record<number, number[]>, typed: Record<number, string>, pairs: PairMap = {}, timeTakenSeconds?: number): AnswerBody {
  const timing = timeTakenSeconds === undefined ? {} : { time_taken_seconds: Math.max(0, Math.floor(timeTakenSeconds)) };
  switch (question.question_type) {
    case "fill_blank": {
      const text = (typed[question.id] ?? "").trim();
      return { question_id: question.id, ...timing, selected_option_ids: [], answer_text: text || null };
    }
    case "ordering":
      return { question_id: question.id, ...timing, selected_option_ids: orderFor(question, selected) };
    case "matching":
      return { question_id: question.id, ...timing, pairs: pairsFor(question, pairs) };
    default:
      return { question_id: question.id, ...timing, selected_option_ids: selected[question.id] ?? [] };
  }
}

type SavedRow = {
  question_id: number | string;
  selected_option_ids?: number[] | null;
  answer_text?: string | null;
  answer_pairs?: Array<{ option_id?: number | string; match?: string | null }> | null;
  time_taken_seconds?: number | string | null;
};

/** Answers the server kept for an attempt in progress: picks (or the saved order), typed text and matching pairs. */
export function restoreSaved(saved: SavedRow[] | undefined): {
  selected: Record<number, number[]>;
  typed: Record<number, string>;
  pairs: PairMap;
  usedMs: Record<number, number>;
} {
  const selected: Record<number, number[]> = {};
  const typed: Record<number, string> = {};
  const pairs: PairMap = {};
  const usedMs: Record<number, number> = {};
  (saved ?? []).forEach((answer) => {
    const id = Number(answer.question_id);
    selected[id] = (answer.selected_option_ids ?? []).map(Number);
    const seconds = Number(answer.time_taken_seconds ?? 0);
    if (Number.isFinite(seconds) && seconds > 0) usedMs[id] = Math.floor(seconds * 1000);
    if (answer.answer_text) typed[id] = answer.answer_text;
    if (Array.isArray(answer.answer_pairs) && answer.answer_pairs.length > 0) {
      const map: Record<number, string> = {};
      for (const pair of answer.answer_pairs) {
        const optionId = Number(pair?.option_id);
        if (Number.isFinite(optionId) && typeof pair?.match === "string" && pair.match !== "") map[optionId] = pair.match;
      }
      pairs[id] = map;
    }
  });
  return { selected, typed, pairs, usedMs };
}

/** Seconds left on a question's own time limit; null when it has none. */
export function questionSecondsLeft(limitSeconds: number | null | undefined, usedMs: number, enteredAtMs: number | null, nowMs: number): number | null {
  if (!limitSeconds || limitSeconds <= 0) return null;
  const running = enteredAtMs === null ? 0 : Math.max(0, nowMs - enteredAtMs);
  return Math.max(0, Math.ceil((limitSeconds * 1000 - usedMs - running) / 1000));
}

/** "0:45" style countdown for a question timer. */
export function formatQuestionTimer(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return "";
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export type Difficulty = "easy" | "medium" | "hard";

/** "Easy", "Medium" or "Hard"; null for anything else. */
export function difficultyLabel(value: string | null | undefined): string | null {
  const v = (value ?? "").toLowerCase();
  return v === "easy" ? "Easy" : v === "medium" ? "Medium" : v === "hard" ? "Hard" : null;
}

export interface QuizVideo { provider?: string | null; id?: string | null; url?: string | null }

/**
 * The iframe address for a question video, built only from the provider and a
 * checked id (never from the stored url). Null when either is not valid.
 */
export function videoEmbedSrc(video: QuizVideo | null | undefined): string | null {
  const id = typeof video?.id === "string" ? video.id.trim() : "";
  if (video?.provider === "youtube" && /^[A-Za-z0-9_-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
  if (video?.provider === "vimeo" && /^\d{5,12}$/.test(id)) return `https://player.vimeo.com/video/${id}`;
  return null;
}

const QUIZ_AUDIO_PATH = /(?:^|\/storage\/)(standalone-quizzes\/[A-Za-z0-9_-]+\.(?:mp3|ogg|wav|m4a|webm))$/i;

/**
 * Where to load question audio from. Stored quiz audio always loads from the
 * configured backend (the API can send an http URL behind a proxy); any other
 * value must be an http(s) URL or a site path.
 */
export function quizAudioUrl(src: string | null | undefined, backendOrigin: string): string | null {
  const value = (src ?? "").trim();
  if (!value) return null;
  const stored = value.match(QUIZ_AUDIO_PATH);
  if (stored) return `${backendOrigin.replace(/\/+$/, "")}/storage/${stored[1]}`;
  if (/^https?:\/\//i.test(value)) return value;
  // A site path only: "//host" and "/\\host" would load from another host.
  return /^\/(?![/\\])/.test(value) ? value : null;
}

/** Matching text as the server compares it: case, extra spaces and a trailing full stop ignored. */
export function normalizeMatch(text: string | null | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim().toLowerCase().replace(/[. ]+$/, "");
}

export interface OrderReviewRow<T> { option: T; position: number; inPlace: boolean | null }

/**
 * The student's order next to the right one. `options` arrive in the student's
 * order; `correctOrder` (option ids) is sent only when the quiz shows answers.
 */
export function reviewOrder<T extends { id: number }>(options: T[], correctOrder: number[] | null | undefined): { yours: OrderReviewRow<T>[]; correct: T[] | null } {
  const byId = new Map(options.map((o) => [o.id, o]));
  const correct = Array.isArray(correctOrder) && correctOrder.length > 0 ? correctOrder.map((id) => byId.get(Number(id))).filter((o): o is T => !!o) : null;
  return {
    yours: options.map((option, i) => ({ option, position: i + 1, inPlace: correct ? correct[i]?.id === option.id : null })),
    correct,
  };
}

export interface PairReviewRow<T> { option: T; given: string | null; correct: string | null; isRight: boolean | null }

/** Each left item with the match the student chose and, when shown, the right one. */
export function reviewPairs<T extends { id: number }>(
  options: T[],
  answerPairs: Array<{ option_id: number | string; match?: string | null }> | null | undefined,
  correctPairs: Array<{ option_id: number | string; match?: string | null }> | null | undefined
): PairReviewRow<T>[] {
  const given = new Map((answerPairs ?? []).map((p) => [Number(p.option_id), p.match ?? null]));
  const showCorrect = Array.isArray(correctPairs);
  const right = new Map((correctPairs ?? []).map((p) => [Number(p.option_id), p.match ?? null]));
  return options.map((option) => {
    const mine = given.get(option.id) || null;
    const expected = right.get(option.id) || null;
    let isRight: boolean | null = null;
    if (showCorrect) isRight = expected === null ? null : mine !== null && normalizeMatch(mine) === normalizeMatch(expected);
    return { option, given: mine, correct: expected, isRight };
  });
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

/** One open quiz as the homepage shows it (from GET /standalone-quizzes/public). */
export interface HubQuizCard {
  id: number;
  title: string;
  description: string | null;
  questions: number;
  durationSeconds: number | null;
  xpReward: number;
  league: HubLeague | null;
  endsAt: string | null;
}

/**
 * The open quizzes in a public list response, which is a paginator
 * (`{ data: { data: [...] } }`) or a bare list (`{ data: [...] }`). Rows
 * without an id or title are skipped; at most `limit` are kept.
 */
export function publicQuizCards(response: unknown, limit = 6): HubQuizCard[] {
  const outer = (response as { data?: unknown } | null | undefined)?.data;
  const rows = Array.isArray(outer) ? outer : (outer as { data?: unknown } | null | undefined)?.data;
  if (!Array.isArray(rows)) return [];
  const cards: HubQuizCard[] = [];
  for (const row of rows) {
    const quiz = row as Record<string, unknown> | null;
    const id = Number(quiz?.id);
    const title = typeof quiz?.title === "string" ? quiz.title.trim() : "";
    if (!Number.isFinite(id) || id <= 0 || !title) continue;
    const league = quiz?.league as { id?: unknown; name?: unknown } | null | undefined;
    const duration = Number(quiz?.duration_seconds);
    cards.push({
      id,
      title,
      description: typeof quiz?.description === "string" && quiz.description.trim() ? quiz.description.trim() : null,
      questions: Math.max(0, Number(quiz?.questions_count) || 0),
      durationSeconds: Number.isFinite(duration) && duration > 0 ? duration : null,
      xpReward: Math.max(0, Number(quiz?.xp_reward) || 0),
      league: league && Number(league.id) > 0 && typeof league.name === "string" ? { id: Number(league.id), name: league.name } : null,
      endsAt: typeof quiz?.ends_at === "string" ? quiz.ends_at : null,
    });
    if (cards.length >= limit) break;
  }
  return cards;
}

/** "10 min", "1 min 30 s" or "45 s" for a quiz's time limit; null when untimed. */
export function quizTimeLabel(seconds: number | null | undefined): string | null {
  const s = Math.floor(Number(seconds) || 0);
  if (s <= 0) return null;
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return rest ? `${m} min ${rest} s` : `${m} min`;
}

/** What the Quiz Hub knows about a student's day streak. */
export interface HubStreakState {
  daily_participation_current?: number | null;
  played_today?: boolean | null;
}

/**
 * The Quiz Hub's opening line: where the student's day streak stands today,
 * worded from the streak itself and nothing else.
 */
export function streakHeadline(streak: HubStreakState | null | undefined): string {
  if (!streak) return "Play quizzes, earn XP and climb your league.";
  const days = Math.max(0, Math.floor(Number(streak.daily_participation_current) || 0));
  if (streak.played_today) {
    return days > 1 ? `You've kept your streak going for ${days} days.` : "Your streak starts today.";
  }
  return days > 0 ? `Play a quiz today to keep your ${days}-day streak.` : "Play a quiz today to start a streak.";
}

/** The first quiz in the list that the student hasn't finished yet, or null. */
export function nextQuizOf<T extends { id: number }>(quizzes: T[], finished: Set<number>): T | null {
  return quizzes.find((quiz) => !finished.has(quiz.id)) ?? null;
}

/** A league in the Quiz Hub list. */
export interface HubLeagueItem {
  id: number;
  name: string;
  icon: string | null;
  members: number;
  quizzes: number;
  joined: boolean;
}

/**
 * Leagues for the Quiz Hub list from GET /leagues (either `data.leagues` or a
 * bare array): the student's leagues first, then by tier and name.
 */
export function hubLeagues(response: unknown, joinedIds: Iterable<number> = []): HubLeagueItem[] {
  const body = (response ?? {}) as { data?: unknown; leagues?: unknown };
  const data = body.data as { leagues?: unknown; my_memberships?: unknown } | unknown[] | undefined;
  const raw = Array.isArray(data)
    ? data
    : Array.isArray((data as { leagues?: unknown })?.leagues)
      ? ((data as { leagues: unknown[] }).leagues)
      : Array.isArray(body.leagues)
        ? (body.leagues as unknown[])
        : Array.isArray(response)
          ? (response as unknown[])
          : [];
  const mine = new Set<number>([...joinedIds].map(Number));
  const fromBody = (data as { my_memberships?: unknown })?.my_memberships;
  if (Array.isArray(fromBody)) fromBody.forEach((id) => mine.add(Number(id)));

  return (raw as Record<string, unknown>[])
    .filter((l) => l && Number.isFinite(Number(l.id)) && l.is_active !== false)
    .map((l, i) => ({
      item: {
        id: Number(l.id),
        name: String(l.name ?? "League"),
        icon: typeof l.icon === "string" && l.icon.trim() ? l.icon : null,
        members: Number(l.members_count ?? 0) || 0,
        quizzes: Number(l.quizzes_count ?? 0) || 0,
        joined: mine.has(Number(l.id)),
      },
      tier: Number(l.tier_order ?? i),
    }))
    .sort((a, b) => Number(b.item.joined) - Number(a.item.joined) || a.tier - b.tier || a.item.name.localeCompare(b.item.name))
    .map((x) => x.item);
}
