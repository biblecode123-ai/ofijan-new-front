"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Loader2, AlertTriangle, CheckCircle2, XCircle, MinusCircle, Trophy, Clock, RotateCcw, ListChecks, History as HistoryIcon } from "lucide-react";
import { quizEngineApi, apiClient } from "@shared/lib/apiClient";
import type { QuizEngineMeProfile, QuizEngineResult } from "@shared/lib/apiTypes";
import { passMarkLabel, resolvePassMark, resolvePassed } from "@shared/lib/passMark";

/** Pass-mark fields the backend may send for an attempt (ExamAttemptResource). */
type AttemptPassInfo = {
  pass_mark?: unknown;
  passing_percentage?: unknown;
  passed?: unknown;
  exam?: { pass_mark?: unknown; passing_percentage?: unknown } | null;
};

/** Final result page for a submitted/expired attempt. */
export default function AttemptResultPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = params?.attemptId ?? null;
  const [result, setResult] = useState<QuizEngineResult | null>(null);
  const [profile, setProfile] = useState<QuizEngineMeProfile | null>(null);
  const [recommendedNotes, setRecommendedNotes] = useState<any[]>([]);
  /** GET /exam-attempts/{id} `data` — carries the exam's pass mark and `passed`. */
  const [attemptInfo, setAttemptInfo] = useState<AttemptPassInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) return;
    let cancelled = false;
    (async () => {
      try {
        const [res, meRes] = await Promise.all([
          quizEngineApi.getResult(attemptId),
          quizEngineApi.me().catch(() => null) // don't fail result page if gamification fails
        ]);
        const data = (res as { data?: QuizEngineResult })?.data ?? (res as unknown as QuizEngineResult);
        
        // Fetch recommendations from exam-based attempt API
        const attemptRes = await apiClient.attempt.getAttempt(attemptId).catch(() => ({}));
        
        if (!cancelled) {
          setResult(data);
          setRecommendedNotes((attemptRes as any).recommended_short_notes || []);
          setAttemptInfo((attemptRes as { data?: AttemptPassInfo })?.data ?? null);
          if (meRes) {
            const meData = (meRes as { data?: QuizEngineMeProfile })?.data ?? (meRes as unknown as QuizEngineMeProfile);
            setProfile(meData);
          }
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load result");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [attemptId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center max-w-md">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-bold text-gray-900 text-lg mb-2">Couldn&apos;t load your result</h1>
          <p className="text-sm text-gray-500 mb-5">{error}</p>
          <button
            onClick={() => attemptId && window.location.reload()}
            className="px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const pct = Math.round((result.percentage ?? 0) * 100) / 100;
  // The exam's own pass mark from the backend; 50% (the national exit exam
  // pass mark) only when none was sent — and labelled as such.
  const resultPass = result as QuizEngineResult & AttemptPassInfo;
  const passMark = resolvePassMark(
    resultPass.pass_mark,
    resultPass.passing_percentage,
    attemptInfo?.pass_mark,
    attemptInfo?.exam?.pass_mark,
    attemptInfo?.exam?.passing_percentage,
  );
  const passed = resolvePassed(resultPass.passed ?? attemptInfo?.passed, result.percentage, passMark);
  const minutes = Math.floor((result.time_used_seconds ?? 0) / 60);
  const seconds = (result.time_used_seconds ?? 0) % 60;

  /** Human mode label for the badge — never renders an empty fragment. */
  const modeLabel = (() => {
    const raw = String((result as any).mode ?? "").trim();
    if (!raw || raw === "Not Specified") return "Quiz";
    return raw.charAt(0).toUpperCase() + raw.slice(1).replace(/[-_]/g, " ");
  })();
  const avgTime = Number((result as any).average_time_per_question ?? 0);

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center ${passed ? "bg-emerald-50 border border-emerald-200" : "bg-red-50 border border-red-200"}`}>
            {passed ? <Trophy className="w-8 h-8 text-emerald-500" /> : <Clock className="w-8 h-8 text-red-400" />}
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-2">
            {passed ? "Quiz Completed!" : "Quiz Finished"}
          </h1>
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wide">
              {modeLabel} mode
            </span>
            {["expired", "time_expired", "auto_submitted"].includes(String(result.status)) && (
              <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold uppercase tracking-wide">
                Auto-submitted
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500">
            {["expired", "time_expired", "auto_submitted"].includes(String(result.status)) ? "Submitted automatically when time ran out." : "Your attempt was submitted successfully."}
          </p>
          <p className="text-sm text-gray-600 mt-1">
            Pass mark: <span className="font-semibold">{passMarkLabel(passMark)}</span>
            {" · "}
            <span className={`font-semibold ${passed ? "text-emerald-700" : "text-red-700"}`}>
              {passed ? "Passed" : "Below the pass mark"}
            </span>
          </p>
        </div>

        {/* Score ring */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm mb-6">
          <div className="flex items-center justify-center gap-6">
            <div className="relative w-32 h-32">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#e5e7eb" strokeWidth="10" />
                <circle
                  cx="60" cy="60" r="52" fill="none"
                  stroke={passed ? "#10b981" : "#ef4444"}
                  strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={`${(Math.min(100, pct) / 100) * 326.7} 326.7`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-black text-gray-900 tabular-nums">{pct}%</span>
                <span className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">Score</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="font-semibold">{result.correct_answers}</span> correct
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <XCircle className="w-4 h-4 text-red-400" />
                <span className="font-semibold">{result.wrong_answers}</span> wrong
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MinusCircle className="w-4 h-4 text-gray-400" />
                <span className="font-semibold">{result.unanswered_questions}</span> unanswered
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-1">Answered</div>
            <div className="font-bold text-gray-900 tabular-nums">{result.answered_questions} / {result.total_questions}</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-1">Time Used</div>
            <div className="font-bold text-gray-900 tabular-nums">{minutes}m {String(seconds).padStart(2, "0")}s</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-1">Avg Time / Question</div>
            <div className="font-bold text-gray-900 tabular-nums">
              {avgTime > 0 ? `${avgTime % 1 === 0 ? avgTime : avgTime.toFixed(1)}s` : "—"}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-1">Points</div>
            <div className="font-bold text-gray-900 tabular-nums">{result.score}</div>
          </div>
        </div>

        {/* Recommended Short Notes */}
        {recommendedNotes.length > 0 && (
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm mb-8">
            <h3 className="font-bold text-gray-900 text-lg mb-4 flex items-center gap-2">
              📚 Recommended Short Notes
            </h3>
            <p className="text-sm text-gray-600 mb-4">Review these notes based on the questions you missed.</p>
            <div className="space-y-3">
              {recommendedNotes.map((note) => (
                <div key={note.id} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-gray-900">{note.title}</div>
                    <div className="text-xs text-gray-500">
                      {[note.topic?.name, note.chapter?.name, note.course?.name].filter(Boolean).join(" • ")}
                      {" • "}{note.related_incorrect_question_count} missed questions
                    </div>
                  </div>
                  <Link
                    href={`/short-notes/${note.id}`}
                    className="px-4 py-2 bg-white border border-gray-200 text-primary text-sm font-bold rounded-lg hover:border-primary/40 transition-all"
                  >
                    Read
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {profile && (
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm mb-8">
            <h3 className="font-bold text-gray-900 text-lg mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-primary" /> 
              Gamification Profile
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-primary/5 rounded-2xl p-4 border border-primary/10 flex flex-col justify-center">
                <div className="text-xs uppercase tracking-wide text-primary font-bold mb-1">XP Earned Today</div>
                <div className="text-2xl font-black text-primary tabular-nums">+{profile.xp_earned_today} XP</div>
                <div className="text-sm text-gray-500 mt-1">Total Lifetime XP: <span className="font-bold text-gray-700">{profile.lifetime_xp}</span></div>
              </div>
              
              <div className="space-y-3">
                <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wide text-gray-500 font-bold mb-1">League</div>
                    <div className="font-bold text-gray-900">{profile.my_league?.name || "Unranked"}</div>
                  </div>
                  {profile.my_league?.icon && (
                    <div className="text-2xl">{profile.my_league.icon}</div>
                  )}
                </div>
                
                <div className="bg-orange-50 rounded-2xl p-4 border border-orange-100 flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wide text-orange-600 font-bold mb-1">Current Streak</div>
                    <div className="font-bold text-orange-700">{profile.streak?.current_streak || 0} Days</div>
                  </div>
                  <div className="text-2xl">🔥</div>
                </div>
              </div>
            </div>
            
            <div className="mt-4 flex justify-end">
              <Link
                href="/leagues"
                className="text-sm font-bold text-primary hover:text-primary-dark transition-all flex items-center gap-1"
              >
                View Leaderboard →
              </Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            href={`/attempts/${result.attempt_id}/review`}
            className="py-3.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-2xl hover:shadow-lg hover:shadow-primary/25 transition-all flex items-center justify-center gap-2"
          >
            <ListChecks className="w-4 h-4" /> Review Answers
          </Link>
          <Link
            href="/quizzes/history"
            className="py-3.5 bg-white border border-gray-200 text-gray-700 text-sm font-bold rounded-2xl hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-2"
          >
            <HistoryIcon className="w-4 h-4" /> Quiz History
          </Link>
          <Link
            href="/quizzes"
            className="py-3.5 bg-white border border-gray-200 text-gray-700 text-sm font-bold rounded-2xl hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Browse quizzes
          </Link>
        </div>
      </div>
    </main>
  );
}
