"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Trophy, Clock, Play, LogIn, ChevronRight, Zap, Flame, ListChecks } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import { fetchAPI } from "@shared/lib/apiClient";
import { publicQuizCards, quizTimeLabel, type HubQuizCard } from "@shared/lib/quizHub";

const HUB_PATH = "/quiz-hub";
const LOGIN_TO_HUB = `/login?redirect=${encodeURIComponent(HUB_PATH)}`;

type StreakInfo = { daily_participation_current?: number; daily_participation_best?: number; played_today?: boolean };

/**
 * Home page "Quiz" tab: the quizzes open right now on the Quiz Hub.
 *
 * The list comes from the public endpoint, so guests see it too; every card
 * leads to the Quiz Hub, where quizzes are played and earn XP, streak days
 * and league points. Signed-in students also see their daily quiz streak.
 */
export default function HomeQuizSection() {
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<HubQuizCard[]>([]);
  const [streak, setStreak] = useState<StreakInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchAPI<unknown>("/standalone-quizzes/public?per_page=6");
      setQuizzes(publicQuizCards(response));
    } catch (e) {
      setQuizzes([]);
      setError(e instanceof Error ? e.message : "Quizzes could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Optional streak strip; never blocks the section when it fails.
  const loadStreak = useCallback(async () => {
    if (!isLoggedIn) {
      setStreak(null);
      return;
    }
    try {
      const response = await fetchAPI<{ data?: StreakInfo }>("/standalone-quizzes/my/streak");
      setStreak(response?.data ?? null);
    } catch {
      setStreak(null);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!authLoading) void loadStreak();
  }, [authLoading, loadStreak]);

  // Guests go through sign-in; the hub itself also sends guests there.
  const playHref = !authLoading && !isLoggedIn ? LOGIN_TO_HUB : HUB_PATH;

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
            {loading
              ? "Loading quizzes…"
              : `${quizzes.length} quiz${quizzes.length !== 1 ? "zes" : ""} open now · earn XP, keep your streak and climb your league`}
          </p>
        </div>
        <Link
          href={HUB_PATH}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-sm font-semibold text-[#594fb6] hover:border-[#594fb6] transition shrink-0"
        >
          <ListChecks className="w-4 h-4" /> Open Quiz Hub <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {isLoggedIn && streak && (
        <div className="mb-6 inline-flex items-center gap-3 bg-white rounded-2xl px-4 py-3 border border-gray-100">
          <Flame className="w-5 h-5 text-orange-500" />
          <div>
            <div className="font-black text-gray-900 leading-tight">
              {streak.daily_participation_current ?? 0} day{(streak.daily_participation_current ?? 0) === 1 ? "" : "s"} streak
            </div>
            <div className="text-[11px] text-gray-500">
              {streak.played_today ? "You played today" : "Play a quiz today to keep it going"} · best {streak.daily_participation_best ?? 0}
            </div>
          </div>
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
      ) : quizzes.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-200">
          <Trophy className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">{error ?? "No quizzes are open right now. Check back soon!"}</p>
          {error ? (
            <button
              type="button"
              onClick={() => void load()}
              className="mt-3 px-4 py-2 bg-[#594fb6]/10 text-[#594fb6] text-sm font-semibold rounded-xl hover:bg-[#594fb6]/20 transition"
            >
              Retry
            </button>
          ) : (
            <Link href={HUB_PATH} className="mt-3 inline-block text-sm font-semibold text-[#594fb6] hover:underline">
              See your Quiz Hub
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {quizzes.map((quiz) => {
            const time = quizTimeLabel(quiz.durationSeconds);
            return (
              <div
                key={quiz.id}
                data-testid="home-quiz-card"
                className="bg-white rounded-2xl p-6 border border-gray-100 hover:border-[#594fb6]/40 transition-all flex flex-col"
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-bold text-gray-900 text-lg leading-snug">{quiz.title}</h3>
                  {quiz.league && (
                    <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#594fb6]/10 text-[#594fb6] text-[11px] font-bold">
                      <Trophy className="w-3 h-3" /> {quiz.league.name}
                    </span>
                  )}
                </div>
                {quiz.description && <p className="text-sm text-gray-500 mb-4 line-clamp-2">{quiz.description}</p>}

                <div className="grid grid-cols-3 gap-2 mb-5 mt-auto">
                  <div className="bg-gray-50 rounded-xl px-3 py-2.5">
                    <div className="text-xs text-gray-500 font-semibold">Questions</div>
                    <div className="font-bold text-gray-900">{quiz.questions}</div>
                  </div>
                  <div className="bg-gray-50 rounded-xl px-3 py-2.5">
                    <div className="text-xs text-gray-500 font-semibold flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Time
                    </div>
                    <div className="font-bold text-gray-900">{time ?? "No limit"}</div>
                  </div>
                  <div className="bg-gray-50 rounded-xl px-3 py-2.5">
                    <div className="text-xs text-gray-500 font-semibold flex items-center gap-1">
                      <Zap className="w-3 h-3" /> XP
                    </div>
                    <div className="font-bold text-gray-900">{quiz.xpReward > 0 ? `+${quiz.xpReward}` : "Earn"}</div>
                  </div>
                </div>

                <Link
                  href={playHref}
                  className="w-full py-3 rounded-xl bg-[#594fb6] text-white text-sm font-bold hover:bg-[#4a41a0] transition flex items-center justify-center gap-2"
                >
                  {isLoggedIn || authLoading ? (
                    <><Play className="w-4 h-4" /> Play in Quiz Hub</>
                  ) : (
                    <><LogIn className="w-4 h-4" /> Log in to play</>
                  )}
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
