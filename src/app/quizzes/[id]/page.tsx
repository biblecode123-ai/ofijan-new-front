"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Clock, Play, Loader2, Lock, LogIn, AlertTriangle, Trophy,
  CheckCircle2, ChevronLeft, ListChecks, Hourglass, Award, ShieldCheck,
} from "lucide-react";
import { quizEngineApi } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import { useAvailabilityCountdown, formatCountdown } from "@shared/hooks/useQuizEngine";
import type { QuizEngineQuiz, QuizEngineAttempt } from "@shared/lib/apiTypes";

/**
 * Quiz Details — rules, availability window, and the authoritative start flow.
 *
 * Fetches the quiz from the public list (the dedicated detail endpoint is a
 * planned backend addition); a quiz absent from the live list is either
 * unpublished or outside its 24h window → shown as unavailable.
 * Completed / in-progress states come from the backend resume endpoint, so the
 * button is always truthful: Start / Resume / View Result.
 */
export default function QuizDetailsPage() {
  const params = useParams<{ id: string }>();
  const quizId = params?.id ?? null;
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [quiz, setQuiz] = useState<QuizEngineQuiz | null | "unavailable">(null);
  const [attemptState, setAttemptState] = useState<QuizEngineAttempt | null | "none">(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  // Rules of Hooks: this must run unconditionally on every render, before any
  // early return. Pass null while the quiz is still loading/unavailable.
  const availability = useAvailabilityCountdown(
    quiz && quiz !== "unavailable" ? quiz.remaining_availability ?? null : null,
  );
  const isExamTable = quiz !== null && quiz !== "unavailable" && quiz.is_exam_table === true;
  const expired =
    !isExamTable &&
    (availability === null ||
      availability <= 0 ||
      (quiz !== null && quiz !== "unavailable" && quiz.expires_at === null));

  const loadQuiz = useCallback(async () => {
    if (!quizId) return;
    setLoading(true);
    setError(null);
    try {
      const res = (await quizEngineApi.list()) as { data?: unknown };
      const data = Array.isArray(res?.data) ? res.data : [];
      const found = (data as QuizEngineQuiz[]).find(q => String(q.id) === String(quizId));
      setQuiz(found ?? "unavailable");
    } catch (e) {
      setQuiz("unavailable");
      setError(e instanceof Error ? e.message : "Failed to load quiz");
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  const loadAttempt = useCallback(async () => {
    if (!quizId || !isLoggedIn) {
      setAttemptState("none");
      return;
    }
    try {
      const res = (await quizEngineApi.resume(quizId)) as { data?: QuizEngineAttempt };
      const data = res?.data ?? (res as unknown as QuizEngineAttempt);
      setAttemptState(data ?? "none");
    } catch {
      setAttemptState("none");
    }
  }, [quizId, isLoggedIn]);

  useEffect(() => {
    void loadQuiz();
  }, [loadQuiz]);

  useEffect(() => {
    void loadAttempt();
  }, [loadAttempt]);

  const startQuiz = async () => {
    if (!quiz || quiz === "unavailable") return;
    setError(null);
    if (!isLoggedIn) {
      router.push(`/login?redirect=${encodeURIComponent(`/quizzes/${quiz.id}`)}`);
      return;
    }
    setStarting(true);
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
        setError("You already completed this quiz.");
        return;
      }
      // Standard-exam quizzes aren't in the quiz-engine — hand off to the exam
      // mode selection (Gaming mode). Genuine quiz-engine failures surface the
      // real error instead of silently redirecting.
      if (quiz.is_exam_table === true) {
        router.push(`/student/exam/${quiz.id}/select-mode`);
        return;
      }
      setError(err?.code === "QUIZ_EXPIRED" ? "This quiz has expired." : (err?.message ?? "Failed to start quiz"));
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading quiz…</p>
        </div>
      </main>
    );
  }

  if (quiz === "unavailable" || !quiz) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h1 className="text-2xl font-extrabold text-gray-900 mb-2">Quiz Not Available</h1>
          <p className="text-gray-500 text-sm mb-2">
            {error ?? "This quiz is outside its availability window or has not been published yet."}
          </p>
          <p className="text-gray-400 text-xs mb-6">Each quiz opens for a limited 24-hour window — check back when a new challenge goes live.</p>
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

  const minutes = quiz.duration_minutes ?? 0;
  const completed = attemptState !== "none" && attemptState !== null && attemptState?.status !== "in_progress";
  const inProgress = attemptState !== "none" && attemptState !== null && attemptState?.status === "in_progress";

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <Link
          href="/quizzes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-primary transition-colors mb-6"
        >
          <ChevronLeft className="w-4 h-4" /> All Quizzes
        </Link>

        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Hero */}
          <div className="bg-gradient-to-br from-primary to-primary-dark px-6 md:px-8 py-8 text-white">
            <div className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-3">
              <Trophy className="w-3.5 h-3.5" /> Quiz #{quiz.id.slice(0, 4).toUpperCase()}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold leading-tight mb-2">{quiz.title}</h1>
            {quiz.description && <p className="text-white/70 text-sm">{quiz.description}</p>}
          </div>

          <div className="p-6 md:p-8">
            {error && (
              <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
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
                value={expired ? "Closed" : isExamTable ? "Always open" : formatCountdown(availability ?? 0)}
                valueClass={expired ? "text-red-600" : "text-emerald-600"}
              />
            </div>

            {/* Rules */}
            <div className="bg-gray-50 rounded-2xl border border-gray-100 p-5 mb-8">
              <h2 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" /> Rules
              </h2>
              <ul className="space-y-2 text-sm text-gray-600">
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
                  className="flex-1 py-3.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-2xl hover:shadow-lg hover:shadow-primary/25 transition-all flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4" /> Log in to start
                </Link>
              ) : (
                <>
                  {completed ? (
                    <Link
                      href={attemptState ? `/attempts/${attemptState.id}/result` : "/quizzes"}
                      className="flex-1 py-3.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-2xl hover:shadow-lg hover:shadow-primary/25 transition-all flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" /> You already completed this quiz — View Result
                    </Link>
                  ) : inProgress && attemptState ? (
                    <Link
                      href={`/attempts/${attemptState.id}`}
                      className="flex-1 py-3.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-2xl hover:shadow-lg hover:shadow-primary/25 transition-all flex items-center justify-center gap-2"
                    >
                      <Play className="w-4 h-4" /> Resume Attempt
                    </Link>
                  ) : (
                    <button
                      onClick={() => void startQuiz()}
                      disabled={expired || starting}
                      className={`flex-1 py-3.5 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                        expired
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : "bg-gradient-to-r from-primary to-primary-dark text-white hover:shadow-lg hover:shadow-primary/25 disabled:opacity-60"
                      }`}
                    >
                      {starting ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Starting...</>
                      ) : expired ? (
                        <><Lock className="w-4 h-4" /> Quiz Unavailable</>
                      ) : (
                        <><Play className="w-4 h-4" /> Start Quiz</>
                      )}
                    </button>
                  )}
                </>
              )}
            </div>

            {expired && (
              <p className="text-[11px] text-gray-400 text-center mt-3">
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
    <div className="bg-gray-50 rounded-2xl p-3.5 border border-gray-100">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">{label}</div>
      </div>
      <div className={`font-bold text-gray-900 text-sm tabular-nums truncate ${valueClass ?? ""}`}>{value}</div>
    </div>
  );
}
