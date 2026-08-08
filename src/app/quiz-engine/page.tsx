"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, Play, Loader2, Lock, LogIn, AlertTriangle, Trophy } from "lucide-react";
import { quizEngineApi } from "@shared/lib/api";
import { useAuth } from "@shared/contexts/AuthContext";
import { useAvailabilityCountdown, formatCountdown } from "@shared/hooks/useQuizEngine";
import type { QuizEngineQuiz } from "@shared/lib/apiTypes";

/**
 * Quiz Information & List Page (dual-timer concept, availability window).
 *
 * Each card shows the 24-hour availability countdown driven ONLY by the
 * backend's `remaining_availability` (anchored via monotonic performance.now),
 * and disables "Start Quiz" when the window has expired.
 */
export default function QuizEngineListPage() {
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizEngineQuiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);

  const loadQuizzes = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await quizEngineApi.list()) as { data?: unknown };
      const data = Array.isArray(res?.data) ? res.data : [];
      setQuizzes(data as QuizEngineQuiz[]);
      if (data.length === 0) {
        setError("No quizzes are available right now. Check back soon!");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load quizzes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQuizzes();
  }, []);

  const startQuiz = async (quiz: QuizEngineQuiz) => {
    setStartError(null);
    if (!isLoggedIn) {
      router.push(`/login?redirect=${encodeURIComponent("/quiz-engine")}`);
      return;
    }
    setStarting(quiz.id);
    try {
      const res = (await quizEngineApi.start(quiz.id)) as { data?: { id?: string } };
      const attemptId = res?.data?.id;
      if (!attemptId) throw new Error("No attempt was returned by the server");
      router.push(`/attempts/${attemptId}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to start quiz";
      // The backend reports availability failures as QUIZ_EXPIRED (403).
      setStartError(msg === "QUIZ_EXPIRED" ? "This quiz has expired." : msg);
    } finally {
      setStarting(null);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary mb-2">
            <Trophy className="w-4 h-4" />
            TIMED QUIZZES
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">
            Available Quizzes
          </h1>
          <p className="text-gray-500 text-sm md:text-base">
            Each quiz opens for a limited 24-hour window and runs on a personal attempt timer.
            Times are tracked on the server — refresh or switch tabs and your timer picks up exactly where it was.
          </p>
          {!isLoggedIn && !authLoading && (
            <Link
              href={`/login?redirect=${encodeURIComponent("/quiz-engine")}`}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary text-sm font-bold rounded-xl hover:bg-primary/20 transition-all"
            >
              <LogIn className="w-4 h-4" /> Log in to start quizzes
            </Link>
          )}
        </div>

        {startError && (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {startError}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100 animate-pulse">
                <div className="h-5 w-3/4 bg-gray-200 rounded mb-3" />
                <div className="h-3 w-1/2 bg-gray-200 rounded mb-4" />
                <div className="h-10 bg-gray-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : error && quizzes.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
            <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 font-medium mb-1">{error}</p>
            <button onClick={() => void loadQuizzes()} className="mt-3 px-4 py-2 bg-primary/10 text-primary text-sm font-semibold rounded-xl hover:bg-primary/20 transition-all">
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
      </div>
    </main>
  );
}

function QuizCard({ quiz, starting, onStart }: { quiz: QuizEngineQuiz; starting: boolean; onStart: () => void }) {
  const availability = useAvailabilityCountdown(quiz.remaining_availability ?? null);
  const expired = availability === null || availability <= 0 || quiz.expires_at === null;
  const minutes = quiz.duration_minutes ?? 0;

  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col">
      <h2 className="font-bold text-gray-900 text-lg leading-snug mb-1">{quiz.title}</h2>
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
        ) : (
          <span>Quiz available for: <span className="tabular-nums">{formatCountdown(availability)}</span></span>
        )}
      </div>

      <div className="mt-auto">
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
        {expired && !starting && (
          <p className="text-[11px] text-gray-400 text-center mt-2">The 24-hour availability window for this quiz has closed.</p>
        )}
      </div>
    </div>
  );
}
