"use client";

import { Trophy, Medal, Award, TrendingUp, TrendingDown, Crown, Flame, Zap, Timer, Loader2, AlertTriangle, RefreshCw } from "lucide-react";
import { useState, useEffect, useCallback, type ReactNode } from "react";
import { quizEngineApi, leaderboardAPI } from "../lib/apiClient";
import type {
  QuizEngineLeaderboardPeriod,
  QuizEngineLeaderboardResponse,
  QuizEngineLeaguesResponse,
  QuizEngineMeProfile,
  QuizEngineSpeedResponse,
} from "../lib/apiTypes";

interface LeaderboardPageProps {
  useStudentLayout?: boolean;
}

/** Compact human formatting for response times (seconds). */
function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

/** Shared top-3 podium — used by both the XP and speed boards. */
function Podium<T extends { rank: number; user_id: number; name: string | null }>({
  rows,
  formatValue,
  suffix,
}: {
  rows: T[];
  formatValue: (row: T) => string;
  suffix: string;
}) {
  const first = rows[0];
  const second = rows[1];
  const third = rows[2];

  return (
    <div className="grid grid-cols-3 gap-4 mb-8 max-w-3xl mx-auto">
      {rows.length >= 3 ? (
        <>
          {/* 2nd place */}
          <div className="pt-8">
            <div className="bg-white border-2 border-gray-200 rounded-xl p-6 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Medal className="w-8 h-8 text-gray-400" />
              </div>
              <div className="text-3xl mb-2">🥈</div>
              <h3 className="font-bold text-black mb-1 truncate">{second?.name?.split(" ")[0] ?? "—"}</h3>
              <p className="text-2xl font-bold text-gray-600 mb-1 tabular-nums">{second ? formatValue(second) : "—"}</p>
              <p className="text-xs text-gray-500">{suffix}</p>
            </div>
          </div>
          {/* 1st place */}
          <div className="col-start-2">
            <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 border-4 border-yellow-500 rounded-xl p-6 text-center">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-3">
                <Trophy className="w-10 h-10 text-yellow-600" />
              </div>
              <div className="text-4xl mb-2">👑</div>
              <h3 className="font-bold text-white mb-1 truncate">{first?.name?.split(" ")[0] ?? "—"}</h3>
              <p className="text-3xl font-bold text-white mb-1 tabular-nums">{first ? formatValue(first) : "—"}</p>
              <p className="text-xs text-white/90">{suffix}</p>
            </div>
          </div>
          {/* 3rd place */}
          <div className="pt-12">
            <div className="bg-white border-2 border-orange-300 rounded-xl p-6 text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Award className="w-8 h-8 text-orange-400" />
              </div>
              <div className="text-3xl mb-2">🥉</div>
              <h3 className="font-bold text-black mb-1 truncate">{third?.name?.split(" ")[0] ?? "—"}</h3>
              <p className="text-2xl font-bold text-orange-600 mb-1 tabular-nums">{third ? formatValue(third) : "—"}</p>
              <p className="text-xs text-gray-500">{suffix}</p>
            </div>
          </div>
        </>
      ) : (
        rows.map((row, i) => (
          <div key={row.user_id} className={`${i === 0 ? "col-start-2" : ""}`}>
            <div className="bg-white border-2 border-amber-300 rounded-xl p-6 text-center">
              <div className="text-4xl mb-2">{i === 0 ? "👑" : "🏅"}</div>
              <h3 className="font-bold text-black mb-1 truncate">{row.name ?? "—"}</h3>
              <p className="text-2xl font-bold text-amber-600 tabular-nums">{formatValue(row)}</p>
              <p className="text-xs text-gray-500">{suffix}</p>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

/** Empty-board state shared by both views. */
function EmptyBoard({ icon, title, hint }: { icon: ReactNode; title: string; hint: string }) {
  return (
    <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
      {icon}
      <p className="text-gray-600 font-medium">{title}</p>
      <p className="text-sm text-gray-400 mt-1">{hint}</p>
    </div>
  );
}

export default function LeaderboardPage({ useStudentLayout = false }: LeaderboardPageProps) {
  const [leaguesData, setLeaguesData] = useState<QuizEngineLeaguesResponse | null>(null);
  const [profile, setProfile] = useState<QuizEngineMeProfile | null>(null);
  const [board, setBoard] = useState<QuizEngineLeaderboardResponse | null>(null);
  const [speedBoard, setSpeedBoard] = useState<QuizEngineSpeedResponse | null>(null);
  const [leagueId, setLeagueId] = useState<number | null>(null);
  const [period, setPeriod] = useState<QuizEngineLeaderboardPeriod>("all_time");
  const [view, setView] = useState<"xp" | "speed">("xp");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const periods: { key: QuizEngineLeaderboardPeriod; label: string }[] = [
    { key: "daily", label: "Daily" },
    { key: "weekly", label: "Weekly" },
    { key: "monthly", label: "Monthly" },
    { key: "all_time", label: "All Time" },
  ];

  const loadLeagues = useCallback(async () => {
    try {
      const res = (await quizEngineApi.leagues()) as { data?: QuizEngineLeaguesResponse };
      const data = res?.data ?? (res as unknown as QuizEngineLeaguesResponse);
      setLeaguesData(data);
      if (data?.my_league?.id && leagueId === null) {
        setLeagueId(data.my_league.id);
      } else if (data?.leagues?.length && leagueId === null) {
        setLeagueId(data.leagues[0].id);
      }
    } catch {
      // Leagues are optional
    }
  }, [leagueId]);

  const loadProfile = useCallback(async () => {
    try {
      const res = (await quizEngineApi.me()) as { data?: QuizEngineMeProfile };
      setProfile(res?.data ?? (res as unknown as QuizEngineMeProfile));
    } catch {
      // Profile is optional
    }
  }, []);

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (view === "speed") {
        if (!leagueId) {
          setLoading(false);
          return;
        }
        const params = { league_id: leagueId, period, per_page: 50 };
        const res = (await quizEngineApi.speedLeaderboard(params)) as { data?: QuizEngineSpeedResponse };
        setSpeedBoard(res?.data ?? (res as unknown as QuizEngineSpeedResponse));
      } else {
        // Try QuizEngine API first if leagueId is available
        if (leagueId) {
          try {
            const params = { league_id: leagueId, period, per_page: 50 };
            const res = (await quizEngineApi.leaderboard(params)) as { data?: QuizEngineLeaderboardResponse };
            const data = res?.data ?? (res as unknown as QuizEngineLeaderboardResponse);
            if (data?.leaderboard?.data?.length) {
              setBoard(data);
              return;
            }
          } catch {
            // Fall through to core leaderboard API
          }
        }

        // Fallback to core leaderboard API (/api/leaderboard/...)
        try {
          let fetchFallback: Promise<any>;
          if (period === 'daily') fetchFallback = leaderboardAPI.getDaily();
          else if (period === 'weekly') fetchFallback = leaderboardAPI.getWeekly();
          else if (period === 'monthly') fetchFallback = leaderboardAPI.getMonthly();
          else fetchFallback = leaderboardAPI.getAllTime();

          const fbRes = (await fetchFallback) as any;
          const envelope = fbRes && typeof fbRes === 'object' ? fbRes : {};
          const payload =
            envelope?.data && typeof envelope.data === 'object' && envelope.data !== null
              ? envelope.data
              : envelope;

          // Leaderboard entries may be nested under .leaderboard / .entries / .data,
          // or be a bare array.
          const rawItems = payload?.leaderboard ?? payload?.entries ?? payload?.data ?? payload;
          const items = Array.isArray(rawItems) ? rawItems : [];

          // "Me" may live under the period key of the payload (or the envelope's
          // user_details / me) — accept several shapes so the highlight degrades gracefully.
          const perPeriod = payload?.user_details?.[period] ?? payload?.[period] ?? payload?.me ?? envelope?.me;
          const meRank = perPeriod?.position ?? perPeriod?.rank ?? null;
          const meXp = Number(
            perPeriod?.entry?.total_points ?? perPeriod?.total_xp ?? perPeriod?.total_points ?? perPeriod?.points ?? 0,
          );

          setBoard({
            league_id: Number(leagueId ?? 0),
            period,
            period_start: "",
            period_end: "",
            leaderboard: {
              data: items.map((item: any, idx: number) => ({
                rank: item.rank ?? idx + 1,
                user_id: item.user_id ?? item.id ?? idx,
                name: item.name ?? item.user_name ?? item.user?.name ?? "Student",
                league_id: Number(item.league_id ?? 0),
                total_xp: Number(item.total_points ?? item.total_xp ?? item.points ?? 0),
                quizzes_completed: Number(item.quizzes_attempted ?? item.quizzes_completed ?? 0),
                is_current_user: Boolean(item.is_current_user),
              })),
              current_page: 1,
              per_page: items.length || 50,
              total: items.length,
              total_pages: 1,
            },
            me: {
              user_id: Number(perPeriod?.user_id ?? perPeriod?.entry?.user_id ?? 0),
              rank: perPeriod && meRank != null ? meRank : null,
              total_xp: perPeriod && meRank != null ? meXp : 0,
              rank_delta: null,
              is_current_user: true,
            },
          });
        } catch (fbErr) {
          setError(fbErr instanceof Error ? fbErr.message : "Failed to load leaderboard");
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load leaderboard");
    } finally {
      setLoading(false);
    }
  }, [leagueId, period, view]);

  useEffect(() => {
    void loadLeagues();
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const rows = board?.leaderboard?.data ?? [];
  const me = board?.me;
  const speedRows = speedBoard?.leaderboard?.data ?? [];
  const speedMe = speedBoard?.me;
  const myLeague = leaguesData?.my_league;
  const streak = profile?.streak;
  const joinedIds = new Set(leaguesData?.my_memberships ?? []);

  const content = (
    <main className={useStudentLayout ? "py-4" : "flex-1 py-8 min-h-screen bg-gray-50"}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full mb-4">
            <Trophy className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-black mb-2">Leaderboard</h1>
          <p className="text-gray-600">
            {view === "speed"
              ? "Speed is measured per correct answer — only answers that are right count. Be fast, be right."
              : "Earn XP from competitive quizzes and climb your league"}
          </p>
        </div>

        {/* Board type toggle */}
        <div className="flex gap-1.5 bg-white border border-gray-200 rounded-xl p-1 mb-6 max-w-lg mx-auto">
          <button
            onClick={() => setView("xp")}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${
              view === "xp" ? "bg-[#594fb6] text-white shadow-sm" : "text-gray-500 hover:text-[#594fb6]"
            }`}
          >
            <Trophy className="w-4 h-4" /> XP Leaderboard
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

        {/* Gamification profile strip (from /quiz-engine/me) */}
        {profile && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
            <div className="bg-gradient-to-br from-[#594fb6] to-[#4a409d] rounded-2xl p-5 text-white">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/70 font-semibold mb-1">
                <Zap className="w-4 h-4 text-yellow-300" /> Lifetime XP
              </div>
              <div className="text-3xl font-black tabular-nums">{profile.lifetime_xp.toLocaleString()}</div>
              <div className="text-xs text-white/60 mt-1">+{profile.xp_earned_today.toLocaleString()} today</div>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-400 font-semibold mb-1">
                <Crown className="w-4 h-4 text-amber-500" /> My League
              </div>
              <div className="text-2xl font-black text-black flex items-center gap-2">
                {myLeague?.icon ?? <Crown className="w-5 h-5 text-amber-500" />}
                {myLeague?.name ?? "Unranked"}
              </div>
              {profile.next_league && profile.xp_to_next_league !== null && (
                <div className="text-xs text-gray-500 mt-1">
                  {profile.xp_to_next_league.toLocaleString()} XP to {profile.next_league.name}
                </div>
              )}
            </div>
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-400 font-semibold mb-1">
                <Flame className="w-4 h-4 text-orange-500" /> Streak
              </div>
              <div className="text-2xl font-black text-black tabular-nums">
                {streak?.current_streak ?? 0} <span className="text-sm font-semibold text-gray-400">days</span>
              </div>
              {streak?.is_at_risk && (
                <div className="text-xs font-semibold text-orange-600 mt-1">🔥 Play today to keep your streak!</div>
              )}
              {streak?.next_milestone && (
                <div className="text-xs text-gray-500 mt-1">
                  Next milestone: day {streak.next_milestone.day} (+{streak.next_milestone.bonus_xp} XP)
                </div>
              )}
              {!streak?.is_at_risk && !streak?.next_milestone && (
                <div className="text-xs text-gray-500 mt-1">Longest: {streak?.longest_streak ?? 0} days</div>
              )}
            </div>
          </div>
        )}

        {/* League + period controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
          {leaguesData && leaguesData.leagues.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {leaguesData.leagues.map((league) => (
                <button
                  key={league.id}
                  onClick={() => setLeagueId(league.id)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5 ${
                    leagueId === league.id
                      ? "bg-[#594fb6] text-white shadow-sm"
                      : "bg-white border border-gray-200 text-gray-600 hover:border-[#594fb6]/40 hover:text-[#594fb6]"
                  }`}
                >
                  {league.icon && <span>{league.icon}</span>}
                  {league.name}
                  {joinedIds.has(league.id) && (
                    <span className="text-[10px] font-black bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full">✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-1.5 bg-white border border-gray-200 rounded-xl p-1 self-start md:self-auto">
            {periods.map((p) => (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  period === p.key ? "bg-[#594fb6] text-white" : "text-gray-500 hover:text-[#594fb6]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* My rank card */}
        {view === "speed"
          ? speedMe && speedMe.rank !== null && (
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-4 mb-6 flex items-center justify-between">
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
            )
          : me && me.rank !== null && (
              <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-2xl p-4 mb-6 flex items-center justify-between">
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

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 mb-4">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
          </div>
        ) : view === "speed" ? (
          speedRows.length === 0 ? (
            <EmptyBoard
              icon={<Timer className="w-10 h-10 text-gray-300 mx-auto mb-3" />}
              title="No speed scores yet for this period."
              hint="Answer fast — and correctly! — to appear here."
            />
          ) : (
            <>
              <Podium rows={speedRows} formatValue={(r) => formatSeconds(r.avg_response_seconds)} suffix="avg / correct" />

              {/* Full Speed Leaderboard */}
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-gray-200">
                  <h2 className="text-xl font-bold text-black">Fastest Correct Answers</h2>
                  <p className="text-sm text-gray-500 mt-1">Average seconds per correct answer — lower is faster.</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Rank</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Player</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Avg time</th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Best</th>
                        <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Correct</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {speedRows.map((row) => (
                        <tr
                          key={row.user_id}
                          className={`${row.is_current_user ? "bg-[#594fb6]/5 border-l-4 border-[#594fb6]" : "hover:bg-gray-50"} transition`}
                        >
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span className={`text-lg font-bold ${row.rank === 1 ? "text-yellow-600" : row.rank === 2 ? "text-gray-500" : row.rank === 3 ? "text-orange-600" : "text-gray-800"}`}>
                                #{row.rank}
                              </span>
                              {row.is_current_user && (
                                <span className="text-xs bg-[#594fb6] text-white px-2 py-1 rounded-full">You</span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                                <span className="text-lg font-semibold text-gray-600">{(row.name ?? "?").charAt(0)}</span>
                              </div>
                              <p className="font-semibold text-black">{row.name ?? "Student"}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Timer className="w-4 h-4 text-emerald-500" />
                              <span className="text-lg font-bold text-black tabular-nums">{formatSeconds(row.avg_response_seconds)}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-gray-500 tabular-nums">{formatSeconds(row.best_time_seconds)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-gray-500 tabular-nums">{row.correct_answers}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )
        ) : rows.length === 0 ? (
          <EmptyBoard
            icon={<RefreshCw className="w-10 h-10 text-gray-300 mx-auto mb-3" />}
            title="No scores yet for this period."
            hint="Complete a competitive quiz to appear here."
          />
        ) : (
          <>
            <Podium rows={rows} formatValue={(r) => r.total_xp.toLocaleString()} suffix="XP" />

            {/* Full Leaderboard */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-black">Top Players</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Rank</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Player</th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">XP</th>
                      <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Quizzes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {rows.map((row) => (
                      <tr
                        key={row.user_id}
                        className={`${row.is_current_user ? "bg-[#594fb6]/5 border-l-4 border-[#594fb6]" : "hover:bg-gray-50"} transition`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className={`text-lg font-bold ${row.rank === 1 ? "text-yellow-600" : row.rank === 2 ? "text-gray-500" : row.rank === 3 ? "text-orange-600" : "text-gray-800"}`}>
                              #{row.rank}
                            </span>
                            {row.is_current_user && (
                              <span className="text-xs bg-[#594fb6] text-white px-2 py-1 rounded-full">You</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                              <span className="text-lg font-semibold text-gray-600">{(row.name ?? "?").charAt(0)}</span>
                            </div>
                            <p className="font-semibold text-black">{row.name ?? "Student"}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Zap className="w-4 h-4 text-amber-500" />
                            <span className="text-lg font-bold text-black tabular-nums">{row.total_xp.toLocaleString()}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center text-gray-500 tabular-nums">{row.quizzes_completed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );

  if (useStudentLayout) {
    return content;
  }

  return <div className="min-h-screen flex flex-col bg-gray-50">{content}</div>;
}
