"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@shared/contexts/AuthContext";
import { quizEngineApi } from "@shared/lib/apiClient";
import { Loader2, Crown, Zap, Timer, Check, Plus, AlertTriangle, TrendingUp, TrendingDown } from "lucide-react";
import type { QuizEngineLeaderboardResponse, QuizEngineLeaguesResponse, QuizEngineSpeedResponse } from "@shared/lib/apiTypes";

/** Compact human formatting for response times (seconds). */
function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

/**
 * League detail + per-league leaderboard. Two server-authoritative views:
 *  - XP board    (GET /quiz-engine/leaderboard)       — per-league, per-period XP.
 *  - Speed board (GET /quiz-engine/leaderboard/speed) — "fastest correct answers":
 *    mean response time per CORRECT answer (lower = faster), computed server-side.
 * An empty board renders "No scores yet" instead of inventing rows.
 */
export default function LeagueDetailClient() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [league, setLeague] = useState<QuizEngineLeaguesResponse["leagues"][number] | null>(null);
  const [board, setBoard] = useState<QuizEngineLeaderboardResponse | null>(null);
  const [speedBoard, setSpeedBoard] = useState<QuizEngineSpeedResponse | null>(null);
  const [view, setView] = useState<"xp" | "speed">("xp");
  const [loading, setLoading] = useState(true);
  const [speedLoading, setSpeedLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speedError, setSpeedError] = useState<string | null>(null);
  const [memberships, setMemberships] = useState<number[]>([]);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Independent fetches: a leaderboard failure (e.g. LEAGUE_NOT_FOUND on
      // an empty board) must not blank the league header, and vice versa.
      const [leaguesRes, lbRes] = await Promise.allSettled([
        quizEngineApi.leagues(),
        quizEngineApi.leaderboard({ league_id: id, period: "all_time", per_page: 50 }),
      ]);
      if (cancelled) return;

      if (leaguesRes.status === "fulfilled") {
        const leagues = ((leaguesRes.value as { data?: unknown })?.data ?? leaguesRes.value) as QuizEngineLeaguesResponse;
        setLeague(leagues.leagues?.find((l) => String(l.id) === String(id)) ?? null);
        setMemberships(leagues.my_memberships ?? []);
      }
      if (lbRes.status === "fulfilled") {
        setBoard(((lbRes.value as { data?: unknown })?.data ?? lbRes.value) as QuizEngineLeaderboardResponse);
      } else {
        setError(lbRes.reason instanceof Error ? lbRes.reason.message : "Failed to load leaderboard");
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [id]);

  // Speed board loads on demand — only when the Fastest Correct view is active.
  useEffect(() => {
    if (view !== "speed") return;
    let cancelled = false;
    setSpeedLoading(true);
    setSpeedError(null);
    (async () => {
      try {
        const res = (await quizEngineApi.speedLeaderboard({ league_id: id, period: "all_time", per_page: 50 })) as { data?: unknown };
        if (!cancelled) setSpeedBoard((res?.data ?? res) as QuizEngineSpeedResponse);
      } catch (e) {
        if (!cancelled) setSpeedError(e instanceof Error ? e.message : "Failed to load speed leaderboard");
      } finally {
        if (!cancelled) setSpeedLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, view]);

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const rows = board?.leaderboard?.data ?? [];
  const me = board?.me;
  const speedRows = speedBoard?.leaderboard?.data ?? [];
  const speedMe = speedBoard?.me;
  const joined = memberships.includes(Number(id));

  const toggleMembership = async () => {
    // Joining needs an account: send guests to sign in (and back here).
    if (!isLoggedIn) {
      if (!authLoading) router.push(`/login?redirect=${encodeURIComponent(`/leagues/${id}`)}`);
      return;
    }
    setToggling(true);
    try {
      if (joined) {
        await quizEngineApi.leaveLeague(id);
      } else {
        await quizEngineApi.joinLeague(id);
      }
      const res = (await quizEngineApi.leagues()) as { data?: unknown };
      const parsed = (res?.data ?? res) as QuizEngineLeaguesResponse;
      setMemberships(parsed.my_memberships ?? []);
    } catch (e) {
      setToggleError(e instanceof Error ? e.message : "Failed to update competition");
    } finally {
      setToggling(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-2">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center text-3xl">
            {league?.icon ?? <Crown className="w-7 h-7 text-primary" />}
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">{league?.name ?? "League"}</h1>
            {league && <p className="text-sm text-gray-500">{league.min_xp.toLocaleString()} XP to enter · Tier {league.tier_order}</p>}
          </div>
          <button
            onClick={() => void toggleMembership()}
            disabled={toggling}
            className={`ml-auto px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 disabled:opacity-60 ${
              joined
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-gradient-to-r from-[#594fb6] to-[#4a409d] text-white hover:shadow-md hover:shadow-primary/25"
            }`}
          >
            {toggling ? <Loader2 className="w-4 h-4 animate-spin" /> : joined ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {joined ? "Competing" : "Join Competition"}
          </button>
        </div>

        {/* View toggle */}
        <div className="flex gap-1.5 bg-white border border-gray-200 rounded-xl p-1 mt-6 max-w-md">
          <button
            onClick={() => setView("xp")}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${
              view === "xp" ? "bg-[#594fb6] text-white shadow-sm" : "text-gray-500 hover:text-[#594fb6]"
            }`}
          >
            <Zap className="w-4 h-4" /> XP Leaderboard
          </button>
          <button
            onClick={() => setView("speed")}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${
              view === "speed" ? "bg-emerald-600 text-white shadow-sm" : "text-gray-500 hover:text-emerald-600"
            }`}
          >
            <Timer className="w-4 h-4" /> Fastest Correct
          </button>
        </div>

        {toggleError && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 my-6">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {toggleError}
          </div>
        )}

        {view === "speed" ? (
          speedError && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 my-6">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {speedError}
            </div>
          )
        ) : (
          error && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 my-6">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
          )
        )}

        {view === "speed" ? (
          speedLoading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : (
            <>
              {speedMe && speedMe.rank !== null && (
                <div className="mt-6 mb-6 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-emerald-500 text-white rounded-xl flex items-center justify-center font-black text-lg">
                      #{speedMe.rank}
                    </div>
                    <div>
                      <div className="font-bold text-black text-sm">Your Rank</div>
                      <div className="text-xs text-gray-500">
                        {formatSeconds(speedMe.avg_response_seconds ?? 0)} avg · {speedMe.correct_answers} correct answers
                      </div>
                    </div>
                  </div>
                  {speedMe.rank_delta !== null && speedMe.rank_delta !== 0 && (
                    <div className={`flex items-center gap-1 text-sm font-bold ${speedMe.rank_delta > 0 ? "text-emerald-600" : "text-red-500"}`}>
                      {speedMe.rank_delta > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      {Math.abs(speedMe.rank_delta)} {speedMe.rank_delta > 0 ? "up" : "down"}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <h2 className="text-xl font-bold mb-1">Fastest Correct Answers</h2>
                <p className="text-sm text-gray-500 mb-4">Average seconds per correct answer — lower is faster.</p>
                {speedRows.length === 0 ? (
                  <p className="text-center py-10 text-gray-500">No speed scores yet. Answer fast — and correctly! — to appear here.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-gray-400 text-sm">
                          <th className="pb-4">Rank</th>
                          <th className="pb-4">Name</th>
                          <th className="pb-4 text-right">Avg time</th>
                          <th className="pb-4 text-right">Best</th>
                          <th className="pb-4 text-center">Correct</th>
                        </tr>
                      </thead>
                      <tbody>
                        {speedRows.map((entry) => (
                          <tr
                            key={entry.user_id}
                            className={`border-t ${entry.is_current_user ? "bg-[#594fb6]/5" : "hover:bg-gray-50"} transition`}
                          >
                            <td className="py-4 font-bold">
                              <span className={`${entry.rank === 1 ? "text-yellow-600" : entry.rank === 2 ? "text-gray-500" : entry.rank === 3 ? "text-orange-600" : "text-gray-800"}`}>
                                #{entry.rank}
                              </span>
                              {entry.is_current_user && <span className="ml-2 text-xs bg-[#594fb6] text-white px-2 py-0.5 rounded-full">You</span>}
                            </td>
                            <td className="py-4 font-semibold text-gray-900">{entry.name ?? "Student"}</td>
                            <td className="py-4 text-right font-semibold flex items-center justify-end gap-1">
                              <Timer className="w-4 h-4 text-emerald-500" /> {formatSeconds(entry.avg_response_seconds)}
                            </td>
                            <td className="py-4 text-right text-gray-500 tabular-nums">{formatSeconds(entry.best_time_seconds)}</td>
                            <td className="py-4 text-center text-gray-500 tabular-nums">{entry.correct_answers}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )
        ) : (
          <>
            {me && me.rank !== null && (
              <div className="mt-6 mb-6 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-amber-400 text-white rounded-xl flex items-center justify-center font-black text-lg">
                    #{me.rank}
                  </div>
                  <div>
                    <div className="font-bold text-black text-sm">Your Rank</div>
                    <div className="text-xs text-gray-500">{me.total_xp.toLocaleString()} XP</div>
                  </div>
                </div>
                {me.rank_delta !== null && me.rank_delta !== 0 && (
                  <div className={`flex items-center gap-1 text-sm font-bold ${me.rank_delta > 0 ? "text-emerald-600" : "text-red-500"}`}>
                    {me.rank_delta > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    {Math.abs(me.rank_delta)} {me.rank_delta > 0 ? "up" : "down"}
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <h2 className="text-xl font-bold mb-4">Leaderboard</h2>
              {rows.length === 0 ? (
                <p className="text-center py-10 text-gray-500">No scores yet. Complete a quiz in this league to appear here.</p>
              ) : (
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-gray-400 text-sm">
                      <th className="pb-4">Rank</th>
                      <th className="pb-4">Name</th>
                      <th className="pb-4 text-right">XP</th>
                      <th className="pb-4 text-center">Quizzes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((entry) => (
                      <tr
                        key={entry.user_id}
                        className={`border-t ${entry.is_current_user ? "bg-[#594fb6]/5" : "hover:bg-gray-50"} transition`}
                      >
                        <td className="py-4 font-bold">
                          <span className={`${entry.rank === 1 ? "text-yellow-600" : entry.rank === 2 ? "text-gray-500" : entry.rank === 3 ? "text-orange-600" : "text-gray-800"}`}>
                            #{entry.rank}
                          </span>
                          {entry.is_current_user && <span className="ml-2 text-xs bg-[#594fb6] text-white px-2 py-0.5 rounded-full">You</span>}
                        </td>
                        <td className="py-4 font-semibold text-gray-900">{entry.name ?? "Student"}</td>
                        <td className="py-4 text-right font-semibold flex items-center justify-end gap-1">
                          <Zap className="w-4 h-4 text-amber-500" /> {entry.total_xp.toLocaleString()}
                        </td>
                        <td className="py-4 text-center text-gray-500 tabular-nums">{entry.quizzes_completed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
