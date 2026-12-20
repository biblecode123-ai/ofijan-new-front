"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Clock, Play, Loader2, Lock, LogIn, AlertTriangle, Trophy,
  CheckCircle2, ChevronLeft, ListChecks, Hourglass, Award, ShieldCheck,
} from "lucide-react";
import { quizEngineApi, quizAttemptStatusFrom, quizStartInGamingMode, quizExamIdFor, quizResultHref } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import { useAvailabilityCountdown, formatCountdown } from "@shared/hooks/useQuizEngine";
import { formatQuizTime, opensLabel } from "@shared/lib/quizData";
import type { QuizEngineQuiz, QuizEngineAttempt } from "@shared/lib/apiTypes";

/**
 * Quiz Details — rules, availability window, and the authoritative start flow.
 *
 * The server passes the public copy of the quiz (so the title is in the first
 * HTML); the browser then reloads it with the student's own attempt state
 * (GET /quizzes/{id} when signed in, /quizzes/public/{id} for guests).
 * Completed / in-progress states come from the quiz payload, so the button is
 * always truthful: Start / Resume / View Result.
 */
export default function QuizDetailClient({
  quizId,
  initialQuiz = null,
}: {
  quizId: string;
  initialQuiz?: QuizEngineQuiz | null;
}) {
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [quiz, setQuiz] = useState<QuizEngineQuiz | null | "unavailable">(initialQuiz);
  const [loading, setLoading] = useState(!initialQuiz);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  // Rules of Hooks: this must run unconditionally on every render, before any
  // early return. Pass null while the quiz is still loading/unavailable.
  const availability = useAvailabilityCountdown(
    quiz && quiz !== "unavailable" ? quiz.remaining_availability ?? null : null,
  );
  const expired =
    quiz && quiz !== "unavailable" &&
    (quiz.availability === "expired" ||
      (!quiz.expires_at ? false : availability !== null && availability <= 0));

  // Not open yet: the server refuses a start before the quiz opens, so the
  // button waits too instead of leading to an error.
  const upcoming =
    quiz && quiz !== "unavailable" && quiz.availability === "upcoming";

  const loadQuiz = useCallback(async () => {
    if (!quizId) return;
    // With the server's copy on screen, refresh quietly instead of showing a spinner.
    if (!initialQuiz) setLoading(true);
    setError(null);
    try {
      // Direct single-quiz fetch (auth-aware): one request instead of
      // downloading the whole list to find one row.
      const found = await quizEngineApi.get(quizId);
      setQuiz(found ?? "unavailable");
    } catch (e) {
      // A failed refresh keeps the copy the server rendered.
      if (!initialQuiz) {
        setQuiz("unavailable");
        setError(e instanceof Error ? e.message : "Failed to load quiz");
      }
    } finally {
      setLoading(false);
    }
  }, [quizId, initialQuiz]);

  // Attempt state comes from the quiz payload's my_attempt (id + status).
  // The resume endpoint is NOT called on page load: POSTing /quizzes/{id}/start
  // just to render this page would create attempts as a side effect.
  const attemptState =
    quiz && quiz !== "unavailable"
      ? quizAttemptStatusFrom((quiz as unknown as { my_attempt?: unknown }).my_attempt)
      : null;

  useEffect(() => {
    void loadQuiz();
  }, [loadQuiz]);

  // Quizzes are attempted through the standard exam flow in GAMING mode (the
  // only mode the backend allows for the quiz category). The start endpoint
  // resumes an ongoing attempt and refuses a completed one — both handled
  // here without extra round-trips.
  const startQuiz = async () => {
    if (!quiz || quiz === "unavailable") return;
    setError(null);
    if (!isLoggedIn) {
      router.push(`/login?redirect=${encodeURIComponent(`/quizzes/${quiz.id}`)}`);
      return;
    }
    setStarting(true);
    const res = await quizStartInGamingMode(quiz.id);
    if (res.ok) {
      // The attempt is live — gaming mode resumes it (the start endpoint
      // returns the existing attempt), so this is safe on double-clicks too.
      router.push(`/student/exam/${quizExamIdFor(quiz.id)}/gaming`);
      return;
    }
    if (res.code === "DEPARTMENT_REQUIRED") {
      // Same place the test and study pages send students to pick one.
      router.push("/student/profile?focus=academic");
      return;
    }
    if (res.code === "QUIZ_ALREADY_COMPLETED") {
      if (attemptState) {
        router.push(quizResultHref(attemptState.id));
        return;
      }
      setError("You already completed this quiz.");
    } else if (res.code === "INSUFFICIENT_ENTITLEMENT") {
      setError("This quiz is not included in your current subscription plan.");
    } else {
      setError(res.message);
    }
    setStarting(false);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-mist flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-ink-soft text-sm">Loading quiz…</p>
        </div>
      </main>
    );
  }

  if (quiz === "unavailable" || !quiz) {
    return (
      <main className="min-h-screen bg-mist">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <Clock className="w-12 h-12 text-line mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold text-ink mb-2">Quiz Not Available</h1>
          <p className="text-ink-soft text-sm mb-2">
            {error ?? "This quiz is outside its availability window or has not been published yet."}
          </p>
          <p className="text-ink-soft text-xs mb-6">Each quiz opens for a limited 24-hour window — check back when a new challenge goes live.</p>
          <Link
            href="/quizzes"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all"
          >
            <ChevronLeft className="w-4 h-4" /> Back to Quizzes
          </Link>
        </div>
      </main>
    );
  }

  // duration_seconds is the server-truth (quiz total_time is unit-ambiguous
  // across categories). Fall back to duration_minutes for list-shaped data.
  const durationSeconds = quiz.duration_seconds ?? (quiz.duration_minutes ? quiz.duration_minutes * 60 : 0);
  const minutes = durationSeconds > 0 ? Math.max(1, Math.round(durationSeconds / 60)) : 0;
  const completed = attemptState?.status === "completed";
  const inProgress = attemptState?.status === "started" || attemptState?.status === "in_progress";

  return (
    <main className="min-h-screen bg-mist">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <Link
          href="/quizzes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-primary transition-colors mb-6"
        >
          <ChevronLeft className="w-4 h-4" /> All Quizzes
        </Link>

        <div className="bg-white rounded-2xl border border-line overflow-hidden">
          {/* Hero — exam-paper grid on royal purple */}
          <div className="relative bg-primary px-6 md:px-8 py-8 text-white overflow-hidden">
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
            <h1 className="font-display text-2xl md:text-3xl font-bold leading-tight mb-2">{quiz.title}</h1>
            {quiz.description && <p className="text-white/75 text-sm">{quiz.description}</p>}
            </div>
          </div>

          <div className="p-6 md:p-8">
            {error && (
              <div className="mb-6 px-4 py-3 bg-destructive/5 border border-destructive/20 text-destructive text-sm rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
              </div>
            )}

            {/* Quiz facts */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
              <Fact icon={<ListChecks className="w-4 h-4 text-primary" />} label="Questions" value={String(quiz.total_questions)} />
              <Fact icon={<Hourglass className="w-4 h-4 text-primary" />} label="Time Limit" value={`${minutes} ${minutes === 1 ? "min" : "mins"}`} />
              <Fact icon={<Award className="w-4 h-4 text-primary" />} label="Attempts" value="1" />
              <Fact
                icon={<Clock className="w-4 h-4 text-primary" />}
                label="Availability"
                value={
                  expired
                    ? "Closed"
                    : quiz.availability === "upcoming"
                      ? opensLabel(quiz.starts_at)
                      : !quiz.expires_at
                        ? "Always open"
                        : formatCountdown(availability ?? 0)
                }
                valueClass={expired ? "text-destructive" : "text-primary"}
              />
            </div>

            {(quiz.starts_at || quiz.expires_at) && (
              <p className="-mt-5 mb-8 text-xs text-ink-soft">
                {quiz.starts_at && <>Opens {formatQuizTime(quiz.starts_at)}</>}
                {quiz.starts_at && quiz.expires_at && " · "}
                {quiz.expires_at && <>Closes {formatQuizTime(quiz.expires_at)}</>}
                {" "}(Addis Ababa time)
              </p>
            )}

            {/* Rules */}
            <div className="bg-mist rounded-2xl border border-line p-5 mb-8">
              <h2 className="font-bold text-ink mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" /> Rules
              </h2>
              <ul className="space-y-2 text-sm text-ink-soft">
                <li className="flex gap-2"><span className="text-primary font-bold">•</span> You can attempt this quiz once.</li>
                <li className="flex gap-2"><span className="text-primary font-bold">•</span> Each correct answer earns points.</li>
                <li className="flex gap-2"><span className="text-primary font-bold">•</span> Incorrect answers do not earn points.</li>
                <li className="flex gap-2"><span className="text-primary font-bold">•</span> Unanswered questions do not earn points.</li>
                <li className="flex gap-2"><span className="text-primary font-bold">•</span> The timer starts when you start the attempt.</li>
                <li className="flex gap-2"><span className="text-primary font-bold">•</span> You cannot restart a completed attempt.</li>
                <li className="flex gap-2"><span className="text-primary font-bold">•</span> The attempt is automatically submitted when the timer expires.</li>
              </ul>
            </div>

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-3">
              {!isLoggedIn && !authLoading ? (
                <Link
                  href={`/login?redirect=${encodeURIComponent(`/quizzes/${quiz.id}`)}`}
                  className="flex-1 py-3.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4" /> Log in to start
                </Link>
              ) : (
                <>
                  {completed ? (
                    <Link
                      href={attemptState ? quizResultHref(attemptState.id) : "/quizzes"}
                      className="flex-1 py-3.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" /> You already completed this quiz — View Result
                    </Link>
                  ) : inProgress && attemptState ? (
                    <Link
                      href={`/student/exam/${quizExamIdFor(quiz.id)}/gaming`}
                      className="flex-1 py-3.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all flex items-center justify-center gap-2"
                    >
                      <Play className="w-4 h-4" /> Resume in Gaming Mode
                    </Link>
                  ) : (
                    <button
                      onClick={() => void startQuiz()}
                      disabled={expired || upcoming || starting}
                      className={`flex-1 py-3.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                        expired || upcoming
                          ? "bg-mist text-ink-soft cursor-not-allowed"
                          : "bg-primary text-white hover:bg-primary-dark disabled:opacity-60"
                      }`}
                    >
                      {starting ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Starting...</>
                      ) : expired ? (
                        <><Lock className="w-4 h-4" /> Quiz Unavailable</>
                      ) : upcoming ? (
                        <><Lock className="w-4 h-4" /> Not open yet</>
                      ) : (
                        <><Play className="w-4 h-4" /> Start in Gaming Mode</>
                      )}
                    </button>
                  )}
                </>
              )}
            </div>

            {expired && (
              <p className="text-[11px] text-ink-soft text-center mt-3">
                The 24-hour availability window for this quiz has closed.
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function Fact({ icon, label, value, valueClass }: { icon: React.ReactNode; label: string; value: string; valueClass?: string }) {
  return (
    <div className="bg-mist rounded-2xl p-3.5 border border-line">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <div className="text-xs text-ink-soft font-semibold">{label}</div>
      </div>
      <div className={`font-bold text-ink text-sm tabular-nums truncate ${valueClass ?? ""}`}>{value}</div>
    </div>
  );
}
