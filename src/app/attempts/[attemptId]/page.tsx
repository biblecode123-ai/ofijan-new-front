"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Clock, Loader2, AlertTriangle, WifiOff, Send, CheckCircle2, LogIn, Lock,
} from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  useQuizEngine, formatTimer, type WarningLevel,
} from "@shared/hooks/useQuizEngine";

/**
 * In-quiz player (personal attempt timer).
 *
 * - The attempt timer is driven by the server's `remaining_seconds` anchored
 *   to monotonic performance.now(); refreshing the page re-fetches the attempt
 *   and re-anchors — the timer NEVER restarts.
 * - Warning states: >5min normal, ≤5min yellow, ≤1min red pulsing.
 * - Answers auto-save in the background and are mirrored to localStorage.
 * - At 00:00 all inputs lock and the attempt auto-submits, then redirects to
 *   the result page.
 */
export default function AttemptPlayerPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = params?.attemptId ?? null;
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();

  const {
    attempt, status, error, answers, remainingSeconds, warningLevel,
    offline, submitting, submitError, expiredOverlay,
    selectAnswer, submit, retry,
  } = useQuizEngine(attemptId, {
    onSubmitted: id => router.push(`/attempts/${id}/result`),
  });

  // If the student isn't authenticated the API will 401 — bounce to login.
  useEffect(() => {
    if (!isLoading && !isLoggedIn && attemptId) {
      router.replace(`/login?redirect=${encodeURIComponent(`/attempts/${attemptId}`)}`);
    }
  }, [isLoading, isLoggedIn, attemptId, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading your quiz attempt…</p>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center max-w-md">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-bold text-gray-900 text-lg mb-2">Couldn't load the attempt</h1>
          <p className="text-sm text-gray-500 mb-5">{error}</p>
          <button
            onClick={retry}
            className="px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (status === "conflict") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl p-8 border border-red-100 shadow-sm text-center max-w-md">
          <Lock className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-bold text-gray-900 text-lg mb-2">Quiz open in another tab</h1>
          <p className="text-sm text-gray-500 mb-5">{error}</p>
          <button
            onClick={() => router.push("/quiz-engine")}
            className="px-5 py-2.5 bg-gray-900 text-white text-sm font-bold rounded-xl hover:bg-gray-800 transition-all"
          >
            Back to quizzes
          </button>
        </div>
      </div>
    );
  }

  if (status === "submitted") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center max-w-md">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <h1 className="font-bold text-gray-900 text-lg mb-2">Quiz submitted!</h1>
          <p className="text-sm text-gray-500 mb-5">Redirecting you to your results…</p>
          <button
            onClick={() => attemptId && router.push(`/attempts/${attemptId}/result`)}
            className="px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all"
          >
            View results
          </button>
        </div>
      </div>
    );
  }

  if (!attempt) return null;

  const timerTone = (level: WarningLevel) =>
    level === "critical"
      ? "bg-red-600 text-white animate-pulse shadow-lg shadow-red-300"
      : level === "warning"
        ? "bg-amber-400 text-amber-950"
        : "bg-gray-900 text-white";

  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      {/* Expiry overlay — locks everything and auto-submits */}
      {expiredOverlay && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="bg-white rounded-3xl p-8 text-center max-w-sm w-full shadow-2xl">
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-red-50 border border-red-200 flex items-center justify-center">
              <Clock className="w-7 h-7 text-red-500" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900 mb-2">Time has expired</h2>
            <p className="text-sm text-gray-500 mb-6">Submitting your quiz…</p>
            {submitError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">{submitError}</p>
            )}
            <div className="flex items-center justify-center gap-2 text-primary">
              <Loader2 className="w-5 h-5 animate-spin" /> Submitting
            </div>
          </div>
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Header + attempt timer */}
        <div className="sticky top-0 z-40 -mx-4 px-4 py-3 bg-gray-50/95 backdrop-blur border-b border-gray-200/80 mb-6">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-extrabold text-gray-900 truncate">{attempt.quiz_title || "Quiz"}</h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {attempt.total_questions} questions · Server-tracked timer
              </p>
            </div>
            <div className={`flex-shrink-0 rounded-2xl px-4 py-2.5 text-center ${timerTone(warningLevel)}`}>
              <div className="text-[9px] uppercase tracking-widest font-bold opacity-80">Time Remaining</div>
              <div className="text-xl md:text-2xl font-black tabular-nums leading-none mt-0.5">
                {remainingSeconds === null ? "--:--" : formatTimer(remainingSeconds)}
              </div>
            </div>
          </div>

          {offline && (
            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-100 border border-amber-200 rounded-xl px-3 py-2">
              <WifiOff className="w-3.5 h-3.5 flex-shrink-0" />
              Working offline. Answers saved locally and will sync when you reconnect — your timer keeps running on server time.
            </div>
          )}
          {submitError && !expiredOverlay && (
            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" /> {submitError}
            </div>
          )}
        </div>

        {/* Questions */}
        <div className="space-y-5">
          {attempt.questions.map(q => {
            const selected = answers[q.question_id];
            const answered = selected !== undefined;
            return (
              <div key={q.question_id} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                <div className="flex items-start gap-3 mb-4">
                  <span className="flex-shrink-0 w-7 h-7 rounded-lg bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                    {q.position + 1}
                  </span>
                  <p className="text-sm font-semibold text-gray-900 leading-relaxed">{q.question_text}</p>
                </div>

                <div className="space-y-2">
                  {q.options.map(opt => {
                    const active = selected === opt.option_id;
                    return (
                      <button
                        key={opt.option_id}
                        type="button"
                        disabled={expiredOverlay || submitting}
                        onClick={() => selectAnswer(q.question_id, opt.option_id)}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-all flex items-center gap-3 ${
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-gray-200 bg-white text-gray-700 hover:border-primary/40 hover:bg-gray-50"
                        } disabled:opacity-60 disabled:cursor-not-allowed`}
                      >
                        <span className={`flex-shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center ${active ? "border-primary" : "border-gray-300"}`}>
                          {active && <span className="w-2 h-2 rounded-full bg-primary" />}
                        </span>
                        <span>{opt.option_text}</span>
                      </button>
                    );
                  })}
                </div>

                <p className={`text-[11px] mt-3 font-medium ${answered ? "text-emerald-600" : "text-gray-400"}`}>
                  {answered ? "✓ Answer saved" : "Not answered yet"}
                </p>
              </div>
            );
          })}
        </div>

        {/* Submit */}
        <div className="mt-8">
          <button
            onClick={() => void submit()}
            disabled={submitting || expiredOverlay || status !== "in_progress"}
            className="w-full py-4 bg-gradient-to-r from-primary to-primary-dark text-white font-bold rounded-2xl hover:shadow-lg hover:shadow-primary/25 hover:scale-[1.005] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Submitting…</>
            ) : (
              <><Send className="w-5 h-5" /> Submit Quiz</>
            )}
          </button>
          <p className="text-[11px] text-gray-400 text-center mt-3">
            Your quiz will auto-submit when the timer reaches 00:00.
          </p>
        </div>
      </div>
    </main>
  );
}
