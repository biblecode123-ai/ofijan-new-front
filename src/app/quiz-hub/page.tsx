"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, ChevronUp, Clock, Crown, Flame, GripVertical, Lightbulb, Play, RefreshCw, Snowflake, Timer, Trophy, X, Zap } from "lucide-react";
import { fetchAPI } from "@shared/lib/apiClient";
import BoardPager from "@shared/components/BoardPager";
import { BACKEND_URL } from "@shared/lib/config";
import { useAuth } from "@shared/contexts/AuthContext";
import { useFocusMode } from "@shared/hooks/useAdFree";
import { formatCountdown, formatDuration, ordinal } from "@shared/lib/quizLeague";
import MathText from "@shared/components/MathText";
import QuizChart from "@shared/components/quiz/QuizChart";
import QuizTable from "@shared/components/quiz/QuizTable";
import type { QuizMedia } from "@shared/lib/quizChart";
import {
  answeredQuestionCount,
  answerPayload,
  queueAnswerPayload,
  removeQueuedAnswerPayload,
  attemptSecondsLeft,
  difficultyLabel,
  finishedQuizIds,
  hubLeagues,
  formatQuestionTimer,
  isAnswered,
  leaguesOf,
  moveItemTo,
  nextQuizOf,
  orderFor,
  questionSecondsLeft,
  quizAudioUrl,
  quizImageUrl,
  restoreSaved,
  reviewOrder,
  reviewPairs,
  setPair,
  streakHeadline,
  quizTimeLabel,
  toggleSelection,
  videoEmbedSrc,
  xpLines,
  xpTotal,
  type AnswerBody,
  type HubLeagueItem,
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

const BOARD_PAGE_SIZE = 10;

const PERIODS: { key: Period; label: string }[] = [
  { key: "daily", label: "Today" },
  { key: "weekly", label: "This week" },
  { key: "all_time", label: "All time" },
];

type HistoryRow = { id: number; quiz_id?: number | string; status?: string; started_at?: string | null; total_questions?: number; quiz?: { title?: string } | null };
type SavedAnswer = { question_id: number | string; selected_option_ids?: number[]; answer_text?: string | null; answer_pairs?: MatchPair[] | null; time_taken_seconds?: number | null };

type PendingAnswerRef = { current: Record<number, AnswerBody> };
type CurrentAttemptRef = { current: number | null };

function pendingQueueKey(id: number): string {
  return `ofijan:quiz-hub:pending:${id}`;
}

function persistPendingAnswers(id: number, queue: Record<number, AnswerBody>): void {
  if (typeof window === "undefined") return;
  try {
    const key = pendingQueueKey(id);
    if (Object.keys(queue).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(queue));
  } catch {
    // A storage restriction must not prevent the live network save.
  }
}

function loadPendingAnswers(id: number): Record<number, AnswerBody> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(pendingQueueKey(id));
    const parsed = raw ? JSON.parse(raw) as Record<number, AnswerBody> : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function queuePendingAnswer(ref: PendingAnswerRef, currentAttempt: CurrentAttemptRef, id: number, body: AnswerBody): void {
  if (currentAttempt.current !== id) return;
  const queued = queueAnswerPayload(ref.current, body);
  ref.current = queued;
  persistPendingAnswers(id, queued);
}

function removePendingAnswer(ref: PendingAnswerRef, currentAttempt: CurrentAttemptRef, id: number, body: AnswerBody): void {
  if (currentAttempt.current !== id) return;
  // Do not remove a newer edit that arrived while an older request was in flight.
  const next = removeQueuedAnswerPayload(ref.current, body);
  if (next === ref.current) return;
  ref.current = next;
  persistPendingAnswers(id, next);
}

function clearPendingAnswers(ref: PendingAnswerRef, currentAttempt: CurrentAttemptRef, id: number): void {
  if (currentAttempt.current !== id) return;
  ref.current = {};
  if (typeof window !== "undefined") {
    try { window.localStorage.removeItem(pendingQueueKey(id)); } catch { /* ignore unavailable storage */ }
  }
}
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
  const [boardPage, setBoardPage] = useState(1);
  const [boardLastPage, setBoardLastPage] = useState(1);
  const [boardBusy, setBoardBusy] = useState(false);
  const [leagueList, setLeagueList] = useState<HubLeagueItem[] | null>(null);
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
  const pendingAnswersRef = useRef<Record<number, AnswerBody>>({});
  const currentAttemptRef = useRef<number | null>(null);
  const pendingFlushRef = useRef(false);

  const loadBoard = useCallback(async (which: Period, page: number) => {
    setBoardBusy(true);
    try {
      const response = await fetchAPI<{ data?: BoardRow[]; meta?: { current_page?: number; last_page?: number } }>(
        `/standalone-quizzes/leaderboard?period=${which}&page=${page}&per_page=${BOARD_PAGE_SIZE}`,
      );
      // An older backend ignores paging and sends up to 50 rows: page them here.
      const rows = Array.isArray(response?.data) ? response.data : [];
      if (response?.meta) {
        setBoard(rows);
        setBoardLastPage(Math.max(1, Number(response.meta.last_page) || 1));
      } else {
        setBoard(rows.slice((page - 1) * BOARD_PAGE_SIZE, page * BOARD_PAGE_SIZE));
        setBoardLastPage(Math.max(1, Math.ceil(rows.length / BOARD_PAGE_SIZE)));
      }
    } catch {
      setBoard([]);
      setBoardLastPage(1);
    } finally {
      setBoardBusy(false);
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
    if (isLoggedIn) void loadBoard(period, boardPage);
  }, [isLoggedIn, period, boardPage, loadBoard]);

  useEffect(() => {
    if (!isLoggedIn) return;
    fetchAPI("/leagues")
      .then((res) => setLeagueList(hubLeagues(res)))
      .catch(() => setLeagueList([]));
  }, [isLoggedIn]);

  const changePeriod = (p: Period) => {
    setPeriod(p);
    setBoardPage(1);
  };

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
        currentAttemptRef.current = Number(inProgress.id);
        pendingAnswersRef.current = loadPendingAnswers(Number(inProgress.id));
        setAttemptId(Number(inProgress.id));
        setStartedAt(inProgress.started_at ?? response?.attempt?.started_at ?? null);
        setQuestions(response.questions);
        setSelected(restored.selected);
        setTyped(restored.typed);
        setPairs(restored.pairs);
        setCurrent(0);
        setUsedMs(restored.usedMs);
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

  // While a timed quiz runs on this page, no ads or ad popups (useAdFree).
  useFocusMode("quiz-hub", Boolean(activeQuiz && !result));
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
      currentAttemptRef.current = response?.attempt?.id ?? null;
      pendingAnswersRef.current = response?.attempt?.id ? loadPendingAnswers(response.attempt.id) : {};
      setAttemptId(response?.attempt?.id ?? null);
      setStartedAt(response?.attempt?.started_at ?? new Date().toISOString());
      setQuestions(response?.questions ?? []);
      setSelected(restored.selected);
      setTyped(restored.typed);
      setPairs(restored.pairs);
      setCurrent(0);
      setUsedMs(restored.usedMs);
      setExpired({});
      setEnteredAt(Date.now());
      setNow(Date.now());
      setResult(null);
      setPodium(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start this quiz.");
    }
  };

  /** Elapsed time for this question, including the currently open interval. */
  const elapsedSecondsFor = (questionId: number, at = Date.now()) => {
    const prior = usedMs[questionId] ?? 0;
    const currentInterval = questions[current]?.id === questionId && enteredAt !== null
      ? Math.max(0, at - enteredAt)
      : 0;
    return Math.floor((prior + currentInterval) / 1000);
  };

  /** Queue locally first; the attempt/question unique key makes retries idempotent. */
  const saveAnswer = (body: AnswerBody) => {
    if (!attemptId) return;
    const id = attemptId;
    if (currentAttemptRef.current !== id) return;
    queuePendingAnswer(pendingAnswersRef, currentAttemptRef, id, body);
    void fetchAPI(`/standalone-quizzes/attempts/${id}/answers`, {
      method: "POST",
      body: JSON.stringify(body),
    }).then(() => removePendingAnswer(pendingAnswersRef, currentAttemptRef, id, body)).catch((e) => {
      setError(e instanceof Error ? e.message : "Answer saved on this device. It will retry when your connection returns.");
    });
  };

  const flushPendingAnswers = useCallback(async () => {
    const id = attemptId;
    if (!id || typeof window === "undefined" || !navigator.onLine || pendingFlushRef.current) return;
    pendingFlushRef.current = true;
    try {
      const pendingSnapshot = Object.values(pendingAnswersRef.current);
      for (const body of pendingSnapshot) {
        if (currentAttemptRef.current !== id) break;
        try {
          await fetchAPI(`/standalone-quizzes/attempts/${id}/answers`, {
            method: "POST",
            body: JSON.stringify(body),
          });
          removePendingAnswer(pendingAnswersRef, currentAttemptRef, id, body);
        } catch {
          break;
        }
      }
      if (Object.keys(pendingAnswersRef.current).length === 0) setError("");
    } finally {
      pendingFlushRef.current = false;
    }
  }, [attemptId]);

  useEffect(() => {
    currentAttemptRef.current = attemptId;
    if (!attemptId) {
      pendingAnswersRef.current = {};
      return;
    }
    pendingAnswersRef.current = loadPendingAnswers(attemptId);
    const retryWhenOnline = () => { void flushPendingAnswers(); };
    window.addEventListener("online", retryWhenOnline);
    if (navigator.onLine) void flushPendingAnswers();
    return () => window.removeEventListener("online", retryWhenOnline);
  }, [attemptId, flushPendingAnswers]);

  const pick = (question: QuizQuestion, optionId: number) => {
    if (expired[question.id]) return;
    const next = toggleSelection(question.question_type, selected[question.id] ?? [], optionId);
    setSelected((previous) => ({ ...previous, [question.id]: next }));
    saveAnswer({ question_id: question.id, selected_option_ids: next, time_taken_seconds: elapsedSecondsFor(question.id) });
  };

  const type = (question: QuizQuestion, text: string) => {
    if (expired[question.id]) return;
    setTyped((previous) => ({ ...previous, [question.id]: text }));
  };

  /** Save a typed answer when the student leaves the box, so a reload keeps it. */
  const saveTyped = (question: QuizQuestion) => {
    if (expired[question.id]) return;
    saveAnswer(answerPayload(question, selected, typed, pairs, elapsedSecondsFor(question.id)));
  };

  /** Move an item of an ordering question and save the whole new order. */
  const reorder = (question: QuizQuestion, from: number, to: number) => {
    if (expired[question.id]) return;
    const nextSelected = { ...selected, [question.id]: moveItemTo(orderFor(question, selected), from, to) };
    setSelected(nextSelected);
    saveAnswer(answerPayload(question, nextSelected, typed, pairs, elapsedSecondsFor(question.id)));
  };

  /** Match a left item to a right-hand choice ("" clears it) and save the pairs. */
  const match = (question: QuizQuestion, optionId: number, value: string) => {
    if (expired[question.id]) return;
    const nextPairs = setPair(pairs, question.id, optionId, value);
    setPairs(nextPairs);
    saveAnswer(answerPayload(question, selected, typed, nextPairs, elapsedSecondsFor(question.id)));
  };

  /** Open another question, counting the time spent on the one being left. */
  const goTo = (index: number) => {
    const target = Math.max(0, Math.min(questions.length - 1, index));
    if (target === current) return;
    const t = Date.now();
    const leaving = questions[current];
    if (leaving && enteredAt !== null) {
      const spent = Math.max(0, t - enteredAt);
      if (isAnswered(leaving, selected, typed, pairs)) {
        saveAnswer(answerPayload(leaving, selected, typed, pairs, elapsedSecondsFor(leaving.id, t)));
      }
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
    if (isAnswered(question, selected, typed, pairs)) saveAnswer(answerPayload(question, selected, typed, pairs, elapsedSecondsFor(question.id, t)));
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
      const submitAt = Date.now();
      const answers = questions.map((question) => answerPayload(question, selected, typed, pairs, elapsedSecondsFor(question.id, submitAt)));
      const response = await fetchAPI<{ result?: QuizResult }>(`/standalone-quizzes/attempts/${attemptId}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      clearPendingAnswers(pendingAnswersRef, currentAttemptRef, attemptId);
      const done: QuizResult | null = response?.result ?? null;
      setResult(done);
      const quizId = done?.quiz_id ?? activeQuiz?.id;
      if (quizId) {
        fetchAPI<{ data?: Podium }>(`/standalone-quizzes/${quizId}/leaderboard?limit=10`)
          .then((r) => setPodium(r?.data ?? null))
          .catch(() => setPodium(null));
      }
      void loadBoard(period, boardPage);
    } catch (e) {
      submittedRef.current = false;
      setError(e instanceof Error ? e.message : "Could not submit your answers.");
    } finally {
      setSubmitting(false);
    }
  }, [attemptId, questions, selected, typed, pairs, activeQuiz, loadBoard, period, boardPage, usedMs, current, enteredAt]);

  // Time's up: hand in what the student has.
  useEffect(() => {
    if (secondsLeft === 0 && attemptId && !result && !submittedRef.current) void submitQuiz();
  }, [secondsLeft, attemptId, result, submitQuiz]);

  const backToHub = () => {
    setActiveQuiz(null);
    currentAttemptRef.current = null;
    pendingAnswersRef.current = {};
    setAttemptId(null);
    setQuestions([]);
    setResult(null);
    setPodium(null);
    void loadQuizzes();
  };

  const leagues = useMemo(() => leaguesOf(quizzes), [quizzes]);
  const shown = leagueFilter ? quizzes.filter((q) => q.league?.id === leagueFilter) : quizzes;

  const nextQuiz = useMemo(() => nextQuizOf(quizzes, finished), [quizzes, finished]);
  const inHub = !activeQuiz && !result;

  if (authLoading || (!isLoggedIn && !user)) {
    return (
      <main className="min-h-screen bg-mist">
        <p className="mx-auto max-w-6xl px-4 py-16 text-ink-soft sm:px-6 lg:px-8">Loading your quiz space…</p>
      </main>
    );
  }

  const errorBox = error ? (
    <div role="alert" className="border-l-4 border-destructive bg-white px-4 py-3 text-sm text-red-800 shadow-[0_1px_0_var(--line)]">
      {error}
    </div>
  ) : null;

  if (!inHub) {
    return (
      <main className="min-h-screen bg-mist">
        <div className="mx-auto max-w-3xl space-y-5 px-4 py-8 sm:px-6 sm:py-10">
          {errorBox}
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
        </div>
      </main>
    );
  }

  const days = streak?.daily_participation_current ?? 0;

  return (
    <main className="min-h-screen bg-mist pb-16">
      <section className="relative overflow-hidden bg-ink text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-1 bg-gold" />
        <div className={`relative mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8 lg:pt-14 ${nextQuiz ? "pb-24 lg:pb-28" : "pb-12 lg:pb-16"}`}>
          <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <div>
              <p className="text-sm font-medium text-white/60">Quiz Hub</p>
              <h1 className="font-display mt-3 max-w-2xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl" data-testid="hub-headline">
                {streakHeadline(streak)}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75">
                Every correct answer earns XP. Finish fast and get answers right in a row for bonus XP. Quizzes in a league also count
                toward that league&apos;s board.
              </p>
            </div>
            <dl className="grid grid-cols-3 border-t border-white/15 lg:grid-cols-1 lg:border-l lg:border-t-0" data-testid="hub-stats">
              <HeroFigure label="Total XP" icon={<Zap className="h-4 w-4 text-gold" aria-hidden="true" />}>
                {streak?.total_xp ?? 0}
              </HeroFigure>
              <HeroFigure
                label={streak?.is_at_risk ? "Day streak, at risk" : streak?.played_today ? "Day streak, played today" : "Day streak"}
                icon={<Flame className={`h-4 w-4 ${streak?.played_today ? "text-gold" : "text-white/50"}`} aria-hidden="true" />}
              >
                {days} <span className="text-lg font-semibold text-white/60">{days === 1 ? "day" : "days"}</span>
              </HeroFigure>
              <HeroFigure label="Streak freezes" icon={<Snowflake className="h-4 w-4 text-sky-200" aria-hidden="true" />}>
                <FreezePips available={streak?.freezes_available ?? 0} max={streak?.freezes_max ?? 0} />
              </HeroFigure>
            </dl>
          </div>
        </div>
      </section>

      {nextQuiz && (
        <section aria-label="Next quiz" className="relative z-10 mx-auto -mt-14 max-w-6xl px-4 sm:px-6 lg:px-8">
          <div
            className="flex flex-col gap-4 border border-line bg-white p-5 shadow-[0_18px_40px_-24px_rgba(33,28,70,0.45)] sm:flex-row sm:items-center sm:justify-between sm:p-6"
            data-testid="next-quiz"
          >
            <div className="min-w-0">
              <p className="text-sm text-ink-soft">
                Up next{nextQuiz.league ? ` in ${nextQuiz.league.name}` : ""}
              </p>
              <p className="font-display mt-1 truncate text-2xl font-bold tracking-tight text-ink">{nextQuiz.title}</p>
              <QuizFacts quiz={nextQuiz} className="mt-1.5" />
            </div>
            <button
              type="button"
              onClick={() => void startQuiz(nextQuiz)}
              className="inline-flex shrink-0 items-center justify-center gap-2 bg-primary px-6 py-3.5 text-base font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <Play className="h-4 w-4" aria-hidden="true" /> Start quiz
            </button>
          </div>
        </section>
      )}

      <div className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 lg:mt-10 lg:px-8">
        {errorBox && <div className="mb-6">{errorBox}</div>}
        <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
          <section aria-labelledby="hub-quizzes">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="hub-quizzes" className="font-display text-3xl font-bold tracking-tight text-ink">
                Quizzes
              </h2>
              <button
                type="button"
                onClick={() => void loadQuizzes()}
                className="inline-flex items-center gap-2 border-b border-primary pb-0.5 text-sm font-semibold text-primary hover:border-ink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "motion-safe:animate-spin" : ""}`} aria-hidden="true" /> Refresh
              </button>
            </div>
            {leagues.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter by league">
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
            {loading && quizzes.length === 0 ? (
              <p className="mt-6 text-sm text-ink-soft">Loading quizzes…</p>
            ) : shown.length === 0 ? (
              <div className="mt-6 border border-dashed border-line bg-white p-8">
                <p className="font-display text-xl font-bold text-ink">No quizzes are open right now.</p>
                <p className="mt-1 text-sm text-ink-soft">New quizzes open every week. Refresh later, or look at your league&apos;s board.</p>
              </div>
            ) : (
              <ul className="mt-6 border-y border-line bg-white sm:border-x">
                {shown.map((quiz) => (
                  <li key={quiz.id} className="border-b border-line last:border-b-0">
                    <QuizRow quiz={quiz} done={finished.has(quiz.id)} onStart={() => void startQuiz(quiz)} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside className="space-y-10">
            <LeaguesList leagues={leagueList} />
            <BoardCard
              rows={board}
              period={period}
              onPeriod={changePeriod}
              page={boardPage}
              lastPage={boardLastPage}
              busy={boardBusy}
              onPage={setBoardPage}
            />
            {streak && <RecordsList streak={streak} />}
          </aside>
        </div>
      </div>
    </main>
  );
}

/** One figure in the hero's column: a short label over a large number. */
function HeroFigure({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="border-r border-white/15 px-3 py-4 last:border-r-0 sm:px-5 lg:border-b lg:border-r-0 lg:px-6 lg:last:border-b-0">
      <dt className="flex items-center gap-1.5 text-xs leading-snug text-white/60">
        {icon}
        {label}
      </dt>
      <dd className="font-display mt-1 text-3xl font-bold tabular-nums sm:text-4xl">{children}</dd>
    </div>
  );
}

/** Streak freezes as filled and empty marks, with the count for screen readers. */
function FreezePips({ available, max }: { available: number; max: number }) {
  if (!max) return <>{available}</>;
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`${available} of ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <Snowflake key={i} aria-hidden="true" className={`h-6 w-6 sm:h-7 sm:w-7 ${i < available ? "text-sky-200" : "text-white/20"}`} />
      ))}
      <span aria-hidden="true" className="ml-1 text-lg font-semibold text-white/60">
        {available} of {max}
      </span>
    </span>
  );
}

/** Questions, time limit and finishing XP, as one quiet line. */
function QuizFacts({ quiz, className = "" }: { quiz: QuizCard; className?: string }) {
  const time = quizTimeLabel(quiz.duration_seconds);
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft ${className}`}>
      <span>
        {quiz.questions_count} {quiz.questions_count === 1 ? "question" : "questions"}
      </span>
      <span className="inline-flex items-center gap-1">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        {time ?? "No time limit"}
      </span>
      {quiz.xp_reward ? (
        <span className="inline-flex items-center gap-1">
          <Zap className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />+{quiz.xp_reward} XP for finishing
        </span>
      ) : null}
    </p>
  );
}

function QuizRow({ quiz, done, onStart }: { quiz: QuizCard; done: boolean; onStart: () => void }) {
  return (
    <article className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6" data-testid={`hub-quiz-${quiz.id}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {quiz.league ? (
            <Link href={`/leagues/${quiz.league.id}`} className="inline-flex items-center gap-1.5 font-medium text-primary hover:text-ink hover:underline">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" /> {quiz.league.name}
            </Link>
          ) : (
            <span className="text-ink-soft">Practice quiz</span>
          )}
          {done && (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
              <Check className="h-3.5 w-3.5" aria-hidden="true" /> Played
            </span>
          )}
        </div>
        <h3 className="font-display mt-1.5 text-xl font-bold tracking-tight text-ink">{quiz.title}</h3>
        {quiz.description && <p className="mt-1 line-clamp-2 max-w-prose text-sm leading-relaxed text-ink-soft">{quiz.description}</p>}
        <QuizFacts quiz={quiz} className="mt-2" />
        {done && <p className="mt-1.5 text-xs text-ink-soft">Replays keep your streak but earn no XP.</p>}
      </div>
      <button
        type="button"
        onClick={onStart}
        className={`inline-flex shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
          done ? "border border-line bg-white text-ink hover:border-primary hover:text-primary" : "bg-primary text-white hover:bg-primary-dark"
        }`}
      >
        <Play className="h-4 w-4" aria-hidden="true" /> {done ? "Play again" : "Start"}
      </button>
    </article>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`border px-3.5 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
        active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink-soft"
      }`}
    >
      {children}
    </button>
  );
}

/** Every active league, the student's own first, each linking to its page and board. */
function LeaguesList({ leagues }: { leagues: HubLeagueItem[] | null }) {
  return (
    <section aria-labelledby="hub-leagues">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="hub-leagues" className="font-display flex items-center gap-2 text-2xl font-bold tracking-tight text-ink">
          <Crown className="h-5 w-5 text-primary" aria-hidden="true" /> Leagues
        </h2>
        <Link href="/leagues" className="text-sm font-semibold text-primary hover:text-ink hover:underline">
          See all
        </Link>
      </div>
      {leagues === null ? (
        <p className="mt-4 text-sm text-ink-soft">Loading leagues…</p>
      ) : leagues.length === 0 ? (
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">No leagues are open yet.</p>
      ) : (
        <ul className="mt-3 border-y border-line bg-white sm:border-x">
          {leagues.map((l) => (
            <li key={l.id} className="border-b border-line last:border-b-0">
              <Link
                href={`/leagues/${l.id}`}
                className="flex items-center gap-3 px-3 py-3 hover:bg-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
              >
                <span
                  aria-hidden="true"
                  className={`grid h-9 w-9 shrink-0 place-items-center text-base ${l.joined ? "bg-primary text-white" : "bg-mist text-ink-soft"}`}
                >
                  {l.icon ?? <Crown className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{l.name}</span>
                  <span className="block text-xs text-ink-soft tabular-nums">
                    {l.members} {l.members === 1 ? "member" : "members"}, {l.quizzes} {l.quizzes === 1 ? "quiz" : "quizzes"}
                  </span>
                </span>
                {l.joined ? (
                  <span className="shrink-0 text-xs font-semibold text-primary">Joined</span>
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function BoardCard({
  rows,
  period,
  onPeriod,
  page,
  lastPage,
  busy,
  onPage,
}: {
  rows: BoardRow[];
  period: Period;
  onPeriod: (p: Period) => void;
  page: number;
  lastPage: number;
  busy: boolean;
  onPage: (page: number) => void;
}) {
  return (
    <section aria-labelledby="hub-board">
      <h2 id="hub-board" className="font-display flex items-center gap-2 text-2xl font-bold tracking-tight text-ink">
        <Trophy className="h-5 w-5 text-gold-deep" aria-hidden="true" /> XP leaderboard
      </h2>
      <div className="mt-4 flex gap-5 border-b border-line text-sm" role="tablist" aria-label="Leaderboard period">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            role="tab"
            aria-selected={period === p.key}
            onClick={() => onPeriod(p.key)}
            className={`-mb-px border-b-2 pb-2 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              period === p.key ? "border-gold text-ink" : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">No XP earned in this period yet. Play a quiz to take first place.</p>
      ) : (
        <ol className={`mt-2 transition-opacity ${busy ? "opacity-60" : ""}`} data-testid="hub-board" aria-busy={busy}>
          {rows.map((row) => (
            <li
              key={row.user_id}
              className={`flex items-center gap-3 border-b border-line px-2 py-2.5 text-sm last:border-b-0 ${
                row.is_current_user ? "-mx-px border-l-2 border-l-primary bg-white font-semibold" : ""
              }`}
            >
              <span
                className={`font-display w-7 text-center text-lg font-bold tabular-nums ${row.rank === 1 ? "text-gold-deep" : "text-ink-soft"}`}
              >
                {row.rank}
              </span>
              <span className="min-w-0 flex-1 truncate text-ink">{row.is_current_user ? "You" : row.name}</span>
              <span className="tabular-nums text-ink">
                {row.total_xp} <span className="text-xs font-normal text-ink-soft">XP</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <BoardPager page={page} lastPage={lastPage} onPage={onPage} busy={busy} tone="plain" />
    </section>
  );
}

function RecordsList({ streak }: { streak: StreakInfo }) {
  const records: [string, number][] = [
    ["Best day streak", streak.daily_participation_best ?? 0],
    ["Correct answers in a row now", streak.consecutive_correct_current ?? 0],
    ["Best run of correct answers", streak.consecutive_correct_best ?? 0],
  ];
  return (
    <section aria-labelledby="hub-records">
      <h2 id="hub-records" className="font-display text-2xl font-bold tracking-tight text-ink">
        Your records
      </h2>
      <dl className="mt-3 border-t border-line text-sm">
        {records.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 border-b border-line py-2.5">
            <dt className="text-ink-soft">{label}</dt>
            <dd className="font-display text-lg font-bold tabular-nums text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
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
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-primary">{quiz.league ? quiz.league.name : "Practice quiz"}</p>
          <h2 className="font-display mt-0.5 text-3xl font-bold tracking-tight text-ink">{quiz.title}</h2>
        </div>
        {secondsLeft !== null && (
          <span
            data-testid="quiz-timer"
            aria-label={`Time left for the quiz: ${formatCountdown(secondsLeft)}`}
            className={`font-display inline-flex items-center gap-2 px-4 py-2 text-lg font-bold tabular-nums ${lowTime ? "bg-red-600 text-white" : "bg-ink text-white"}`}
          >
            <Clock className={`h-4 w-4 ${lowTime ? "text-white" : "text-gold"}`} aria-hidden="true" /> {formatCountdown(secondsLeft)}
          </span>
        )}
      </div>

      <div>
        <div className="flex justify-between text-sm text-ink-soft">
          <span className="inline-flex items-center gap-2">
            <span>
              Question <strong className="font-semibold text-ink">{current + 1}</strong> of {questions.length}
            </span>
            <DifficultyChip value={question.difficulty} />
          </span>
          <span>{answered} answered</span>
        </div>
        <div className="mt-2 h-1 overflow-hidden bg-line">
          <div className="h-full bg-primary motion-safe:transition-[width]" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
        </div>
      </div>

      <article className="rounded-2xl border border-line bg-white p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-ink-soft">
            {question.points} {question.points === 1 ? "point" : "points"}
            {question.question_type === "multiple_choice" ? ". Pick every correct answer." : ""}
            {question.question_type === "fill_blank" ? ". Type your answer." : ""}
            {question.question_type === "ordering" ? ". Put these in the right order." : ""}
            {question.question_type === "matching" ? ". Match each item." : ""}
          </p>
          {locked ? (
            <span data-testid="question-timer" className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
              <Timer size={14} /> Time&apos;s up
            </span>
          ) : questionLeft !== null ? (
            <span
              data-testid="question-timer"
              aria-label={`Time left for this question: ${formatQuestionTimer(questionLeft)}`}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums ${questionLeft <= 5 ? "bg-red-100 text-red-700" : "bg-accent text-primary"}`}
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
            <label htmlFor={`answer-${question.id}`} className="text-sm font-medium text-ink-soft">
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
              className="mt-1 w-full rounded-xl border-2 border-line p-4 text-lg focus:border-primary focus:outline-none disabled:bg-mist disabled:text-ink-soft"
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
                className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left text-base text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 ${checked ? "border-primary bg-accent" : "border-line bg-white hover:border-primary/50"}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${checked ? "bg-primary text-white" : "border border-line text-ink-soft"}`}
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
              className="inline-flex items-center gap-2 border border-line px-3 py-2 text-sm font-medium text-gold-deep hover:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
              className={`h-9 w-9 text-sm font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${i === current ? "ring-2 ring-ink ring-offset-2 ring-offset-mist" : ""} ${isDone ? "bg-primary text-white" : "border border-line bg-white text-ink-soft"}`}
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
          className="inline-flex items-center gap-2 border border-line bg-white px-4 py-3 font-semibold text-ink hover:border-ink-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40"
        >
          <ArrowLeft size={16} /> Back
        </button>
        {last ? (
          <button
            disabled={submitting}
            onClick={onSubmit}
            data-testid="submit-quiz"
            className="bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50"
          >
            {submitting ? "Submitting…" : answered < questions.length ? `Submit (${questions.length - answered} unanswered)` : "Submit answers"}
          </button>
        ) : (
          <button
            onClick={() => setCurrent(current + 1)}
            className="inline-flex items-center gap-2 bg-primary px-6 py-3 font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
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
      <p className="mb-2 text-sm text-ink-soft">First item at the top. Use the arrows to move an item.</p>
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
              className={`flex items-center gap-3 rounded-xl border-2 bg-white p-3 ${dragFrom === i ? "border-primary opacity-60" : "border-line"}`}
            >
              {!disabled && <GripVertical size={16} className="hidden shrink-0 cursor-grab text-ink-soft/50 sm:block" aria-hidden="true" />}
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">{i + 1}</span>
              <OptionContent option={option} />
              <span className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  data-move={`${id}-up`}
                  aria-label={`Move ${name} up`}
                  disabled={disabled || i === 0}
                  onClick={() => move(i, i - 1, "up")}
                  className="rounded-md border p-1.5 text-ink-soft hover:border-primary/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-30"
                >
                  <ChevronUp size={16} />
                </button>
                <button
                  type="button"
                  data-move={`${id}-down`}
                  aria-label={`Move ${name} down`}
                  disabled={disabled || i === order.length - 1}
                  onClick={() => move(i, i + 1, "down")}
                  className="rounded-md border p-1.5 text-ink-soft hover:border-primary/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-30"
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
            className={`grid gap-3 rounded-xl border-2 p-3 sm:grid-cols-2 sm:items-center ${value ? "border-primary bg-accent" : "border-line"}`}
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
              className="w-full rounded-lg border-2 border-line bg-white p-3 text-base focus:border-primary focus:outline-none disabled:bg-mist disabled:text-ink-soft"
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
    <section className="space-y-5" data-testid="quiz-result">
      <div className="relative overflow-hidden bg-ink p-6 text-white sm:p-8">
        <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-1 bg-gold" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm text-white/60">{quiz?.title ?? "Quiz finished"}</p>
            <h2 className="font-display mt-1 text-3xl font-bold tracking-tight">
              {pct === 100 ? "Perfect score." : pct >= 70 ? "Great work." : "Quiz finished."}
            </h2>
            <p className="mt-2 text-sm text-white/75">
              {result.correct_count} of {result.total_questions} correct in {formatDuration(result.duration_seconds)}
            </p>
          </div>
          <p className="font-display text-7xl font-bold leading-none tabular-nums" aria-label={`Score ${pct} percent`}>
            {pct}
            <span className="text-3xl text-white/60">%</span>
          </p>
        </div>
        <dl className="mt-6 grid grid-cols-3 border-t border-white/15">
          <div className="border-r border-white/15 py-3 pr-3">
            <dt className="flex items-center gap-1.5 text-xs text-white/60">
              <Zap className="h-3.5 w-3.5 text-gold" aria-hidden="true" /> XP won
            </dt>
            <dd className="font-display mt-1 text-2xl font-bold tabular-nums">+{total}</dd>
          </div>
          <div className="border-r border-white/15 px-3 py-3 sm:px-5">
            <dt className="flex items-center gap-1.5 text-xs text-white/60">
              <Flame className="h-3.5 w-3.5 text-gold" aria-hidden="true" /> Day streak
            </dt>
            <dd className="font-display mt-1 text-2xl font-bold tabular-nums">{streakDays}</dd>
          </div>
          <div className="px-3 py-3 sm:px-5">
            <dt className="flex items-center gap-1.5 text-xs text-white/60">
              <Trophy className="h-3.5 w-3.5 text-gold" aria-hidden="true" /> Quiz rank
            </dt>
            <dd className="font-display mt-1 text-2xl font-bold tabular-nums">{g?.quiz_rank ? ordinal(g.quiz_rank) : "–"}</dd>
          </div>
        </dl>
      </div>

      {g?.awards_withheld && (
        <div className="border-l-4 border-gold bg-white p-4 text-sm text-ink">
          You already earned XP on this quiz, so this replay earns none. It still counts for your day streak.
        </div>
      )}

      {lines.length > 0 && (
        <div className="border border-line bg-white p-5 sm:p-6">
          <h3 className="font-display text-xl font-bold tracking-tight text-ink">Where your XP came from</h3>
          <ul className="mt-3 text-sm">
            {lines.map((line) => (
              <li key={line.key} className="flex justify-between gap-3 border-b border-line py-2">
                <span className="text-ink-soft">{line.label}</span>
                <strong className="tabular-nums text-ink">+{line.xp} XP</strong>
              </li>
            ))}
            <li className="flex justify-between gap-3 pt-2.5">
              <span className="font-semibold text-ink">Total</span>
              <strong className="font-display text-lg tabular-nums text-ink">+{total} XP</strong>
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
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-white p-5 sm:p-6">
          <div>
            <p className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <Crown size={16} className="text-primary" /> {leagueName}
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              {g?.league_member
                ? `+${g?.league_points ?? 0} league points${g?.league_rank ? `. You're ${ordinal(g.league_rank)} this week.` : "."}`
                : "Join this league to have your XP count on its leaderboard."}
            </p>
          </div>
          <Link
            href={`/leagues/${leagueId}`}
            className="border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {g?.league_member ? "See league board" : "Open league"}
          </Link>
        </div>
      )}

      {podium && podium.rows.length > 0 && (
        <div className="border border-line bg-white p-5 sm:p-6">
          <h3 className="font-display text-xl font-bold tracking-tight text-ink">Top players on this quiz</h3>
          <p className="mt-0.5 text-sm text-ink-soft">{podium.total_players} played. Ranked by correct answers, then time.</p>
          <ol className="mt-3">
            {podium.rows.slice(0, 5).map((row) => (
              <li
                key={row.user_id}
                className={`flex items-center gap-3 border-b border-line px-2 py-2.5 text-sm last:border-b-0 ${row.is_current_user ? "border-l-2 border-l-primary font-semibold" : ""}`}
              >
                <span className={`font-display w-7 text-center text-lg font-bold tabular-nums ${row.rank === 1 ? "text-gold-deep" : "text-ink-soft"}`}>
                  {row.rank}
                </span>
                <span className="min-w-0 flex-1 truncate text-ink">{row.is_current_user ? "You" : row.name}</span>
                <span className="tabular-nums text-ink-soft">
                  {row.correct_answers} of {row.total_questions}, {formatDuration(row.time_used_seconds)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="font-display pt-2 text-2xl font-bold tracking-tight text-ink">Review your answers</h3>
        {result.answers.map((answer, i) => (
          <article key={answer.question_id} className="border border-line bg-white p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${answer.is_correct ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}
              >
                {answer.is_correct ? <Check size={14} /> : <X size={14} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium text-ink-soft">
                  Question {i + 1}
                  <DifficultyChip value={answer.difficulty} />
                </p>
                <RichQuestion question={answer} compact />
                <ReviewAnswer answer={answer} />
                {answer.explanation && <MathText as="p" className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">{answer.explanation}</MathText>}
              </div>
            </div>
          </article>
        ))}
      </div>

      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 bg-primary px-5 py-3 font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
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
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm leading-relaxed text-ink" data-testid="quiz-passage">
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
      {question.media?.chart && <QuizChart chart={question.media.chart} className="rounded-xl border bg-white p-3 text-ink" />}
      {question.media?.table && <QuizTable table={question.media.table} className="text-ink" />}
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
          <span className="text-ink-soft">Your answer: </span>
          <span className={answer.is_correct ? "font-semibold text-emerald-700" : "font-semibold text-red-700"}>{answer.answer_text || "No answer"}</span>
        </p>
        {!answer.is_correct && answer.accepted_answers && answer.accepted_answers.length > 0 && (
          <p>
            <span className="text-ink-soft">Correct answer: </span>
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
        const tone = isRight ? "border-emerald-300 bg-emerald-50" : isChosen ? "border-red-300 bg-red-50" : "border-line";
        return (
          <li key={option.id} className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${tone}`}>
            <span className="font-semibold text-ink-soft">{String.fromCharCode(65 + oi)}</span>
            <OptionContent option={option} />
            {isChosen && <span className="ml-auto shrink-0 text-xs font-semibold text-ink-soft">Your pick</span>}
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
        <p className="text-xs font-semibold text-ink-soft">Your order</p>
        <ol className="mt-1 space-y-1.5">
          {yours.map((row) => {
            const tone = row.inPlace === true ? "border-emerald-300 bg-emerald-50" : row.inPlace === false ? "border-red-300 bg-red-50" : "border-line";
            return (
              <li key={row.option.id} className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${tone}`}>
                <span className="font-semibold text-ink-soft">{row.position}.</span>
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
          <p className="text-xs font-semibold text-ink-soft">Correct order</p>
          <ol className="mt-1 space-y-1.5">
            {correct.map((option, i) => (
              <li key={option.id} className="flex items-start gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2">
                <span className="font-semibold text-ink-soft">{i + 1}.</span>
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
        const tone = row.isRight === true ? "border-emerald-300 bg-emerald-50" : row.isRight === false ? "border-red-300 bg-red-50" : "border-line";
        return (
          <li key={row.option.id} className={`flex items-start gap-2 rounded-lg border px-3 py-2 ${tone}`}>
            <span className="font-semibold text-ink-soft">{i + 1}.</span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <OptionContent option={row.option} />
              <span>
                <span className="text-ink-soft">Your match: </span>
                <span className="font-semibold">{row.given ?? "No match"}</span>
              </span>
              {row.isRight === false && row.correct && (
                <span>
                  <span className="text-ink-soft">Correct match: </span>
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
