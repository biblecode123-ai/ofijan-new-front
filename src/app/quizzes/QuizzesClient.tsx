"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Clock, Play, Loader2, Lock, LogIn, AlertTriangle, Trophy, Flame,
  CheckCircle2, ChevronRight, Zap, Medal, RotateCcw, History as HistoryIcon,
  RefreshCw, Sparkles, TrendingUp,
} from "lucide-react";
import { quizEngineApi, quizAttemptStatusFrom, quizStartInGamingMode, quizExamIdFor, quizResultHref } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import { useAvailabilityCountdown, formatCountdown } from "@shared/hooks/useQuizEngine";
import { opensLabel } from "@shared/lib/quizData";
import type { QuizEngineQuiz, QuizEngineMeProfile } from "@shared/lib/apiTypes";

/**
 * Quiz Home — Today's Quiz hero + gamification stats header + available-quiz grid.
 *
 * Today's Quiz is the newest published challenge in the current availability
 * window (the list endpoint returns them newest-first). Its per-student state
 * is derived from the backend's idempotent resume endpoint — never guessed
 * client-side: no attempt → Start, in_progress → Resume, submitted → View Result.
 */
export default function QuizEngineListPage({
  initialQuizzes = null,
  initialMeta = null,
}: {
  /**
   * The public quiz list as the server fetched it, so quiz titles are in the
   * first HTML. The browser still reloads the list once sign-in state is
   * known (signed-in students get their own attempt state).
   */
  initialQuizzes?: QuizEngineQuiz[] | null;
  initialMeta?: { current_page: number; last_page: number } | null;
} = {}) {
  const router = useRouter();
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizEngineQuiz[]>(() => initialQuizzes ?? []);
  const [profile, setProfile] = useState<QuizEngineMeProfile | null>(null);
  const [loading, setLoading] = useState(!initialQuizzes);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ current_page: number; last_page: number } | null>(initialMeta);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadQuizzes = useCallback(async (page = 1, quiet = false) => {
    // quiet: refresh the server-rendered list without swapping it for a skeleton.
    if (page === 1) setLoading(!quiet);
    else setLoadingMore(true);
    setError(null);
    try {
      // Backend-authoritative: the /quizzes (or guest /quizzes/public) list is
      // already scoped to the quiz category, audience-filtered and paginated
      // by the server. NO client-side premium filtering — the backend decides
      // what this student may see, and start-time errors surface the rest.
      const res = await quizEngineApi.list({ page });
      const data = Array.isArray(res?.data) ? res.data : [];
      setMeta(res?.meta ?? null);
      setQuizzes((prev) => (page === 1 ? data : [...prev, ...data.filter((q) => !prev.some((p) => p.id === q.id))]));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load quizzes");
      // A failed background refresh keeps the list the server rendered.
      if (page === 1 && !quiet) setQuizzes([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // Gamification stats header — ONE aggregate call (/quizzes/my/profile);
  // never blocks the page when it fails.
  const loadProfile = useCallback(async () => {
    if (!isLoggedIn) return;
    try {
      const meRes = await quizEngineApi.me();
      const meData = (meRes as { data?: QuizEngineMeProfile })?.data ?? (meRes as unknown as QuizEngineMeProfile);
      setProfile(meData ?? null);
    } catch {
      setProfile(null);
    }
  }, [isLoggedIn]);

  // Per-quiz attempt state comes from the list payload's my_attempt (id +
  // status) — never guessed client-side, and the resume endpoint is NOT called
  // here: POSTing /quizzes/{id}/start just to render a page would create
  // attempts as a side effect.
  // Wait for auth to RESOLVE before fetching: firing at mount would run
  // loadProfile before isLoggedIn flips true (its guard bails and the stats
  // never load) and fetch the guest list for authed users. One fetch, with
  // the right credentials.
  useEffect(() => {
    if (authLoading) return;
    void loadQuizzes(1, Boolean(initialQuizzes?.length));
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isLoggedIn]);

  // Quizzes are attempted through the standard exam flow in GAMING mode (the
  // only mode the backend allows for the quiz category). The start endpoint
  // resumes an ongoing attempt and refuses a completed one — both handled
  // here without extra round-trips.
  const startQuiz = async (quiz: QuizEngineQuiz) => {
    setStartError(null);
    if (!isLoggedIn) {
      router.push(`/login?redirect=${encodeURIComponent("/quizzes")}`);
      return;
    }
    setStarting(String(quiz.id));
    const res = await quizStartInGamingMode(quiz.id);
    if (res.ok) {
      // The attempt is live — gaming mode resumes it (the start endpoint
      // returns the existing attempt), so this is safe on double-clicks too.
      router.push(`/student/exam/${quizExamIdFor(quiz.id)}/gaming`);
      return;
    }
    if (res.code === "QUIZ_ALREADY_COMPLETED") {
      const attempt = quizAttemptStatusFrom(quiz.my_attempt);
      if (attempt) {
        router.push(quizResultHref(attempt.id));
        return;
      }
      setStartError("You already completed this quiz.");
    } else if (res.code === "INSUFFICIENT_ENTITLEMENT") {
      setStartError("This quiz is not included in your current subscription plan.");
    } else {
      setStartError(res.message);
    }
    setStarting(null);
  };

  const today =
    quizzes.find((q) => q.availability === "active") ??
    quizzes.find((q) => q.availability !== "expired") ??
    quizzes[0] ??
    null;

  return (
    <main className="min-h-screen bg-mist">
      {/* Hero Section — exam-paper grid on royal purple */}
      <section className="relative overflow-hidden bg-primary text-white">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => void loadQuizzes()}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
            Find a challenge, earn XP, and climb the leaderboard.
          </h1>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            Each quiz opens for a limited 24-hour window and runs on a personal attempt timer. Times are tracked on the server — refresh or switch tabs and your timer picks up exactly where it was.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">

        {/* Gamification stats header */}
        {isLoggedIn && (
          <div className="mb-8 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              icon={<Zap className="w-4 h-4 text-primary" />}
              label="XP Today"
              value={`+${profile?.xp_earned_today ?? 0}`}
              sub={profile ? `${profile.lifetime_xp} lifetime` : "…"}
            />
            <StatCard
              icon={<Medal className="w-4 h-4 text-gold-deep" />}
              label="League"
              value={profile?.my_league?.name ?? "Unranked"}
              sub={profile?.xp_to_next_league != null ? `${profile.xp_to_next_league} XP to next` : undefined}
            />
            <StatCard
              icon={<Flame className="w-4 h-4 text-orange-500" />}
              label="Current Streak"
              value={`${profile?.streak?.current_streak ?? 0} Days`}
              sub={profile?.streak?.is_at_risk ? "Play today to keep it!" : `${profile?.streak?.longest_streak ?? 0} best`}
            />
            <Link
              href="/leagues"
              className="group bg-white rounded-2xl p-4 border border-line hover:border-primary/30 transition-all flex items-center justify-between"
            >
              <div>
                <div className="text-xs text-ink-soft font-semibold mb-1">Leaderboard</div>
                <div className="font-bold text-ink group-hover:text-primary transition-colors">View rankings →</div>
              </div>
              <Trophy className="w-5 h-5 text-primary/40 group-hover:text-primary transition-colors" />
            </Link>
          </div>
        )}

        {/* Quiz History link — always available to logged-in students, independent
            of the stats endpoint (which may not be deployed everywhere). */}
        {isLoggedIn && (
          <div className="mb-4 flex justify-end gap-4">
            <Link
              href="/quizzes/history"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-primary-dark transition-colors"
            >
              <HistoryIcon className="w-4 h-4" /> Quiz History <ChevronRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/quizzes/performance"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-primary-dark transition-colors"
            >
              <TrendingUp className="w-4 h-4" /> Performance <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Quiz statistics strip — served by the /quizzes/my/profile aggregate
            (stats block); hidden entirely when the backend didn't provide it
            instead of rendering misleading zeros. */}
        {isLoggedIn && profile?.stats != null && (
          <div className="mb-8 bg-white rounded-2xl border border-line p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-ink flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5" />
                </span>
                Your Quiz Stats
              </h2>
              <span className="text-[11px] font-semibold text-ink-soft">
                lifetime totals
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <MiniStat label="Completed" value={String(profile?.stats?.quizzes_completed ?? 0)} />
              <MiniStat label="Answered" value={String(profile?.stats?.questions_answered ?? 0)} />
              <MiniStat label="Accuracy" value={`${profile?.stats?.overall_accuracy ?? 0}%`} />
              <MiniStat label="Correct" value={String(profile?.stats?.correct_answers ?? 0)} />
              <MiniStat label="Total XP" value={String(profile?.lifetime_xp ?? 0)} />
            </div>
          </div>
        )}

        {startError && (
          <div className="mb-6 px-4 py-3 bg-destructive/5 border border-destructive/20 text-destructive text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {startError}
          </div>
        )}

        {/* Today's Quiz hero */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg md:text-xl font-bold text-ink flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
              Today&apos;s Quiz
            </h2>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-6 border border-line animate-pulse">
              <div className="h-6 w-1/3 bg-mist rounded mb-4" />
              <div className="h-4 w-2/3 bg-mist rounded mb-3" />
              <div className="h-10 w-40 bg-mist rounded-xl" />
            </div>
          ) : today ? (
            <TodayQuizCard
              quiz={today}
              attempt={quizAttemptStatusFrom(today.my_attempt)}
              authLoading={authLoading}
              isLoggedIn={isLoggedIn}
              starting={starting === today.id}
              onStart={() => void startQuiz(today)}
            />
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-dashed border-line text-center">
              <Clock className="w-10 h-10 text-line mx-auto mb-3" />
              <p className="text-ink-soft font-medium">Today&apos;s Quiz is not available right now.</p>
              <p className="text-sm text-ink-soft mt-1">Check back soon — a new challenge is on the way.</p>
            </div>
          )}
        </section>

        {/* All available quizzes */}
        <section>
          <h2 className="font-display text-lg md:text-xl font-bold text-ink mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </span>
            Available Quizzes
          </h2>

          {error && quizzes.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-line">
              <Clock className="w-12 h-12 text-line mx-auto mb-3" />
              <p className="text-ink-soft font-medium mb-1">{error}</p>
              <button
                onClick={() => void loadQuizzes()}
                className="mt-3 px-4 py-2 bg-primary/10 text-primary text-sm font-semibold rounded-xl hover:bg-primary/20 transition-all"
              >
                Retry
              </button>
            </div>
          ) : !loading && quizzes.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-line">
              <Trophy className="w-12 h-12 text-line mx-auto mb-3" />
              <p className="text-ink-soft font-medium">No quizzes are available right now.</p>
              <p className="text-sm text-ink-soft mt-1">Check back soon — a new challenge is on the way.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {quizzes.map(quiz => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  attempt={quizAttemptStatusFrom(quiz.my_attempt)}
                  starting={starting === quiz.id}
                  onStart={() => void startQuiz(quiz)}
                />
              ))}
            </div>
          )}

          {/* Backend pagination — page 2+ is fetched server-side on demand
              (appended after dedupe), never downloaded up-front. */}
          {meta && meta.current_page < meta.last_page && (
            <div className="mt-8 text-center">
              <button
                onClick={() => void loadQuizzes(meta.current_page + 1)}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary/10 text-primary text-sm font-bold rounded-xl hover:bg-primary/20 disabled:opacity-60 transition-all"
              >
                {loadingMore ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Loading…</>
                ) : (
                  <>Load more quizzes</>
                )}
              </button>
            </div>
          )}
        </section>

        {!isLoggedIn && !authLoading && (
          <div className="mt-10 text-center">
            <Link
              href={`/login?redirect=${encodeURIComponent("/quizzes")}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary/10 text-primary text-sm font-bold rounded-xl hover:bg-primary/20 transition-all"
            >
              <LogIn className="w-4 h-4" /> Log in to start quizzes and earn XP
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-mist rounded-xl px-3 py-2.5 text-center">
      <div className="text-xs text-ink-soft font-semibold mb-0.5">{label}</div>
      <div className="font-bold text-ink text-lg tabular-nums truncate">{value}</div>
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-line">
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <div className="text-xs text-ink-soft font-semibold">{label}</div>
      </div>
      <div className="font-black text-ink text-lg leading-tight truncate">{value}</div>
      {sub && <div className="text-[11px] text-ink-soft mt-0.5 truncate">{sub}</div>}
    </div>
  );
}

function TodayQuizCard({
  quiz, attempt, authLoading, isLoggedIn, starting, onStart,
}: {
  quiz: QuizEngineQuiz;
  attempt: { id: string; status: 'started' | 'in_progress' | 'completed' } | null;
  authLoading: boolean;
  isLoggedIn: boolean;
  starting: boolean;
  onStart: () => void;
}) {
  const availability = useAvailabilityCountdown(quiz.remaining_availability ?? null);
  // Availability status is the backend's word (availability), refined by the
  // server-anchored countdown when a window exists. No window → always open.
  const expired =
    quiz.availability === "expired" ||
    (!quiz.expires_at ? false : availability !== null && availability <= 0);
  const upcoming = quiz.availability === "upcoming";
  const minutes =
    quiz.duration_seconds != null
      ? Math.max(1, Math.round(quiz.duration_seconds / 60))
      : quiz.duration_minutes ?? 0;

  const completed = attempt?.status === "completed";
  const inProgress = attempt?.status === "started" || attempt?.status === "in_progress";

  return (
    <div className="bg-primary rounded-2xl p-6 md:p-8 text-white relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
        aria-hidden="true"
      />

      <div className="relative">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 bg-white/15 px-3 py-1 rounded-full text-[11px] font-bold mb-3">
              <Trophy className="w-3.5 h-3.5" /> Today&apos;s Challenge
            </div>
            <h3 className="font-display text-2xl md:text-3xl font-bold leading-tight mb-2">{quiz.title}</h3>
            {quiz.description && (
              <p className="text-white/70 text-sm mb-4 line-clamp-2">{quiz.description}</p>
            )}
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="bg-white/15 backdrop-blur rounded-lg px-3 py-1.5">
                {quiz.total_questions} Questions
              </span>
              <span className="bg-white/15 backdrop-blur rounded-lg px-3 py-1.5">
                {minutes} {minutes === 1 ? "Minute" : "Minutes"}
              </span>
              <span className={`rounded-lg px-3 py-1.5 ${expired ? "bg-white/25 text-white" : upcoming ? "bg-white/15 text-white/80" : "bg-gold/90 text-ink"}`}>
                {expired
                  ? "Window closed"
                  : upcoming
                    ? opensLabel(quiz.starts_at)
                    : `Open for ${formatCountdown(availability ?? 0)}`}
              </span>
            </div>
          </div>

          <div className="flex-shrink-0 flex flex-col gap-3 md:items-end">
            {!authLoading && (
              <>
                {!isLoggedIn ? (
                  <Link
                    href={`/login?redirect=${encodeURIComponent("/quizzes")}`}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary font-bold rounded-2xl hover:shadow-lg hover:scale-[1.02] transition-all"
                  >
                    <LogIn className="w-5 h-5" /> Log in to start
                  </Link>
                ) : completed && attempt ? (
                  <Link
                    href={quizResultHref(attempt.id)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary font-bold rounded-2xl hover:shadow-lg hover:scale-[1.02] transition-all"
                  >
                    <CheckCircle2 className="w-5 h-5" /> View Result
                  </Link>
                ) : inProgress ? (
                  <Link
                    href={`/student/exam/${quizExamIdFor(quiz.id)}/gaming`}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary font-bold rounded-2xl hover:shadow-lg hover:scale-[1.02] transition-all"
                  >
                    <RotateCcw className="w-5 h-5" /> Resume in Gaming Mode
                  </Link>
                ) : (
                  <button
                    onClick={onStart}
                    disabled={expired || upcoming || starting}
                    className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all ${
                      expired || upcoming
                        ? "bg-white/20 text-white/60 cursor-not-allowed"
                        : "bg-white text-primary hover:shadow-lg hover:scale-[1.02]"
                    }`}
                  >
                    {starting ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Starting...</>
                    ) : expired ? (
                      <><Lock className="w-5 h-5" /> Unavailable</>
                    ) : upcoming ? (
                      <><Lock className="w-5 h-5" /> Not open yet</>
                    ) : (
                      <><Play className="w-5 h-5" /> Start Quiz</>
                    )}
                  </button>
                )}
              </>
            )}
            <Link
              href={`/quizzes/${quiz.id}`}
              className="inline-flex items-center gap-1 text-white/80 hover:text-white text-sm font-semibold transition-colors"
            >
              View details <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>


      </div>
    </div>
  );
}

function QuizCard({ quiz, attempt, starting, onStart }: {
  quiz: QuizEngineQuiz;
  attempt: { id: string; status: 'started' | 'in_progress' | 'completed' } | null;
  starting: boolean;
  onStart: () => void;
}) {
  const availability = useAvailabilityCountdown(quiz.remaining_availability ?? null);
  // Same server-authoritative availability logic as the hero card.
  const expired =
    quiz.availability === "expired" ||
    (!quiz.expires_at ? false : availability !== null && availability <= 0);
  const upcoming = quiz.availability === "upcoming";
  const minutes =
    quiz.duration_seconds != null
      ? Math.max(1, Math.round(quiz.duration_seconds / 60))
      : quiz.duration_minutes ?? 0;
  const completed = attempt?.status === "completed";
  const inProgress = attempt?.status === "started" || attempt?.status === "in_progress";

  return (
    <div className="bg-white rounded-2xl p-6 border border-line hover:border-primary/40 transition-all flex flex-col">
      <h3 className="font-bold text-ink text-lg leading-snug mb-1">{quiz.title}</h3>
      {quiz.description && (
        <p className="text-sm text-ink-soft mb-4 line-clamp-2">{quiz.description}</p>
      )}

      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-mist rounded-xl px-3 py-2.5">
          <div className="text-xs text-ink-soft font-semibold">Questions</div>
          <div className="font-bold text-ink">{quiz.total_questions}</div>
        </div>
        <div className="bg-mist rounded-xl px-3 py-2.5">
          <div className="text-xs text-ink-soft font-semibold">Duration</div>
          <div className="font-bold text-ink">{minutes} {minutes === 1 ? "Minute" : "Minutes"}</div>
        </div>
      </div>

      <div
        className={`mb-5 px-3 py-2.5 rounded-xl border text-sm font-semibold flex items-center gap-2 ${
          expired
            ? "bg-destructive/5 border-destructive/20 text-destructive"
            : "bg-primary/5 border-primary/20 text-primary"
        }`}
        title="Availability window ends at the server's expires_at — never your device clock"
      >
        <Clock className="w-4 h-4 flex-shrink-0" />
        {expired ? (
          <span>Quiz Expired</span>
        ) : upcoming ? (
          <span>{opensLabel(quiz.starts_at)}</span>
        ) : (
          <span>Quiz available for: <span className="tabular-nums">{formatCountdown(availability ?? 0)}</span></span>
        )}
      </div>

      <div className="mt-auto space-y-2">
        {completed && attempt ? (
          <Link
            href={quizResultHref(attempt.id)}
            className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" /> View Result
          </Link>
        ) : inProgress ? (
          <Link
            href={`/student/exam/${quizExamIdFor(quiz.id)}/gaming`}
            className="w-full py-3 rounded-xl bg-amber-500 text-white text-sm font-bold hover:bg-amber-600 transition-all flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Resume in Gaming Mode
          </Link>
        ) : (
          <button
            onClick={onStart}
            disabled={expired || upcoming || starting}
            className={`w-full py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
              expired || upcoming
                ? "bg-mist text-ink-soft cursor-not-allowed"
                : "bg-primary text-white hover:bg-primary-dark disabled:opacity-60"
            }`}
          >
            {starting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Starting...</>
            ) : expired ? (
              <><Lock className="w-4 h-4" /> Start Quiz</>
            ) : upcoming ? (
              <><Lock className="w-4 h-4" /> Not open yet</>
            ) : (
              <><Play className="w-4 h-4" /> Start in Gaming Mode</>
            )}
          </button>
        )}
        <Link
          href={`/quizzes/${quiz.id}`}
          className="w-full py-2.5 rounded-xl border border-line text-ink-soft text-sm font-semibold hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-1"
        >
          View details <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
