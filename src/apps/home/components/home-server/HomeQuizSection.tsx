"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Trophy,
  Gamepad2,
  Clock,
  Play,
  Loader2,
  Lock,
  LogIn,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  ChevronRight,
  Zap,
  Flame,
  Medal,
} from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  quizEngineApi,
  quizAttemptStatusFrom,
  quizStartInGamingMode,
  quizExamIdFor,
  quizResultHref,
} from "@shared/lib/apiClient";
import type { QuizEngineQuiz, QuizEngineMeProfile } from "@shared/lib/apiTypes";

/**
 * Home page "Quiz" tab.
 *
 * The quiz exam category is exam-scoped, not department-scoped, so this tab
 * lists the category's quiz exams directly (instead of the departments grid).
 * Every card opens the quiz in GAMING mode via the standard exam flow — the
 * only mode the backend allows for the quiz category — and completed quizzes
 * link to the quiz result page.
 */
export default function HomeQuizSection() {
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizEngineQuiz[]>([]);
  const [profile, setProfile] = useState<QuizEngineMeProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await quizEngineApi.list()) as { data?: unknown };
      const data = Array.isArray(res?.data) ? (res.data as QuizEngineQuiz[]) : [];
      setQuizzes(data);
      if (data.length === 0) setError("No quizzes are available right now. Check back soon!");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load quizzes");
    } finally {
      setLoading(false);
    }
  }, []);

  // Optional gamification strip — never blocks the page when it fails.
  const loadProfile = useCallback(async () => {
    if (!isLoggedIn) return;
    try {
      const res = (await quizEngineApi.me()) as { data?: QuizEngineMeProfile };
      setProfile(res?.data ?? null);
    } catch {
      setProfile(null);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    void load();
    void loadProfile();
  }, [load, loadProfile]);

  const start = async (quiz: QuizEngineQuiz) => {
    setStartError(null);
    if (!isLoggedIn) {
      router.push(`/login?redirect=${encodeURIComponent("/quizzes")}`);
      return;
    }
    setStartingId(String(quiz.id));
    const attempt = quizAttemptStatusFrom((quiz as unknown as { my_attempt?: unknown }).my_attempt);
    const res = await quizStartInGamingMode(quiz.id);
    if (res.ok) {
      // The attempt is live — gaming mode resumes it (start endpoint returns
      // the existing attempt), so this is safe for both fresh starts and
      // double-clicks.
      router.push(`/student/exam/${quizExamIdFor(quiz.id)}/gaming`);
      return;
    }
    if (res.code === "DEPARTMENT_REQUIRED") {
      // Same place the test and study pages send students to pick one.
      router.push("/student/profile?focus=academic");
      return;
    }
    if (res.code === "QUIZ_ALREADY_COMPLETED") {
      if (attempt) {
        router.push(quizResultHref(attempt.id));
        return;
      }
      setStartError("You already completed this quiz.");
    } else if (res.code !== "UNAUTHENTICATED") {
      setStartError(res.message);
    }
    setStartingId(null);
  };

  return (
    <div className="mb-16">
      {/* Tabs row — mirrored from the departments grid so the layout stays identical */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 -mx-1 px-1 scrollbar-thin">
        <span className="shrink-0 px-4 py-2 rounded-full text-sm font-semibold border bg-[#594fb6] text-white border-[#594fb6] shadow-md shadow-[#594fb6]/20">
          Quiz
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Quiz Challenges</h2>
          <p className="text-sm text-gray-500 mt-1">
            Quiz category · {quizzes.length} quiz{quizzes.length !== 1 ? "zes" : ""} available · played in gaming mode
          </p>
        </div>
        <Link
          href="/quizzes"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-sm font-semibold text-[#594fb6] hover:border-[#594fb6] transition shrink-0"
        >
          <Gamepad2 className="w-4 h-4" /> Open quizzes hub <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Compact gamification strip for signed-in students */}
      {isLoggedIn && profile && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-4 h-4 text-[#594fb6]" />
              <div className="text-xs text-gray-500 font-semibold">XP Today</div>
            </div>
            <div className="font-black text-gray-900 text-lg leading-tight">+{profile.xp_earned_today ?? 0}</div>
            <div className="text-[11px] text-gray-400 mt-0.5">{profile.lifetime_xp ?? 0} lifetime</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <Medal className="w-4 h-4 text-[#594fb6]" />
              <div className="text-xs text-gray-500 font-semibold">League</div>
            </div>
            <div className="font-black text-gray-900 text-lg leading-tight truncate">
              {profile.my_league?.name ?? "Unranked"}
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">
              {profile.xp_to_next_league != null ? `${profile.xp_to_next_league} XP to next` : "—"}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <Flame className="w-4 h-4 text-orange-500" />
              <div className="text-xs text-gray-500 font-semibold">Streak</div>
            </div>
            <div className="font-black text-gray-900 text-lg leading-tight">
              {profile.streak?.current_streak ?? 0} Days
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">{profile.streak?.longest_streak ?? 0} best</div>
          </div>
        </div>
      )}

      {startError && (
        <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {startError}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100 animate-pulse">
              <div className="h-5 w-2/3 bg-gray-100 rounded mb-3" />
              <div className="h-4 w-full bg-gray-100 rounded mb-2" />
              <div className="h-4 w-3/4 bg-gray-100 rounded mb-6" />
              <div className="h-10 w-full bg-gray-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : error && quizzes.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-200">
          <Trophy className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">{error}</p>
          <button
            onClick={() => void load()}
            className="mt-3 px-4 py-2 bg-[#594fb6]/10 text-[#594fb6] text-sm font-semibold rounded-xl hover:bg-[#594fb6]/20 transition"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {quizzes.map((quiz) => {
            const attempt = quizAttemptStatusFrom((quiz as unknown as { my_attempt?: unknown }).my_attempt);
            const completed = attempt?.status === "completed";
            const inProgress = attempt?.status === "started" || attempt?.status === "in_progress";
            const closed = quiz.availability === "expired";
            const upcoming = quiz.availability === "upcoming";
            const starting = startingId === String(quiz.id);
            const examId = quizExamIdFor(quiz.id);

            return (
              <div
                key={String(quiz.id)}
                className="bg-white rounded-2xl p-6 border border-gray-100 hover:border-[#594fb6]/40 transition-all flex flex-col"
              >
                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-bold text-gray-900 text-lg leading-snug">{quiz.title}</h3>
                  <span className="shrink-0 ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#594fb6]/10 text-[#594fb6] text-[11px] font-bold">
                    <Gamepad2 className="w-3 h-3" /> Gaming
                  </span>
                </div>
                {quiz.description && (
                  <p className="text-sm text-gray-500 mb-4 line-clamp-2">{quiz.description}</p>
                )}

                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="bg-gray-50 rounded-xl px-3 py-2.5">
                    <div className="text-xs text-gray-500 font-semibold">Questions</div>
                    <div className="font-bold text-gray-900">{quiz.total_questions}</div>
                  </div>
                  <div className="bg-gray-50 rounded-xl px-3 py-2.5">
                    <div className="text-xs text-gray-500 font-semibold">Duration</div>
                    <div className="font-bold text-gray-900">
                      {quiz.duration_minutes} {quiz.duration_minutes === 1 ? "Minute" : "Minutes"}
                    </div>
                  </div>
                </div>

                <div
                  className={`mb-5 px-3 py-2.5 rounded-xl border text-sm font-semibold flex items-center gap-2 ${
                    closed
                      ? "bg-red-50 border-red-200 text-red-600"
                      : upcoming
                        ? "bg-amber-50 border-amber-200 text-amber-600"
                        : "bg-[#594fb6]/5 border-[#594fb6]/20 text-[#594fb6]"
                  }`}
                >
                  <Clock className="w-4 h-4 flex-shrink-0" />
                  <span>{closed ? "Quiz ended" : upcoming ? "Coming soon" : "Open now"}</span>
                </div>

                <div className="mt-auto space-y-2">
                  {!authLoading && !isLoggedIn && (
                    <Link
                      href={`/login?redirect=${encodeURIComponent("/quizzes")}`}
                      className="w-full py-3 rounded-xl bg-[#594fb6] text-white text-sm font-bold hover:bg-[#4a41a0] transition flex items-center justify-center gap-2"
                    >
                      <LogIn className="w-4 h-4" /> Log in to play
                    </Link>
                  )}
                  {isLoggedIn && completed && attempt && (
                    <Link
                      href={quizResultHref(attempt.id)}
                      className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" /> View Result
                    </Link>
                  )}
                  {isLoggedIn && !completed && inProgress && (
                    <Link
                      href={`/student/exam/${examId}/gaming`}
                      className="w-full py-3 rounded-xl bg-amber-500 text-white text-sm font-bold hover:bg-amber-600 transition flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" /> Resume in Gaming Mode
                    </Link>
                  )}
                  {isLoggedIn && !completed && !inProgress && (
                    <button
                      onClick={() => void start(quiz)}
                      disabled={closed || upcoming || starting}
                      className={`w-full py-3 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 ${
                        closed || upcoming
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : "bg-[#594fb6] text-white hover:bg-[#4a41a0] disabled:opacity-60"
                      }`}
                    >
                      {starting ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Starting...</>
                      ) : closed ? (
                        <><Lock className="w-4 h-4" /> Quiz ended</>
                      ) : upcoming ? (
                        <><Lock className="w-4 h-4" /> Coming soon</>
                      ) : (
                        <><Play className="w-4 h-4" /> Start in Gaming Mode</>
                      )}
                    </button>
                  )}
                  <Link
                    href={`/quizzes/${quiz.id}`}
                    className="w-full py-2.5 rounded-xl border border-gray-200 text-gray-500 text-sm font-semibold hover:border-[#594fb6]/40 hover:text-[#594fb6] transition flex items-center justify-center gap-1"
                  >
                    View details <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
