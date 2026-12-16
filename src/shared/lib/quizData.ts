/**
 * Pure helpers that read the backend's public quiz responses
 * (GET /v1/quizzes/public and /v1/quizzes/public/{id}) into the
 * QuizEngineQuiz shape the quiz pages render. Mirrors the browser-side
 * normalizer in apiClient (quizEngineApi), without its module state, so the
 * server can use it and it can be unit tested with `node --test`.
 */
import type { QuizEngineQuiz } from "./apiTypes";

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function str(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

/** One quiz item, or null when it has no id. */
export function normalizePublicQuiz(item: unknown, serverTime: string | null): QuizEngineQuiz | null {
  if (!isRecord(item) || item.id == null) return null;
  const expiresAt = str(item.active_until);
  const serverNow = serverTime ? new Date(serverTime).getTime() : null;
  // Countdown anchored to the server clock at response time; null when the
  // quiz has no window (always available), never guessed.
  const remaining =
    expiresAt && serverNow != null && !Number.isNaN(serverNow)
      ? Math.max(0, Math.round((new Date(expiresAt).getTime() - serverNow) / 1000))
      : null;
  const league = isRecord(item.league) && item.league.id != null
    ? { id: Number(item.league.id), name: String(item.league.name ?? "") }
    : null;
  const durationSeconds = Number(item.duration_seconds);

  return {
    id: String(item.id),
    title: str(item.exam_title)?.trim() || "Quiz",
    description: str(item.description),
    duration_minutes: Number(item.total_time) || 0,
    duration_seconds: Number.isFinite(durationSeconds) && item.duration_seconds != null ? durationSeconds : null,
    starts_at: str(item.active_from),
    expires_at: expiresAt,
    server_time: serverTime ?? undefined,
    remaining_availability: remaining,
    total_questions: Number(item.questions_count) || 0,
    availability: str(item.availability) ?? "active",
    league,
    is_member: Boolean(item.is_member),
    // Public responses carry no per-student state.
    my_attempt: null,
  };
}

function serverTimeOf(json: Json, inner: unknown): string | null {
  return str(json.server_time) ?? (isRecord(inner) ? str(inner.server_time) : null);
}

export interface PublicQuizPage {
  quizzes: QuizEngineQuiz[];
  meta: { current_page: number; last_page: number; per_page: number; total: number } | null;
}

/** The quizzes of a GET /v1/quizzes/public response (paginator or bare list). */
export function extractPublicQuizList(json: unknown): PublicQuizPage {
  if (!isRecord(json)) return { quizzes: [], meta: null };
  const raw = json.data;
  const items = isRecord(raw) && Array.isArray(raw.data) ? raw.data : Array.isArray(raw) ? raw : [];
  const serverTime = serverTimeOf(json, raw);
  const quizzes = items
    .map((item) => normalizePublicQuiz(item, serverTime))
    .filter((q): q is QuizEngineQuiz => q !== null);
  const meta =
    isRecord(raw) && Array.isArray(raw.data) && raw.current_page != null
      ? {
          current_page: Number(raw.current_page),
          last_page: Number(raw.last_page),
          per_page: Number(raw.per_page),
          total: Number(raw.total),
        }
      : null;
  return { quizzes, meta };
}

/** The quiz in a GET /v1/quizzes/public/{id} response, or null. */
export function extractPublicQuiz(json: unknown): QuizEngineQuiz | null {
  if (!isRecord(json)) return null;
  const raw = json.data;
  const item = isRecord(raw) && isRecord(raw.quiz) ? raw.quiz : raw;
  return normalizePublicQuiz(item, serverTimeOf(json, raw));
}

/** "10 questions, 15 minutes" style facts for a quiz description, from real numbers only. */
export function quizFacts(quiz: Pick<QuizEngineQuiz, "total_questions" | "duration_seconds" | "duration_minutes">): string {
  const parts: string[] = [];
  if (quiz.total_questions > 0) {
    parts.push(`${quiz.total_questions} question${quiz.total_questions === 1 ? "" : "s"}`);
  }
  const seconds = quiz.duration_seconds ?? (quiz.duration_minutes ? quiz.duration_minutes * 60 : 0);
  if (seconds > 0) {
    const minutes = Math.max(1, Math.round(seconds / 60));
    parts.push(`${minutes} minute${minutes === 1 ? "" : "s"}`);
  }
  return parts.join(", ");
}

/**
 * A quiz time as students in Ethiopia read it, e.g. "Dec 16, 9:00 AM".
 * Quiz times are stored in UTC; we always show them in Africa/Addis_Ababa
 * (UTC+3, no daylight saving) so the server and browser agree whatever zone
 * the device is set to. Returns null for a missing or bad time.
 */
export function formatQuizTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Addis_Ababa",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

/** "Opens Dec 16, 9:00 AM" for an upcoming quiz, or "Opens soon" without a time. */
export function opensLabel(startsAt: string | null | undefined): string {
  const when = formatQuizTime(startsAt);
  return when ? `Opens ${when}` : "Opens soon";
}
