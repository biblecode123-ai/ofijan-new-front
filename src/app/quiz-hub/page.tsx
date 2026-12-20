"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, Clock, Crown, Flame, GripVertical, Lightbulb, Play, RefreshCw, Snowflake, Timer, Trophy, X, Zap } from "lucide-react";
import { fetchAPI } from "@shared/lib/apiClient";
import { BACKEND_URL } from "@shared/lib/config";
import { useAuth } from "@shared/contexts/AuthContext";
import { formatCountdown, formatDuration, ordinal } from "@shared/lib/quizLeague";
import MathText from "@shared/components/MathText";
import QuizChart from "@shared/components/quiz/QuizChart";
import QuizTable from "@shared/components/quiz/QuizTable";
import type { QuizMedia } from "@shared/lib/quizChart";
import {
  answeredQuestionCount,
  answerPayload,
  attemptSecondsLeft,
  difficultyLabel,
  finishedQuizIds,
  formatQuestionTimer,
  isAnswered,
  leaguesOf,
  moveItemTo,
  orderFor,
  questionSecondsLeft,
  quizAudioUrl,
  quizImageUrl,
  restoreSaved,
  reviewOrder,
  reviewPairs,
  setPair,
  toggleSelection,
  videoEmbedSrc,
  xpLines,
  xpTotal,
  type AnswerBody,
  type HubGamification,
  type HubLeague,
  type MatchPair,
  type PairMap,
  type QuestionType,
  type QuizVideo,
} from "@shared/lib/quizHub";

type QuizCard = {
  id: number;
  title: string;
  description?: string | null;
  quiz_type: string;
  duration_seconds?: number | null;
  questions_count: number;
  xp_reward?: number;
  league_id?: number | null;
  league?: HubLeague | null;
  ends_at?: string | null;
};
type QuizOption = { id: number; text: string; image?: string | null };
/** Chart, table, video and audio a question can carry. */
type PlayerMedia = QuizMedia & { video?: QuizVideo | null; audio_url?: string | null };
/** Image, passage and media a question can carry (built in the CMS). */
type RichContent = { question_image?: string | null; passage_title?: string | null; passage?: string | null; media?: PlayerMedia | null };
/** Difficulty, tags and hint from the pro quiz editor. */
type ProFields = { difficulty?: string | null; tags?: string[] | null; hint?: string | null };
type QuizQuestion = RichContent &
  ProFields & {
    id: number;
    question_text: string;
    question_type: QuestionType;
    points: number;
    options: QuizOption[];
    /** Right-hand choices of a matching question, mixed up. */
    matches?: string[];
    time_limit_seconds?: number | null;
  };
type QuizAnswer = RichContent & ProFields & {
  question_id: number;
  question_text: string;
  question_type?: QuestionType;
  is_correct: boolean;
  explanation?: string | null;
  options?: QuizOption[];
  correct_option_ids?: number[];
  selected_option_ids?: number[];
  answer_text?: string | null;
  accepted_answers?: string[];
  matches?: string[];
  answer_pairs?: MatchPair[];
  correct_order?: number[];
  correct_pairs?: MatchPair[];
};
type QuizResult = {
  attempt_id: number;
  quiz_id?: number;
  league_id?: number | null;
  score: number;
  max_score: number;
  correct_count: number;
  total_questions: number;
  duration_seconds: number;
  gamification?: HubGamification;
  answers: QuizAnswer[];
};
type StreakInfo = {
  daily_participation_current?: number;
  daily_participation_best?: number;
  consecutive_correct_current?: number;
  consecutive_correct_best?: number;
  played_today?: boolean;
  is_at_risk?: boolean;
  freezes_available?: number;
  freezes_max?: number;
  total_xp?: number;
};
type BoardRow = { rank: number; user_id: number; name: string; total_xp: number; is_current_user?: boolean };
type PodiumRow = { rank: number; user_id: number; name: string; correct_answers: number; total_questions: number; time_used_seconds?: number; is_current_user?: boolean };
type Podium = { total_players: number; rows: PodiumRow[]; me: PodiumRow | null };
type Period = "daily" | "weekly" | "all_time";

const PERIODS: { key: Period; label: string }[] = [
  { key: "daily", label: "Today" },
  { key: "weekly", label: "This week" },
  { key: "all_time", label: "All time" },
];

type HistoryRow = { id: number; quiz_id?: number | string; status?: string; started_at?: string | null; total_questions?: number; quiz?: { title?: string } | null };
type SavedAnswer = { question_id: number | string; selected_option_ids?: number[]; answer_text?: string | null; answer_pairs?: MatchPair[] | null };
type AttemptResponse = {
  attempt?: { id: number; started_at?: string | null };
  quiz?: { duration_seconds?: number | null };
  questions?: QuizQuestion[];
  saved_answers?: SavedAnswer[];
};
type Envelope<T> = { data?: T | { data?: T } } | null | undefined;

/** Rows from `{ data: [...] }` or a paginated `{ data: { data: [...] } }`. */
function rowsOf<T>(response: Envelope<T[]>): T[] {
  const outer = response?.data;
  const rows = Array.isArray(outer) ? outer : (outer as { data?: T[] } | undefined)?.data;
  return Array.isArray(rows) ? rows : [];
}


export default function QuizHubPage() {
  const router = useRouter();
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizCard[]>([]);
  const [finished, setFinished] = useState<Set<number>>(new Set());
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [period, setPeriod] = useState<Period>("weekly");
  const [board, setBoard] = useState<BoardRow[]>([]);
  const [leagueFilter, setLeagueFilter] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeQuiz, setActiveQuiz] = useState<QuizCard | null>(null);
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<Record<number, number[]>>({});
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [pairs, setPairs] = useState<PairMap>({});
  // Per-question time limits: time spent on each question before, when the
  // current one was opened, and the questions whose time ran out.
  const [usedMs, setUsedMs] = useState<Record<number, number>>({});
  const [enteredAt, setEnteredAt] = useState<number | null>(null);
  const [expired, setExpired] = useState<Record<number, boolean>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [podium, setPodium] = useState<Podium | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const submittedRef = useRef(false);

  const loadBoard = useCallback(async (which: Period) => {
    try {
      const response = await fetchAPI<{ data?: BoardRow[] }>(`/standalone-quizzes/leaderboard?period=${which}`);
      setBoard(Array.isArray(response?.data) ? response.data.slice(0, 10) : []);
    } catch {
      setBoard([]);
    }
  }, []);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [response, streakResponse, historyResponse] = await Promise.all([
        fetchAPI<Envelope<QuizCard[]>>("/standalone-quizzes"),
        fetchAPI<{ data?: StreakInfo }>("/standalone-quizzes/my/streak").catch(() => null),
        fetchAPI<Envelope<HistoryRow[]>>("/standalone-quizzes/history").catch(() => null),
      ]);
      setQuizzes(rowsOf(response));
      setStreak(streakResponse?.data ?? null);
      setFinished(finishedQuizIds(rowsOf(historyResponse)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Quizzes could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) router.replace("/login?redirect=%2Fquiz-hub");
    if (!authLoading && isLoggedIn) void loadQuizzes();
  }, [authLoading, isLoggedIn, router, loadQuizzes]);

  useEffect(() => {
    if (isLoggedIn) void loadBoard(period);
  }, [isLoggedIn, period, loadBoard]);

  // Pick up an attempt left in progress (page reload or another device).
  useEffect(() => {
    if (!isLoggedIn || loading || activeQuiz || result) return;
    let cancelled = false;
    const resumeInProgress = async () => {
      try {
        const historyResponse = await fetchAPI<Envelope<HistoryRow[]>>("/standalone-quizzes/history");
        const inProgress = rowsOf(historyResponse).find((item) => item.status === "in_progress");
        if (!inProgress) return;
        const response = await fetchAPI<AttemptResponse>(`/standalone-quizzes/attempts/${inProgress.id}`);
        if (cancelled || !response?.questions) return;
        const quiz: QuizCard = quizzes.find((item) => item.id === Number(inProgress.quiz_id)) ?? {
          id: Number(inProgress.quiz_id),
          title: inProgress.quiz?.title ?? "Continue your quiz",
          quiz_type: "practice",
          questions_count: Number(inProgress.total_questions ?? response.questions.length),
          duration_seconds: response?.quiz?.duration_seconds ?? null,
        };
        const restored = restoreSaved(response.saved_answers);
        submittedRef.current = false;
        setActiveQuiz(quiz);
        setAttemptId(Number(inProgress.id));
        setStartedAt(inProgress.started_at ?? response?.attempt?.started_at ?? null);
        setQuestions(response.questions);
        setSelected(restored.selected);
        setTyped(restored.typed);
        setPairs(restored.pairs);
        setCurrent(0);
        setUsedMs({});
        setExpired({});
        setEnteredAt(Date.now());
      } catch {
        // Keep the Quiz Hub usable if history cannot be reached.
      }
    };
    void resumeInProgress();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, loading, activeQuiz, result, quizzes]);

  const secondsLeft = activeQuiz && !result ? attemptSecondsLeft(startedAt, activeQuiz.duration_seconds, now) : null;
  const currentQuestion = activeQuiz && !result ? questions[Math.min(current, questions.length - 1)] : undefined;
  const questionLeft =
    currentQuestion && !expired[currentQuestion.id]
      ? questionSecondsLeft(currentQuestion.time_limit_seconds, usedMs[currentQuestion.id] ?? 0, enteredAt, now)
      : null;
  const timed = Boolean(activeQuiz?.duration_seconds) || questions.some((q) => (q.time_limit_seconds ?? 0) > 0);

  const startQuiz = async (quiz: QuizCard) => {
    setError("");
    try {
      const response = await fetchAPI<AttemptResponse>(`/standalone-quizzes/${quiz.id}/start`, { method: "POST" });
      const restored = restoreSaved(response?.saved_answers);
      submittedRef.current = false;
      setActiveQuiz({ ...quiz, duration_seconds: response?.quiz?.duration_seconds ?? quiz.duration_seconds });
      setAttemptId(response?.attempt?.id ?? null);
      setStartedAt(response?.attempt?.started_at ?? new Date().toISOString());
      setQuestions(response?.questions ?? []);
      setSelected(restored.selected);
      setTyped(restored.typed);
      setPairs(restored.pairs);
      setCurrent(0);
      setUsedMs({});
      setExpired({});
      setEnteredAt(Date.now());
      setNow(Date.now());
      setResult(null);
      setPodium(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start this quiz.");
    }
  };

  /** Keep one answer on the server so a reload or another device picks it up. */
  const saveAnswer = (body: AnswerBody) => {
    if (!attemptId) return;
    void fetchAPI(`/standalone-quizzes/attempts/${attemptId}/answers`, {
      method: "POST",
      body: JSON.stringify(body),
    }).catch((e) => setError(e instanceof Error ? e.message : "Your answer could not be saved. Check your connection."));
  };

  const pick = (question: QuizQuestion, optionId: number) => {
    if (expired[question.id]) return;
    const next = toggleSelection(question.question_type, selected[question.id] ?? [], optionId);
    setSelected((previous) => ({ ...previous, [question.id]: next }));
    saveAnswer({ question_id: question.id, selected_option_ids: next });
  };

  const type = (question: QuizQuestion, text: string) => {
    if (expired[question.id]) return;
    setTyped((previous) => ({ ...previous, [question.id]: text }));
  };

  /** Save a typed answer when the student leaves the box, so a reload keeps it. */
  const saveTyped = (question: QuizQuestion) => {
    if (expired[question.id]) return;
    saveAnswer(answerPayload(question, selected, typed, pairs));
  };

  /** Move an item of an ordering question and save the whole new order. */
  const reorder = (question: QuizQuestion, from: number, to: number) => {
    if (expired[question.id]) return;
    const nextSelected = { ...selected, [question.id]: moveItemTo(orderFor(question, selected), from, to) };
    setSelected(nextSelected);
    saveAnswer(answerPayload(question, nextSelected, typed, pairs));
  };

  /** Match a left item to a right-hand choice ("" clears it) and save the pairs. */
  const match = (question: QuizQuestion, optionId: number, value: string) => {
    if (expired[question.id]) return;
    const nextPairs = setPair(pairs, question.id, optionId, value);
    setPairs(nextPairs);
    saveAnswer(answerPayload(question, selected, typed, nextPairs));
  };

  /** Open another question, counting the time spent on the one being left. */
  const goTo = (index: number) => {
    const target = Math.max(0, Math.min(questions.length - 1, index));
    if (target === current) return;
    const t = Date.now();
    const leaving = questions[current];
    if (leaving && enteredAt !== null) {
      const spent = Math.max(0, t - enteredAt);
      setUsedMs((previous) => ({ ...previous, [leaving.id]: (previous[leaving.id] ?? 0) + spent }));
    }
    setEnteredAt(t);
    setNow(t);
    setCurrent(target);
  };

  // Once a second: move the clocks on, and when the open question's own time
  // runs out, save what it holds, lock it and go on to the next question.
  const onTick = useEffectEvent((t: number) => {
    setNow(t);
    const question = questions[current];
    if (!question || result || submittedRef.current || expired[question.id]) return;
    if (questionSecondsLeft(question.time_limit_seconds, usedMs[question.id] ?? 0, enteredAt, t) !== 0) return;
    setExpired((previous) => ({ ...previous, [question.id]: true }));
    if (isAnswered(question, selected, typed, pairs)) saveAnswer(answerPayload(question, selected, typed, pairs));
    if (current < questions.length - 1) goTo(current + 1);
  });

  useEffect(() => {
    if (!activeQuiz || result || !timed) return;
    const t = setInterval(() => onTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [activeQuiz, result, timed]);

  const submitQuiz = useCallback(async () => {
    if (!attemptId || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      const answers = questions.map((question) => answerPayload(question, selected, typed, pairs));
      const response = await fetchAPI<{ result?: QuizResult }>(`/standalone-quizzes/attempts/${attemptId}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      const done: QuizResult | null = response?.result ?? null;
      setResult(done);
      const quizId = done?.quiz_id ?? activeQuiz?.id;
      if (quizId) {
        fetchAPI<{ data?: Podium }>(`/standalone-quizzes/${quizId}/leaderboard?limit=10`)
          .then((r) => setPodium(r?.data ?? null))
          .catch(() => setPodium(null));
      }
      void loadBoard(period);
    } catch (e) {
      submittedRef.current = false;
      setError(e instanceof Error ? e.message : "Could not submit your answers.");
    } finally {
      setSubmitting(false);
    }
  }, [attemptId, questions, selected, typed, pairs, activeQuiz, loadBoard, period]);

  // Time's up: hand in what the student has.
  useEffect(() => {
    if (secondsLeft === 0 && attemptId && !result && !submittedRef.current) void submitQuiz();
  }, [secondsLeft, attemptId, result, submitQuiz]);

  const backToHub = () => {
    setActiveQuiz(null);
    setAttemptId(null);
    setQuestions([]);
    setResult(null);
    setPodium(null);
    void loadQuizzes();
  };

  const leagues = useMemo(() => leaguesOf(quizzes), [quizzes]);
  const shown = leagueFilter ? quizzes.filter((q) => q.league?.id === leagueFilter) : quizzes;

  if (authLoading || (!isLoggedIn && !user)) return <main className="mx-auto max-w-5xl p-6">Loading your quiz space…</main>;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!activeQuiz && !result && (
        <>
          <header className="rounded-2xl bg-gradient-to-br from-violet-950 via-violet-800 to-fuchsia-700 p-6 text-white sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-wider text-violet-200">Ofijan · Quiz Hub</p>
            <h1 className="mt-2 text-3xl font-bold">Play quizzes, earn XP, climb your league</h1>
            <p className="mt-2 max-w-xl text-sm text-violet-100">
              Every correct answer earns XP. Finish fast and get answers right in a row for bonuses. Quizzes in a league count toward
              that league&apos;s board.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <StatPill icon={<Zap size={18} />} label="Total XP" value={`${streak?.total_xp ?? 0}`} />
              <StatPill
                icon={<Flame size={18} className={streak?.played_today ? "text-orange-300" : "text-violet-200"} />}
                label={streak?.is_at_risk ? "Streak at risk: play today" : streak?.played_today ? "Streak, played today" : "Day streak"}
                value={`${streak?.daily_participation_current ?? 0} ${(streak?.daily_participation_current ?? 0) === 1 ? "day" : "days"}`}
              />
              <StatPill
                icon={<Snowflake size={18} />}
                label="Streak freezes"
                value={streak?.freezes_max ? `${streak?.freezes_available ?? 0} of ${streak.freezes_max}` : `${streak?.freezes_available ?? 0}`}
              />
            </div>
          </header>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="space-y-4 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">Quizzes</h2>
                <button onClick={() => void loadQuizzes()} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>
              {leagues.length > 0 && (
                <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by league">
                  <FilterChip active={leagueFilter === null} onClick={() => setLeagueFilter(null)}>
                    All
                  </FilterChip>
                  {leagues.map((l) => (
                    <FilterChip key={l.id} active={leagueFilter === l.id} onClick={() => setLeagueFilter(l.id)}>
                      {l.name}
                    </FilterChip>
                  ))}
                </div>
              )}
              {loading ? (
                <p className="text-sm text-gray-500">Loading quizzes…</p>
              ) : shown.length === 0 ? (
                <p className="rounded-xl border p-6 text-sm text-gray-500">No quizzes are open right now. Check back soon.</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {shown.map((quiz) => {
                    const done = finished.has(quiz.id);
                    return (
                      <article key={quiz.id} className="flex flex-col rounded-xl border bg-white p-5 shadow-sm" data-testid={`hub-quiz-${quiz.id}`}>
                        <div className="flex flex-wrap items-center gap-2">
                          {quiz.league ? (
                            <Link
                              href={`/leagues/${quiz.league.id}`}
                              className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700"
                            >
                              <Crown size={12} /> {quiz.league.name}
                            </Link>
                          ) : (
                            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">Practice</span>
                          )}
                          {done && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                              <Check size={12} /> Done
                            </span>
                          )}
                        </div>
                        <h3 className="mt-3 text-lg font-bold">{quiz.title}</h3>
                        {quiz.description && <p className="mt-1 line-clamp-2 text-sm text-gray-600">{quiz.description}</p>}
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                          <span>{quiz.questions_count} questions</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} />
                            {quiz.duration_seconds ? formatDuration(quiz.duration_seconds) : "No time limit"}
                          </span>
                          {quiz.xp_reward ? <span>+{quiz.xp_reward} XP for finishing</span> : null}
                        </div>
                        <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                          <span className="text-xs text-gray-500">{done ? "Replays keep your streak but earn no XP." : "XP for every correct answer"}</span>
                          <button
                            onClick={() => void startQuiz(quiz)}
                            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white"
                          >
                            <Play size={15} /> {done ? "Play again" : "Start"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <aside className="space-y-3">
              <BoardCard rows={board} period={period} onPeriod={setPeriod} />
              {streak && (
                <div className="rounded-xl border bg-white p-4 text-sm">
                  <p className="font-semibold">Your records</p>
                  <p className="mt-2 flex justify-between text-gray-600">
                    <span>Best day streak</span>
                    <strong>{streak.daily_participation_best ?? 0}</strong>
                  </p>
                  <p className="mt-1 flex justify-between text-gray-600">
                    <span>Correct in a row now</span>
                    <strong>{streak.consecutive_correct_current ?? 0}</strong>
                  </p>
                  <p className="mt-1 flex justify-between text-gray-600">
                    <span>Best run of correct answers</span>
                    <strong>{streak.consecutive_correct_best ?? 0}</strong>
                  </p>
                </div>
              )}
            </aside>
          </div>
        </>
      )}

      {activeQuiz && !result && questions.length > 0 && (
        <PlayView
          quiz={activeQuiz}
          questions={questions}
          current={current}
          setCurrent={goTo}
          selected={selected}
          onPick={pick}
          typed={typed}
          onType={type}
          onTypedDone={saveTyped}
          pairs={pairs}
          onReorder={reorder}
          onMatch={match}
          expired={expired}
          questionLeft={questionLeft}
          secondsLeft={secondsLeft}
          submitting={submitting}
          onSubmit={() => void submitQuiz()}
        />
      )}

      {result && <ResultView result={result} quiz={activeQuiz} podium={podium} onBack={backToHub} />}
    </main>
  );
}

function StatPill({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/10 p-4 backdrop-blur">
      <div className="flex items-center gap-2 text-xs text-violet-100">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-2xl font-extrabold">{value}</div>
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm font-medium ${active ? "border-violet-700 bg-violet-700 text-white" : "bg-white hover:border-violet-300"}`}
    >
      {children}
    </button>
  );
}

function BoardCard({ rows, period, onPeriod }: { rows: BoardRow[]; period: Period; onPeriod: (p: Period) => void }) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <div className="flex items-center gap-2 font-semibold">
        <Trophy size={16} className="text-amber-500" /> XP leaderboard
      </div>
      <div className="mt-3 flex gap-1 rounded-lg bg-gray-100 p-1 text-xs">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => onPeriod(p.key)}
            className={`flex-1 rounded-md px-2 py-1 font-medium ${period === p.key ? "bg-white shadow-sm" : "text-gray-600"}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">No XP earned in this period yet. Play a quiz to take first place.</p>
      ) : (
        <ol className="mt-3 space-y-1">
          {rows.map((row) => (
            <li
              key={row.user_id}
              className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm ${row.is_current_user ? "bg-violet-50 font-semibold text-violet-800" : ""}`}
            >
              <span className="flex items-center gap-2">
                <span className="w-6 text-center text-xs font-bold text-gray-500">{row.rank <= 3 ? ["🥇", "🥈", "🥉"][row.rank - 1] : row.rank}</span>
                {row.is_current_user ? "You" : row.name}
              </span>
              <strong>{row.total_xp} XP</strong>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function PlayView({
  quiz,
  questions,
  current,
  setCurrent,
  selected,
  onPick,
  typed,
  onType,
  onTypedDone,
  pairs,
  onReorder,
  onMatch,
  expired,
  questionLeft,
  secondsLeft,
  submitting,
  onSubmit,
}: {
  quiz: QuizCard;
  questions: QuizQuestion[];
  current: number;
  setCurrent: (n: number) => void;
  selected: Record<number, number[]>;
  onPick: (q: QuizQuestion, optionId: number) => void;
  typed: Record<number, string>;
  onType: (q: QuizQuestion, text: string) => void;
  onTypedDone: (q: QuizQuestion) => void;
  pairs: PairMap;
  onReorder: (q: QuizQuestion, from: number, to: number) => void;
  onMatch: (q: QuizQuestion, optionId: number, match: string) => void;
  expired: Record<number, boolean>;
  questionLeft: number | null;
  secondsLeft: number | null;
  submitting: boolean;
  onSubmit: () => void;
}) {
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const question = questions[Math.min(current, questions.length - 1)];
  const answered = answeredQuestionCount(questions, selected, typed, pairs);
  const last = current >= questions.length - 1;
  const lowTime = secondsLeft !== null && secondsLeft <= 30;
  const locked = Boolean(expired[question.id]);
  const hintOpen = Boolean(openHints[question.id]);

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-violet-700">{quiz.league ? quiz.league.name : "Practice quiz"}</p>
          <h2 className="text-2xl font-bold">{quiz.title}</h2>
        </div>
        {secondsLeft !== null && (
          <span
            data-testid="quiz-timer"
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold tabular-nums ${lowTime ? "bg-red-100 text-red-700" : "bg-violet-50 text-violet-700"}`}
          >
            <Clock size={16} /> {formatCountdown(secondsLeft)}
          </span>
        )}
      </div>

      <div>
        <div className="flex justify-between text-xs text-gray-500">
          <span className="inline-flex items-center gap-2">
            Question {current + 1} of {questions.length}
            <DifficultyChip value={question.difficulty} />
          </span>
          <span>{answered} answered</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full bg-violet-600 transition-all" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
        </div>
      </div>

      <article className="rounded-2xl border bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">
            {question.points} {question.points === 1 ? "point" : "points"}
            {question.question_type === "multiple_choice" ? " · pick every correct answer" : ""}
            {question.question_type === "fill_blank" ? " · type your answer" : ""}
            {question.question_type === "ordering" ? " · put these in the right order" : ""}
            {question.question_type === "matching" ? " · match each item" : ""}
          </p>
          {locked ? (
            <span data-testid="question-timer" className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
              <Timer size={14} /> Time&apos;s up
            </span>
          ) : questionLeft !== null ? (
            <span
              data-testid="question-timer"
              aria-label={`Time left for this question: ${formatQuestionTimer(questionLeft)}`}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums ${questionLeft <= 5 ? "bg-red-100 text-red-700" : "bg-violet-50 text-violet-700"}`}
            >
              <Timer size={14} /> {formatQuestionTimer(questionLeft)}
            </span>
          ) : null}
        </div>
        <RichQuestion question={question} />
        {locked && (
          <p role="status" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            Time&apos;s up for this question. Your answer was kept and can&apos;t be changed now.
          </p>
        )}
        {question.question_type === "fill_blank" ? (
          <div className="mt-5">
            <label htmlFor={`answer-${question.id}`} className="text-sm font-medium text-gray-700">
              Your answer
            </label>
            <input
              id={`answer-${question.id}`}
              data-testid="fill-blank-input"
              value={typed[question.id] ?? ""}
              maxLength={500}
              autoComplete="off"
              disabled={locked}
              onChange={(e) => onType(question, e.target.value)}
              onBlur={() => onTypedDone(question)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  onTypedDone(question);
                  if (!last) setCurrent(current + 1);
                }
              }}
              className="mt-1 w-full rounded-xl border-2 border-gray-200 p-4 text-lg focus:border-violet-600 focus:outline-none disabled:bg-gray-50 disabled:text-gray-500"
              placeholder="Type it here"
            />
          </div>
        ) : question.question_type === "ordering" ? (
          <OrderingList question={question} order={orderFor(question, selected)} disabled={locked} onMove={(from, to) => onReorder(question, from, to)} />
        ) : question.question_type === "matching" ? (
          <MatchingList question={question} chosen={pairs[question.id] ?? {}} disabled={locked} onMatch={(optionId, value) => onMatch(question, optionId, value)} />
        ) : (
        <div className={`mt-5 grid gap-3 ${question.question_type === "true_false" ? "sm:grid-cols-2" : ""}`}>
          {question.options.map((option, optionIndex) => {
            const checked = (selected[question.id] ?? []).includes(option.id);
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={checked}
                disabled={locked}
                onClick={() => onPick(question, option.id)}
                className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left text-base transition disabled:cursor-not-allowed disabled:opacity-70 ${checked ? "border-violet-600 bg-violet-50" : "border-gray-200 hover:border-violet-300"}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${checked ? "bg-violet-600 text-white" : "border"}`}
                >
                  {String.fromCharCode(65 + optionIndex)}
                </span>
                <OptionContent option={option} />
              </button>
            );
          })}
        </div>
        )}
        {question.hint && (
          <div className="mt-5">
            <button
              type="button"
              aria-expanded={hintOpen}
              aria-controls={`hint-${question.id}`}
              onClick={() => setOpenHints((previous) => ({ ...previous, [question.id]: !hintOpen }))}
              className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-amber-800 hover:border-amber-300"
              data-testid="show-hint"
            >
              <Lightbulb size={15} /> {hintOpen ? "Hide hint" : "Show hint"}
            </button>
            {hintOpen && (
              <div id={`hint-${question.id}`} className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" data-testid="quiz-hint">
                <MathText as="p" className="whitespace-pre-wrap">
                  {question.hint}
                </MathText>
              </div>
            )}
          </div>
        )}
      </article>

      <div className="flex flex-wrap gap-2" aria-label="Jump to a question">
        {questions.map((q, i) => {
          const isDone = isAnswered(q, selected, typed, pairs);
          return (
            <button
              key={q.id}
              onClick={() => setCurrent(i)}
              aria-label={`Question ${i + 1}${isDone ? ", answered" : ""}${expired[q.id] ? ", time's up" : ""}`}
              className={`h-9 w-9 rounded-lg text-sm font-semibold ${i === current ? "ring-2 ring-violet-600" : ""} ${isDone ? "bg-violet-600 text-white" : "bg-gray-100 text-gray-700"}`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => setCurrent(Math.max(0, current - 1))}
          disabled={current === 0}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-3 font-semibold disabled:opacity-40"
        >
          <ArrowLeft size={16} /> Back
        </button>
        {last ? (
          <button
            disabled={submitting}
            onClick={onSubmit}
            data-testid="submit-quiz"
            className="rounded-lg bg-violet-700 px-6 py-3 font-semibold text-white disabled:opacity-50"
          >
            {submitting ? "Submitting…" : answered < questions.length ? `Submit (${questions.length - answered} unanswered)` : "Submit answers"}
          </button>
        ) : (
          <button
            onClick={() => setCurrent(current + 1)}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-6 py-3 font-semibold text-white"
          >
            Next <ArrowRight size={16} />
          </button>
        )}
      </div>
    </section>
  );
}

/** Easy, Medium or Hard; nothing for a question without a difficulty. */
function DifficultyChip({ value }: { value: string | null | undefined }) {
  const label = difficultyLabel(value);
  if (!label) return null;
  const tone = label === "Easy" ? "bg-emerald-50 text-emerald-700" : label === "Hard" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800";
  return (
    <span data-testid="difficulty-chip" className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone}`}>
      {label}
    </span>
  );
}

/** A short name for an item, for screen readers. */
function itemName(option: QuizOption | undefined, position: number): string {
  const text = (option?.text ?? "").replace(/\s+/g, " ").trim();
  if (!text) return `Item ${position}`;
  return text.length > 60 ? `${text.slice(0, 57)}…` : text;
}

/** Ordering question: up and down buttons on every item (drag also works with a mouse). */
function OrderingList({ question, order, disabled, onMove }: { question: QuizQuestion; order: number[]; disabled: boolean; onMove: (from: number, to: number) => void }) {
  const byId = new Map(question.options.map((o) => [o.id, o]));
  const listRef = useRef<HTMLOListElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  // Drag events can fire before React re-renders, so the drop reads this ref.
  const dragging = useRef<number | null>(null);

  const move = (from: number, to: number, keepFocus?: "up" | "down") => {
    if (disabled || to < 0 || to >= order.length || from === to) return;
    const id = order[from];
    onMove(from, to);
    setAnnouncement(`${itemName(byId.get(id), from + 1)} moved to position ${to + 1} of ${order.length}.`);
    if (keepFocus) {
      // Keep focus on the moved item; at the top or bottom its other button.
      requestAnimationFrame(() => {
        const list = listRef.current;
        const same = list?.querySelector<HTMLButtonElement>(`[data-move="${id}-${keepFocus}"]`);
        const other = list?.querySelector<HTMLButtonElement>(`[data-move="${id}-${keepFocus === "up" ? "down" : "up"}"]`);
        (same && !same.disabled ? same : other)?.focus();
      });
    }
  };

  return (
    <div className="mt-5">
      <p className="mb-2 text-sm text-gray-600">First item at the top. Use the arrows to move an item.</p>
      <ol ref={listRef} className="space-y-2" data-testid="ordering-list">
        {order.map((id, i) => {
          const option = byId.get(id);
          if (!option) return null;
          const name = itemName(option, i + 1);
          return (
            <li
              key={id}
              draggable={!disabled}
              onDragStart={(e) => {
                dragging.current = i;
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(id));
                // Restyle after the browser has taken its drag image.
                window.setTimeout(() => setDragFrom(i), 0);
              }}
              onDragOver={(e) => {
                if (dragging.current !== null) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragging.current !== null) move(dragging.current, i);
                dragging.current = null;
                setDragFrom(null);
              }}
              onDragEnd={() => {
                dragging.current = null;
                setDragFrom(null);
              }}
              className={`flex items-center gap-3 rounded-xl border-2 bg-white p-3 ${dragFrom === i ? "border-violet-600 opacity-60" : "border-gray-200"}`}
            >
              {!disabled && <GripVertical size={16} className="hidden shrink-0 cursor-grab text-gray-400 sm:block" aria-hidden="true" />}
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white">{i + 1}</span>
              <OptionContent option={option} />
              <span className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  data-move={`${id}-up`}
                  aria-label={`Move ${name} up`}
                  disabled={disabled || i === 0}
                  onClick={() => move(i, i - 1, "up")}
                  className="rounded-md border p-1.5 text-gray-700 hover:border-violet-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 disabled:opacity-30"
                >
                  <ChevronUp size={16} />
                </button>
                <button
                  type="button"
                  data-move={`${id}-down`}
                  aria-label={`Move ${name} down`}
                  disabled={disabled || i === order.length - 1}
                  onClick={() => move(i, i + 1, "down")}
                  className="rounded-md border p-1.5 text-gray-700 hover:border-violet-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 disabled:opacity-30"
                >
                  <ChevronDown size={16} />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

/** Matching question: a choice of right-hand matches for every left item. */
function MatchingList({
  question,
  chosen,
  disabled,
  onMatch,
}: {
  question: QuizQuestion;
  chosen: Record<number, string>;
  disabled: boolean;
  onMatch: (optionId: number, match: string) => void;
}) {
  const matches = question.matches ?? [];
  return (
    <div className="mt-5 space-y-3" data-testid="matching-list">
      {question.options.map((option, i) => {
        const value = chosen[option.id] ?? "";
        const fieldId = `match-${question.id}-${option.id}`;
        return (
          <div
            key={option.id}
            className={`grid gap-3 rounded-xl border-2 p-3 sm:grid-cols-2 sm:items-center ${value ? "border-violet-600 bg-violet-50" : "border-gray-200"}`}
          >
            <label htmlFor={fieldId} className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold">{i + 1}</span>
              <OptionContent option={option} />
            </label>
            <select
              id={fieldId}
              value={value}
              disabled={disabled}
              onChange={(e) => onMatch(option.id, e.target.value)}
              className="w-full rounded-lg border-2 border-gray-200 bg-white p-3 text-base focus:border-violet-600 focus:outline-none disabled:bg-gray-50 disabled:text-gray-500"
            >
              <option value="">Choose a match…</option>
              {matches.map((m, mi) => (
                <option key={`${mi}-${m}`} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        );
      })}
    </div>
  );
}

function ResultView({ result, quiz, podium, onBack }: { result: QuizResult; quiz: QuizCard | null; podium: Podium | null; onBack: () => void }) {
  const g = result.gamification;
  const lines = xpLines(g);
  const total = xpTotal(g);
  const pct = result.max_score > 0 ? Math.round((result.score / result.max_score) * 100) : 0;
  const leagueId = g?.league?.id ?? result.league_id ?? quiz?.league?.id ?? null;
  const leagueName = g?.league?.name ?? quiz?.league?.name ?? null;
  const streakDays = g?.streak?.current_streak ?? g?.daily_participation_current ?? 0;

  return (
    <section className="mx-auto max-w-3xl space-y-5" data-testid="quiz-result">
      <div className="rounded-2xl bg-gradient-to-br from-violet-950 via-violet-800 to-fuchsia-700 p-6 text-center text-white shadow-sm">
        <Trophy className="mx-auto text-amber-300" size={40} />
        <h2 className="mt-2 text-2xl font-bold">{pct === 100 ? "Perfect score!" : pct >= 70 ? "Great work!" : "Quiz finished"}</h2>
        <p className="mt-2 text-5xl font-extrabold">{pct}%</p>
        <p className="mt-2 text-sm text-violet-100">
          {result.correct_count} of {result.total_questions} correct · {formatDuration(result.duration_seconds)}
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2 text-left">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-xs text-violet-200">XP won</p>
            <p className="text-2xl font-extrabold">+{total}</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-xs text-violet-200">Day streak</p>
            <p className="text-2xl font-extrabold">
              {streakDays} <Flame size={18} className="inline text-orange-300" />
            </p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-xs text-violet-200">Quiz rank</p>
            <p className="text-2xl font-extrabold">{g?.quiz_rank ? ordinal(g.quiz_rank) : "–"}</p>
          </div>
        </div>
      </div>

      {g?.awards_withheld && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          You already earned XP on this quiz, so this replay earns none. It still counts for your day streak.
        </div>
      )}

      {lines.length > 0 && (
        <div className="rounded-xl border bg-white p-5">
          <p className="font-semibold">Where your XP came from</p>
          <ul className="mt-3 space-y-2 text-sm">
            {lines.map((line) => (
              <li key={line.key} className="flex justify-between gap-3">
                <span className="text-gray-700">{line.label}</span>
                <strong className="text-violet-700">+{line.xp} XP</strong>
              </li>
            ))}
            <li className="flex justify-between gap-3 border-t pt-2">
              <span className="font-semibold">Total</span>
              <strong>+{total} XP</strong>
            </li>
          </ul>
          {(g?.streak_freeze_awarded ?? 0) > 0 && (
            <p className="mt-3 inline-flex items-center gap-1 text-sm text-sky-700">
              <Snowflake size={14} /> You won {g?.streak_freeze_awarded} streak {g?.streak_freeze_awarded === 1 ? "freeze" : "freezes"}.
            </p>
          )}
          {(g?.streak?.freezes_used_now ?? 0) > 0 && (
            <p className="mt-2 text-sm text-sky-700">A streak freeze covered the day you missed, so your streak carried on.</p>
          )}
        </div>
      )}

      {leagueId && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-5">
          <div>
            <p className="inline-flex items-center gap-1 font-semibold">
              <Crown size={16} className="text-violet-600" /> {leagueName}
            </p>
            <p className="mt-1 text-sm text-gray-600">
              {g?.league_member
                ? `+${g?.league_points ?? 0} league points${g?.league_rank ? `. You're ${ordinal(g.league_rank)} this week.` : "."}`
                : "Join this league to have your XP count on its leaderboard."}
            </p>
          </div>
          <Link href={`/leagues/${leagueId}`} className="rounded-lg border px-4 py-2 text-sm font-semibold">
            {g?.league_member ? "See league board" : "Open league"}
          </Link>
        </div>
      )}

      {podium && podium.rows.length > 0 && (
        <div className="rounded-xl border bg-white p-5">
          <p className="font-semibold">Top players on this quiz</p>
          <p className="text-xs text-gray-500">{podium.total_players} played. Ranked by correct answers, then time.</p>
          <ol className="mt-3 space-y-1">
            {podium.rows.slice(0, 5).map((row) => (
              <li
                key={row.user_id}
                className={`flex justify-between gap-2 rounded-md px-2 py-1.5 text-sm ${row.is_current_user ? "bg-violet-50 font-semibold text-violet-800" : ""}`}
              >
                <span>
                  {row.rank <= 3 ? ["🥇", "🥈", "🥉"][row.rank - 1] : `${row.rank}.`} {row.is_current_user ? "You" : row.name}
                </span>
                <span className="text-gray-600">
                  {row.correct_answers}/{row.total_questions} · {formatDuration(row.time_used_seconds)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="space-y-3">
        <p className="font-semibold">Review your answers</p>
        {result.answers.map((answer, i) => (
          <article key={answer.question_id} className="rounded-xl border bg-white p-4">
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${answer.is_correct ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
              >
                {answer.is_correct ? <Check size={14} /> : <X size={14} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-xs font-semibold text-gray-500">
                  Question {i + 1}
                  <DifficultyChip value={answer.difficulty} />
                </p>
                <RichQuestion question={answer} compact />
                <ReviewAnswer answer={answer} />
                {answer.explanation && <MathText as="p" className="mt-2 whitespace-pre-wrap text-sm text-gray-600">{answer.explanation}</MathText>}
              </div>
            </div>
          </article>
        ))}
      </div>

      <button onClick={onBack} className="rounded-lg bg-violet-700 px-5 py-3 font-semibold text-white">
        Back to Quiz Hub
      </button>
    </section>
  );
}

/** Passage, question text with formulas, image, video, audio, chart and table. */
function RichQuestion({ question, compact = false }: { question: RichContent & { question_text: string }; compact?: boolean }) {
  const image = quizImageUrl(question.question_image, BACKEND_URL);
  const video = videoEmbedSrc(question.media?.video);
  const audio = quizAudioUrl(question.media?.audio_url, BACKEND_URL);
  return (
    <div className={compact ? "mt-1 space-y-3" : "mt-2 space-y-4"}>
      {question.passage && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm leading-relaxed text-gray-800" data-testid="quiz-passage">
          {question.passage_title && <p className="mb-1 font-semibold">{question.passage_title}</p>}
          <MathText as="div" className="whitespace-pre-wrap">
            {question.passage}
          </MathText>
        </section>
      )}
      <MathText as="h3" className={`whitespace-pre-wrap font-semibold ${compact ? "text-base" : "text-xl"}`}>
        {question.question_text}
      </MathText>
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt="Question image"
          loading="lazy"
          className={`rounded-lg border bg-white object-contain ${compact ? "max-h-48" : "max-h-96"} max-w-full`}
          data-testid="quiz-question-image"
        />
      )}
      {video && (
        <div className={`relative aspect-video w-full overflow-hidden rounded-xl border bg-black ${compact ? "max-w-xl" : ""}`} data-testid="quiz-video">
          <iframe
            src={video}
            title="Question video"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 h-full w-full border-0"
          />
        </div>
      )}
      {audio && (
        <audio controls preload="none" src={audio} className="w-full max-w-xl" data-testid="quiz-audio">
          Your browser cannot play this audio.
        </audio>
      )}
      {question.media?.chart && <QuizChart chart={question.media.chart} className="rounded-xl border bg-white p-3 text-gray-800" />}
      {question.media?.table && <QuizTable table={question.media.table} className="text-gray-800" />}
    </div>
  );
}

function OptionContent({ option }: { option: QuizOption }) {
  const image = quizImageUrl(option.image, BACKEND_URL);
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-2">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={option.text || "Answer image"} loading="lazy" className="max-h-40 max-w-full self-start rounded-md border bg-white object-contain" />
      )}
      {option.text && <MathText>{option.text}</MathText>}
    </span>
  );
}

/** What the student answered next to the right answer, when the quiz shows it. */
function ReviewAnswer({ answer }: { answer: QuizAnswer }) {
  if (answer.question_type === "ordering") return <ReviewOrdering answer={answer} />;
  if (answer.question_type === "matching") return <ReviewMatching answer={answer} />;
  if (answer.question_type === "fill_blank") {
    return (
      <div className="mt-2 space-y-1 text-sm">
        <p>
          <span className="text-gray-500">Your answer: </span>
          <span className={answer.is_correct ? "font-semibold text-emerald-700" : "font-semibold text-red-700"}>{answer.answer_text || "No answer"}</span>
        </p>
        {!answer.is_correct && answer.accepted_answers && answer.accepted_answers.length > 0 && (
          <p>
            <span className="text-gray-500">Correct answer: </span>
            <span className="font-semibold text-emerald-700">{answer.accepted_answers.join(" or ")}</span>
          </p>
        )}
      </div>
    );
  }
  if (!answer.options || answer.options.length === 0) return null;
  const chosen = new Set(answer.selected_option_ids ?? []);
  const correct = answer.correct_option_ids ? new Set(answer.correct_option_ids) : null;
  return (
    <ul className="mt-2 space-y-1.5 text-sm">
      {answer.options.map((option, oi) => {
        const isRight = correct?.has(option.id) ?? false;
        const isChosen = chosen.has(option.id);
        const tone = isRight ? "border-emerald-300 bg-emerald-50" : isChosen ? "border-red-300 bg-red-50" : "border-gray-200";
        return (
          <li key={option.id} className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${tone}`}>
            <span className="font-semibold text-gray-500">{String.fromCharCode(65 + oi)}</span>
            <OptionContent option={option} />
            {isChosen && <span className="ml-auto shrink-0 text-xs font-semibold text-gray-600">Your pick</span>}
            {isRight && <Check size={16} className="shrink-0 text-emerald-700" aria-label="Correct answer" />}
          </li>
        );
      })}
    </ul>
  );
}

/** The student's order, each item marked in or out of place, beside the right order. */
function ReviewOrdering({ answer }: { answer: QuizAnswer }) {
  const options = answer.options ?? [];
  if (options.length === 0) return null;
  const { yours, correct } = reviewOrder(options, answer.correct_order);
  return (
    <div className={`mt-2 grid gap-3 text-sm ${correct ? "sm:grid-cols-2" : ""}`} data-testid="review-ordering">
      <div>
        <p className="text-xs font-semibold text-gray-500">Your order</p>
        <ol className="mt-1 space-y-1.5">
          {yours.map((row) => {
            const tone = row.inPlace === true ? "border-emerald-300 bg-emerald-50" : row.inPlace === false ? "border-red-300 bg-red-50" : "border-gray-200";
            return (
              <li key={row.option.id} className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${tone}`}>
                <span className="font-semibold text-gray-500">{row.position}.</span>
                <OptionContent option={row.option} />
                {row.inPlace === true && <Check size={16} className="shrink-0 text-emerald-700" aria-label="In the right place" />}
                {row.inPlace === false && <X size={16} className="shrink-0 text-red-700" aria-label="In the wrong place" />}
              </li>
            );
          })}
        </ol>
      </div>
      {correct && (
        <div>
          <p className="text-xs font-semibold text-gray-500">Correct order</p>
          <ol className="mt-1 space-y-1.5">
            {correct.map((option, i) => (
              <li key={option.id} className="flex items-start gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2">
                <span className="font-semibold text-gray-500">{i + 1}.</span>
                <OptionContent option={option} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

/** Each pair the student made, marked right or wrong, with the right match when the quiz shows it. */
function ReviewMatching({ answer }: { answer: QuizAnswer }) {
  const options = answer.options ?? [];
  if (options.length === 0) return null;
  const rows = reviewPairs(options, answer.answer_pairs, answer.correct_pairs);
  return (
    <ul className="mt-2 space-y-1.5 text-sm" data-testid="review-matching">
      {rows.map((row, i) => {
        const tone = row.isRight === true ? "border-emerald-300 bg-emerald-50" : row.isRight === false ? "border-red-300 bg-red-50" : "border-gray-200";
        return (
          <li key={row.option.id} className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${tone}`}>
            <span className="font-semibold text-gray-500">{i + 1}.</span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <OptionContent option={row.option} />
              <span>
                <span className="text-gray-500">Your match: </span>
                <span className="font-semibold">{row.given ?? "No match"}</span>
              </span>
              {row.isRight === false && row.correct && (
                <span>
                  <span className="text-gray-500">Correct match: </span>
                  <span className="font-semibold text-emerald-700">{row.correct}</span>
                </span>
              )}
            </span>
            {row.isRight === true && <Check size={16} className="shrink-0 text-emerald-700" aria-label="Right match" />}
            {row.isRight === false && <X size={16} className="shrink-0 text-red-700" aria-label="Wrong match" />}
          </li>
        );
      })}
    </ul>
  );
}
