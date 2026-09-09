"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Clock, Play, Loader2, Lock, LogIn, AlertTriangle, Trophy, Flame,
  CheckCircle2, ChevronRight, Zap, Medal, RotateCcw, History as HistoryIcon,
  RefreshCw, Sparkles, TrendingUp,
} from "lucide-react";
import { quizEngineApi } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import { useAvailabilityCountdown, formatCountdown } from "@shared/hooks/useQuizEngine";
import type { QuizEngineQuiz, QuizEngineMeProfile, QuizEngineAttempt, QuizEngineStats } from "@shared/lib/apiTypes";

/**
 * Quiz Home — Today's Quiz hero + gamification stats header + available-quiz grid.
 *
 * Today's Quiz is the newest published challenge in the current availability
 * window (the list endpoint returns them newest-first). Its per-student state
 * is derived from the backend's idempotent resume endpoint — never guessed
 * client-side: no attempt → Start, in_progress → Resume, submitted → View Result.
 */
export default function QuizEngineListPage() {
  const router = useRouter();
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizEngineQuiz[]>([]);
  const [profile, setProfile] = useState<QuizEngineMeProfile | null>(null);
  const [stats, setStats] = useState<QuizEngineStats | null>(null);
  const [todaysAttempt, setTodaysAttempt] = useState<QuizEngineAttempt | null | "none">(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await quizEngineApi.list()) as { data?: unknown };
      const data = Array.isArray(res?.data) ? res.data : [];
      
      // Premium gating: Hide quizzes from non-premium users
      const isPremium = !!user?.is_premium;
      const filteredData = isPremium 
        ? (data as QuizEngineQuiz[])
        : (data as QuizEngineQuiz[]).filter(q => {
            // If the backend doesn't have is_premium on the quiz, 
            // we assume all quizzes are premium-gated as per user instructions.
            // Adjust logic if specific quizzes are not premium.
            return false; 
          });

      setQuizzes(filteredData);
      if (filteredData.length === 0) {
        setError("No quizzes are available right now. Check back soon!");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load quizzes");
    } finally {
      setLoading(false);
    }
  }, []);

  // Gamification stats header — optional; never blocks the page when it fails.
  const loadProfile = useCallback(async () => {
    if (!isLoggedIn) return;
    try {
      const [meRes, statsRes] = await Promise.all([
        quizEngineApi.me(),
        quizEngineApi.stats().catch(() => null), // stats endpoint is additive; tolerate absence
      ]);
      const meData = (meRes as { data?: QuizEngineMeProfile })?.data ?? (meRes as unknown as QuizEngineMeProfile);
      setProfile(meData);
      if (statsRes) {
        setStats((statsRes as { data?: QuizEngineStats })?.data ?? (statsRes as unknown as QuizEngineStats));
      }
    } catch {
      setProfile(null);
    }
  }, [isLoggedIn]);

  // Today's Quiz per-student state via the authoritative resume endpoint.
  const loadTodaysAttempt = useCallback(async (quizId: string | undefined) => {
    if (!quizId) {
      setTodaysAttempt("none");
      return;
    }
    if (!isLoggedIn) {
      setTodaysAttempt("none");
      return;
    }
    try {
      const res = (await quizEngineApi.resume(quizId)) as { data?: QuizEngineAttempt };
      const data = res?.data ?? (res as unknown as QuizEngineAttempt);
      setTodaysAttempt(data ?? "none");
    } catch {
      // No attempt exists yet (404 / ATTEMPT_NOT_SUBMITTED) — that's the Start state.
      setTodaysAttempt("none");
    }
  }, [isLoggedIn]);

  useEffect(() => {
    void loadQuizzes();
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadTodaysAttempt(quizzes[0]?.id);
  }, [quizzes, loadTodaysAttempt]);

  const startQuiz = async (quiz: QuizEngineQuiz) => {
    setStartError(null);
    if (!isLoggedIn) {
      router.push(`/login?redirect=${encodeURIComponent("/quizzes")}`);
      return;
    }
    setStarting(String(quiz.id));
    try {
      const res = (await quizEngineApi.start(String(quiz.id))) as { data?: { id?: string } };
      const attemptId = res?.data?.id;
      if (!attemptId) throw new Error("No attempt was returned by the server");
      router.push(`/attempts/${attemptId}`);
    } catch (e) {
      const err = e as { code?: string; message?: string; status?: number };
      if (err?.code === "ATTEMPT_ALREADY_EXISTS" || err?.status === 409) {
        try {
          const r = (await quizEngineApi.resume(String(quiz.id))) as { data?: { id?: string } };
          const id = r?.data?.id;
          if (id) {
            router.push(`/attempts/${id}/result`);
            return;
          }
        } catch {
          /* fall through */
        }
        setStartError("You already completed this quiz.");
        return;
      }
      // Standard-exam quizzes aren't in the quiz-engine — hand off to the exam
      // mode selection (Gaming mode). Genuine quiz-engine failures surface the
      // real error instead of silently redirecting.
      if (quiz.is_exam_table === true) {
        router.push(`/student/exam/${quiz.id}/select-mode`);
        return;
      }
      setStartError(err?.code === "QUIZ_EXPIRED" ? "This quiz has expired." : (err?.message ?? "Failed to start quiz"));
    } finally {
      setStarting(null);
    }
  };

  const today = quizzes[0] ?? null;

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#594fb6] via-[#4a409d] to-[#2d2a5e] text-white">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-16 w-80 h-80 bg-[#7b6fd8]/40 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              COMPETITIVE QUIZZES
            </div>
            <button
              onClick={loadQuizzes}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
            Find a challenge, earn{" "}
            <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
              XP
            </span>
            , and climb the leaderboard.
          </h1>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            Each quiz opens for a limited 24-hour window and runs on a personal attempt timer. Times are tracked on the server — refresh or switch tabs and your timer picks up exactly where it was.
          </p>
        </div>

        <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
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
              icon={<Medal className="w-4 h-4 text-amber-500" />}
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
              className="group bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md hover:border-primary/30 transition-all flex items-center justify-between"
            >
              <div>
                <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-1">Leaderboard</div>
                <div className="font-bold text-gray-900 group-hover:text-primary transition-colors">View rankings →</div>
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

        {/* Quiz statistics strip — own aggregates from /quiz-engine/stats. Gated on
            stats !== null so a backend without the endpoint shows nothing instead
            of misleading zeros; the gamification header above still renders. */}
        {isLoggedIn && stats !== null && (
          <div className="mb-8 bg-white rounded-3xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5" />
                </span>
                Your Quiz Stats
              </h2>
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
                lifetime totals
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <MiniStat label="Completed" value={String(stats?.quizzes_completed ?? 0)} />
              <MiniStat label="Answered" value={String(stats?.questions_answered ?? 0)} />
              <MiniStat label="Accuracy" value={`${stats?.overall_accuracy ?? 0}%`} />
              <MiniStat label="Correct" value={String(stats?.correct_answers ?? 0)} />
              <MiniStat label="Points Earned" value={String(stats?.total_points_earned ?? 0)} />
              <MiniStat label="Best Streak" value={`${stats?.best_streak ?? 0} days`} />
            </div>
          </div>
        )}

        {startError && (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {startError}
          </div>
        )}

        {/* Today's Quiz hero */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg md:text-xl font-extrabold text-gray-900 flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
              Today&apos;s Quiz
            </h2>
          </div>

          {loading ? (
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm animate-pulse">
              <div className="h-6 w-1/3 bg-gray-200 rounded mb-4" />
              <div className="h-4 w-2/3 bg-gray-200 rounded mb-3" />
              <div className="h-10 w-40 bg-gray-100 rounded-xl" />
            </div>
          ) : today ? (
            <TodayQuizCard
              quiz={today}
              attemptState={todaysAttempt}
              authLoading={authLoading}
              isLoggedIn={isLoggedIn}
              starting={starting === today.id}
              onStart={() => void startQuiz(today)}
            />
          ) : (
            <div className="bg-white rounded-3xl p-8 border border-dashed border-gray-300 text-center">
              <Clock className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">Today&apos;s Quiz is not available right now.</p>
              <p className="text-sm text-gray-400 mt-1">Check back soon — a new challenge is on the way.</p>
            </div>
          )}
        </section>

        {/* All available quizzes */}
        <section>
          <h2 className="text-lg md:text-xl font-extrabold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </span>
            Available Quizzes
          </h2>

          {error && quizzes.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
              <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 font-medium mb-1">{error}</p>
              <button
                onClick={() => void loadQuizzes()}
                className="mt-3 px-4 py-2 bg-primary/10 text-primary text-sm font-semibold rounded-xl hover:bg-primary/20 transition-all"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {quizzes.map(quiz => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  starting={starting === quiz.id}
                  onStart={() => void startQuiz(quiz)}
                />
              ))}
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
    <div className="bg-gray-50 rounded-xl px-3 py-2.5 text-center">
      <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-0.5">{label}</div>
      <div className="font-bold text-gray-900 text-lg tabular-nums truncate">{value}</div>
    </div>
  );
}

function StatCard({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">{label}</div>
      </div>
      <div className="font-black text-gray-900 text-lg leading-tight truncate">{value}</div>
      {sub && <div className="text-[11px] text-gray-400 mt-0.5 truncate">{sub}</div>}
    </div>
  );
}

function TodayQuizCard({
  quiz, attemptState, authLoading, isLoggedIn, starting, onStart,
}: {
  quiz: QuizEngineQuiz;
  attemptState: QuizEngineAttempt | null | "none";
  authLoading: boolean;
  isLoggedIn: boolean;
  starting: boolean;
  onStart: () => void;
}) {
  const availability = useAvailabilityCountdown(quiz.remaining_availability ?? null);
  const isExamTable = quiz.is_exam_table === true;
  const expired = !isExamTable && (availability === null || availability <= 0 || quiz.expires_at === null);
  const minutes = quiz.duration_minutes ?? 0;

  const completed = attemptState !== "none" && attemptState !== null && attemptState?.status !== "in_progress";
  const inProgress = attemptState !== "none" && attemptState !== null && attemptState?.status === "in_progress";

  return (
    <div className="bg-gradient-to-br from-primary to-primary-dark rounded-3xl p-6 md:p-8 text-white shadow-xl shadow-primary/20 relative overflow-hidden">
      <div className="absolute -top-16 -right-16 w-56 h-56 bg-white/10 rounded-full" />
      <div className="absolute top-20 right-10 w-24 h-24 bg-white/5 rounded-full" />

      <div className="relative">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-3">
              <Trophy className="w-3.5 h-3.5" /> Today&apos;s Challenge
            </div>
            <h3 className="text-2xl md:text-3xl font-extrabold leading-tight mb-2">{quiz.title}</h3>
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
              <span className={`backdrop-blur rounded-lg px-3 py-1.5 ${expired ? "bg-red-500/30" : isExamTable ? "bg-white/15 text-white/80" : "bg-emerald-400/25 text-emerald-100"}`}>
                {expired
                  ? "Window closed"
                  : isExamTable
                    ? "Always available"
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
                ) : completed ? (
                  <Link
                    href={attemptState ? `/attempts/${attemptState.id}/result` : "/quizzes"}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary font-bold rounded-2xl hover:shadow-lg hover:scale-[1.02] transition-all"
                  >
                    <CheckCircle2 className="w-5 h-5" /> View Result
                  </Link>
                ) : inProgress && attemptState ? (
                  <Link
                    href={`/attempts/${attemptState.id}`}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary font-bold rounded-2xl hover:shadow-lg hover:scale-[1.02] transition-all"
                  >
                    <RotateCcw className="w-5 h-5" /> Resume Quiz
                  </Link>
                ) : (
                  <button
                    onClick={onStart}
                    disabled={expired || starting}
                    className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all ${
                      expired
                        ? "bg-white/20 text-white/60 cursor-not-allowed"
                        : "bg-white text-primary hover:shadow-lg hover:scale-[1.02]"
                    }`}
                  >
                    {starting ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Starting...</>
                    ) : expired ? (
                      <><Lock className="w-5 h-5" /> Unavailable</>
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

function QuizCard({ quiz, starting, onStart }: { quiz: QuizEngineQuiz; starting: boolean; onStart: () => void }) {
  const availability = useAvailabilityCountdown(quiz.remaining_availability ?? null);
  const isExamTable = quiz.is_exam_table === true;
  const expired = !isExamTable && (availability === null || availability <= 0 || quiz.expires_at === null);
  const minutes = quiz.duration_minutes ?? 0;

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col">
      <h3 className="font-bold text-gray-900 text-lg leading-snug mb-1">{quiz.title}</h3>
      {quiz.description && (
        <p className="text-sm text-gray-500 mb-4 line-clamp-2">{quiz.description}</p>
      )}

      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-gray-50 rounded-xl px-3 py-2.5">
          <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">Questions</div>
          <div className="font-bold text-gray-900">{quiz.total_questions}</div>
        </div>
        <div className="bg-gray-50 rounded-xl px-3 py-2.5">
          <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">Duration</div>
          <div className="font-bold text-gray-900">{minutes} {minutes === 1 ? "Minute" : "Minutes"}</div>
        </div>
      </div>

      <div
        className={`mb-5 px-3 py-2.5 rounded-xl border text-sm font-semibold flex items-center gap-2 ${
          expired
            ? "bg-red-50 border-red-200 text-red-600"
            : "bg-emerald-50 border-emerald-200 text-emerald-700"
        }`}
        title="Availability window ends at the server's expires_at — never your device clock"
      >
        <Clock className="w-4 h-4 flex-shrink-0" />
        {expired ? (
          <span>Quiz Expired</span>
        ) : isExamTable ? (
          <span>Always available</span>
        ) : (
          <span>Quiz available for: <span className="tabular-nums">{formatCountdown(availability ?? 0)}</span></span>
        )}
      </div>

      <div className="mt-auto space-y-2">
        <button
          onClick={onStart}
          disabled={expired || starting}
          className={`w-full py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
            expired
              ? "bg-gray-100 text-gray-400 cursor-not-allowed"
              : "bg-gradient-to-r from-primary to-primary-dark text-white hover:shadow-lg hover:shadow-primary/25 hover:scale-[1.01] disabled:opacity-60"
          }`}
        >
          {starting ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Starting...</>
          ) : expired ? (
            <><Lock className="w-4 h-4" /> Start Quiz</>
          ) : (
            <><Play className="w-4 h-4" /> Start Quiz</>
          )}
        </button>
        <Link
          href={`/quizzes/${quiz.id}`}
          className="w-full py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-1"
        >
          View details <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
