"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Trophy, Flame, Play, ChevronRight, Zap } from "lucide-react";
import { quizEngineApi } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import { formatCountdown } from "@shared/hooks/useQuizEngine";
import type { QuizEngineQuiz, QuizEngineMeProfile } from "@shared/lib/apiTypes";

/**
 * Student-dashboard quiz card — a compact entry point into the competitive
 * Quiz Engine. Shows Today's Quiz (from the public list) plus quick XP/streak
 * stats (from /quiz-engine/me). Fully failure-tolerant: on any API error it
 * falls back to a plain "Browse Quizzes" link so the dashboard never breaks.
 */
export default function QuizDashboardCard() {
  const { isLoggedIn } = useAuth();
  const [quiz, setQuiz] = useState<QuizEngineQuiz | null>(null);
  const [profile, setProfile] = useState<QuizEngineMeProfile | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = (await quizEngineApi.list()) as { data?: unknown };
        const data = Array.isArray(res?.data) ? res.data : [];
        if (!cancelled && data.length > 0) setQuiz(data[0] as QuizEngineQuiz);
      } catch {
        /* tolerate — card falls back to browse link */
      }
    })();
    if (isLoggedIn) {
      (async () => {
        try {
          const res = (await quizEngineApi.me()) as { data?: QuizEngineMeProfile };
          if (!cancelled) setProfile(res?.data ?? (res as unknown as QuizEngineMeProfile));
        } catch {
          /* tolerate */
        }
      })();
    }
    return () => { cancelled = true; };
  }, [isLoggedIn]);

  const availability = quiz?.remaining_availability ?? null;
  const isExamTable = quiz?.is_exam_table === true;
  const expired = !isExamTable && (availability === null || availability <= 0 || quiz?.expires_at === null);

  return (
    <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-6">
      <div className="bg-gradient-to-r from-primary/95 to-primary-dark/95 rounded-3xl p-5 md:p-6 text-white shadow-lg shadow-primary/20 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className="w-12 h-12 flex-shrink-0 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
            <Trophy className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-widest text-white/60 font-bold mb-0.5">Competitive Quizzes</div>
            <p className="font-bold truncate">
              {quiz ? quiz.title : "Daily challenges, XP and leagues"}
            </p>
            {quiz && (
              <p className="text-xs text-white/70 mt-0.5 flex items-center gap-2">
                <span>{quiz.total_questions} questions · {quiz.duration_minutes} min</span>
                {!expired && availability !== null && (
                  <span className="inline-flex items-center gap-1 bg-white/15 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                    <Clock className="w-3 h-3" /> {formatCountdown(availability)}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {isLoggedIn && profile && (
          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 bg-white/15 rounded-xl px-3 py-2">
              <Zap className="w-3.5 h-3.5" /> +{profile.xp_earned_today} XP today
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white/15 rounded-xl px-3 py-2">
              <Flame className="w-3.5 h-3.5" /> {profile.streak?.current_streak ?? 0} day streak
            </span>
          </div>
        )}

        <Link
          href={quiz ? `/quizzes/${quiz.id}` : "/quizzes"}
          className="inline-flex items-center justify-center gap-2 flex-shrink-0 px-5 py-3 bg-white text-primary text-sm font-bold rounded-2xl hover:shadow-lg hover:scale-[1.02] transition-all"
        >
          <Play className="w-4 h-4" /> {quiz ? "Start Quiz" : "Browse Quizzes"}
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
