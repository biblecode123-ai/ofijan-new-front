"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@shared/contexts/AuthContext";
import { fetchAPI, quizEngineApi } from "@shared/lib/apiClient";
import {
  Loader2, Crown, Zap, Check, Plus, AlertTriangle, ArrowUp, ArrowDown, Minus,
  Users, ListChecks, Radio, Clock, ChevronRight,
} from "lucide-react";
import type {
  QuizEngineLeaderboardPeriod,
  QuizEngineLeaderboardResponse,
  QuizEngineLeaderboardRow,
  QuizEngineLeaguesResponse,
  QuizEngineQuiz,
} from "@shared/lib/apiTypes";

const PERIODS: { id: QuizEngineLeaderboardPeriod; label: string }[] = [
  { id: "weekly", label: "This week" },
  { id: "daily", label: "Today" },
  { id: "monthly", label: "This month" },
  { id: "all_time", label: "All time" },
];

/** Up/down arrow for a rank change; "new" when the student just joined the board. */
export function Movement({ value }: { value: number | null | undefined }) {
  if (value == null) {
    return <span className="text-[10px] font-bold uppercase text-sky-600 bg-sky-50 px-1.5 py-0.5 rounded">new</span>;
  }
  if (value === 0) return <Minus className="w-3.5 h-3.5 text-gray-300" aria-label="No change" />;
  const up = value > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-bold ${up ? "text-emerald-600" : "text-red-500"}`}>
      {up ? <ArrowUp className="w-3.5 h-3.5" /> : <ArrowDown className="w-3.5 h-3.5" />}
      {Math.abs(value)}
    </span>
  );
}

const MEDAL = ["bg-yellow-400 text-yellow-950", "bg-gray-300 text-gray-800", "bg-orange-400 text-orange-950"];

function Podium({ rows }: { rows: QuizEngineLeaderboardRow[] }) {
  // 2nd, 1st, 3rd — the classic podium order.
  const order = [rows[1], rows[0], rows[2]].filter(Boolean) as QuizEngineLeaderboardRow[];
  const height = (rank: number) => (rank === 1 ? "h-28" : rank === 2 ? "h-20" : "h-14");
  return (
    <div className="flex items-end justify-center gap-3 pt-4 pb-2">
      {order.map((row) => (
        <div key={row.user_id} className="flex flex-col items-center w-28">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg mb-1 ${MEDAL[row.rank - 1] ?? "bg-gray-100"}`}>
            {(row.name ?? "S").charAt(0).toUpperCase()}
          </div>
          <div className="text-sm font-bold text-gray-900 text-center truncate w-full">{row.name ?? "Student"}</div>
          <div className="text-xs text-gray-500 tabular-nums mb-1">{row.total_xp.toLocaleString()} XP</div>
          <div className={`w-full ${height(row.rank)} rounded-t-xl bg-gradient-to-b from-[#594fb6] to-[#4a409d] flex items-start justify-center pt-2 text-white font-black text-xl`}>
            {row.rank}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * One league: its own XP board for a period (with rank movement), the
 * student's standing, the quizzes that count for it, and a link to the live
 * view used on stream. Every number comes from the server; an empty board
 * says so instead of showing made-up rows.
 */
/** A standalone (quick) quiz linked to this league, from /standalone-quizzes/public. */
type QuickQuiz = { id: number; title: string; questions_count?: number; xp_reward?: number };

export default function LeagueDetailClient() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [league, setLeague] = useState<QuizEngineLeaguesResponse["leagues"][number] | null>(null);
  const [memberships, setMemberships] = useState<number[]>([]);
  const [period, setPeriod] = useState<QuizEngineLeaderboardPeriod>("weekly");
  const [board, setBoard] = useState<QuizEngineLeaderboardResponse | null>(null);
  const [quizzes, setQuizzes] = useState<QuizEngineQuiz[]>([]);
  const [quickQuizzes, setQuickQuizzes] = useState<QuickQuiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [boardLoading, setBoardLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const loadLeagues = useCallback(async () => {
    const res = (await quizEngineApi.leagues()) as { data?: unknown };
    const parsed = (res?.data ?? res) as QuizEngineLeaguesResponse;
    setLeague(parsed.leagues?.find((l) => String(l.id) === String(id)) ?? null);
    setMemberships(parsed.my_memberships ?? []);
  }, [id]);

  // League header + its quizzes, once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [, quizRes, quickRes] = await Promise.allSettled([
        loadLeagues(),
        quizEngineApi.list({ league_id: id, per_page: 6 }),
        fetchAPI<{ data?: { data?: QuickQuiz[] } }>(`/standalone-quizzes/public?league_id=${encodeURIComponent(String(id))}&per_page=6`),
      ]);
      if (cancelled) return;
      if (quizRes.status === "fulfilled") setQuizzes(quizRes.value.data ?? []);
      if (quickRes.status === "fulfilled") {
        const rows = quickRes.value?.data?.data;
        setQuickQuizzes(Array.isArray(rows) ? rows : []);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [id, loadLeagues]);

  // The board for the chosen period.
  useEffect(() => {
    let cancelled = false;
    setBoardLoading(true);
    setError(null);
    (async () => {
      try {
        const res = (await quizEngineApi.leaderboard({ league_id: id, period, per_page: 50 })) as { data?: unknown };
        if (!cancelled) setBoard((res?.data ?? res) as QuizEngineLeaderboardResponse);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load leaderboard");
      } finally {
        if (!cancelled) setBoardLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, period]);

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const rows = board?.leaderboard?.data ?? [];
  const me = board?.me as (QuizEngineLeaderboardResponse["me"] & { movement?: number | null; quizzes_completed?: number }) | null | undefined;
  const joined = memberships.includes(Number(id));
  const meInTable = rows.some((r) => r.is_current_user);

  const toggleMembership = async () => {
    if (!isLoggedIn) {
      if (!authLoading) router.push(`/login?redirect=${encodeURIComponent(`/leagues/${id}`)}`);
      return;
    }
    setToggling(true);
    setToggleError(null);
    try {
      if (joined) await quizEngineApi.leaveLeague(id);
      else await quizEngineApi.joinLeague(id);
      await loadLeagues();
    } catch (e) {
      setToggleError(e instanceof Error ? e.message : "Failed to update competition");
    } finally {
      setToggling(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center gap-4 mb-2">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center text-3xl">
            {league?.icon ?? <Crown className="w-7 h-7 text-primary" />}
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold text-gray-900">{league?.name ?? "League"}</h1>
            {league && (
              <p className="text-sm text-gray-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {(league.members_count ?? 0).toLocaleString()} competing</span>
                <span className="inline-flex items-center gap-1"><ListChecks className="w-3.5 h-3.5" /> {(league.quizzes_count ?? 0).toLocaleString()} quizzes</span>
              </p>
            )}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href={`/leagues/${id}/live`}
              className="px-3 py-2 rounded-xl text-sm font-bold border border-red-200 text-red-600 bg-white hover:bg-red-50 flex items-center gap-1.5"
            >
              <Radio className="w-4 h-4" /> Live view
            </Link>
            <button
              onClick={() => void toggleMembership()}
              disabled={toggling}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 disabled:opacity-60 ${
                joined
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-gradient-to-r from-[#594fb6] to-[#4a409d] text-white hover:shadow-md hover:shadow-primary/25"
              }`}
            >
              {toggling ? <Loader2 className="w-4 h-4 animate-spin" /> : joined ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {joined ? "Competing" : "Join league"}
            </button>
          </div>
        </div>
        {league?.description && <p className="text-gray-600 mt-2">{league.description}</p>}

        {toggleError && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 my-6">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {toggleError}
          </div>
        )}

        {/* Period tabs */}
        <div className="flex gap-1.5 bg-white border border-gray-200 rounded-xl p-1 mt-6 overflow-x-auto" role="tablist">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={period === p.id}
              onClick={() => setPeriod(p.id)}
              className={`flex-1 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-bold transition-all ${
                period === p.id ? "bg-[#594fb6] text-white shadow-sm" : "text-gray-500 hover:text-[#594fb6]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 my-6">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}

        {/* My standing */}
        {me && me.rank != null && (
          <div className="mt-6 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-amber-400 text-white rounded-xl flex items-center justify-center font-black text-lg">#{me.rank}</div>
              <div>
                <div className="font-bold text-black text-sm">Your place</div>
                <div className="text-xs text-gray-500">
                  {me.total_xp.toLocaleString()} XP{me.quizzes_completed != null ? ` · ${me.quizzes_completed} quizzes` : ""}
                </div>
              </div>
            </div>
            <Movement value={me.movement ?? me.rank_delta} />
          </div>
        )}
        {isLoggedIn && joined && (!me || me.rank == null) && !boardLoading && (
          <p className="mt-6 text-sm text-gray-600 bg-white border border-gray-100 rounded-2xl p-4">
            You&apos;re in this league. Finish one of its quizzes to get on the board.
          </p>
        )}

        <div className="mt-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <h2 className="text-xl font-bold mb-1">Leaderboard</h2>
          <p className="text-sm text-gray-500 mb-2">XP earned in this league&apos;s quizzes. Arrows show places moved since the last change.</p>
          {boardLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
          ) : rows.length === 0 ? (
            <p className="text-center py-10 text-gray-500">No scores yet for this period. Finish a quiz in this league to appear here.</p>
          ) : (
            <>
              {rows.length >= 3 && <Podium rows={rows} />}
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-gray-400 text-sm">
                      <th className="pb-3">Rank</th>
                      <th className="pb-3">Name</th>
                      <th className="pb-3 text-right">XP</th>
                      <th className="pb-3 text-center">Quizzes</th>
                      <th className="pb-3 text-center">Move</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((entry) => (
                      <tr key={entry.user_id} className={`border-t ${entry.is_current_user ? "bg-[#594fb6]/5" : "hover:bg-gray-50"} transition`}>
                        <td className="py-3 font-bold">
                          <span className={entry.rank === 1 ? "text-yellow-600" : entry.rank === 2 ? "text-gray-500" : entry.rank === 3 ? "text-orange-600" : "text-gray-800"}>
                            #{entry.rank}
                          </span>
                          {entry.is_current_user && <span className="ml-2 text-xs bg-[#594fb6] text-white px-2 py-0.5 rounded-full">You</span>}
                        </td>
                        <td className="py-3 font-semibold text-gray-900">{entry.name ?? "Student"}</td>
                        <td className="py-3 text-right font-semibold">
                          <span className="inline-flex items-center gap-1"><Zap className="w-4 h-4 text-amber-500" /> {entry.total_xp.toLocaleString()}</span>
                        </td>
                        <td className="py-3 text-center text-gray-500 tabular-nums">{entry.quizzes_completed}</td>
                        <td className="py-3 text-center"><Movement value={entry.movement} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {me && me.rank != null && !meInTable && (
                <p className="text-xs text-gray-500 mt-3">You&apos;re #{me.rank}. Keep playing to reach the top {rows.length}.</p>
              )}
            </>
          )}
        </div>

        {/* Quizzes that count for this league */}
        <div className="mt-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <h2 className="text-xl font-bold mb-4">Quizzes in this league</h2>
          {quickQuizzes.length > 0 && (
            <ul className="divide-y divide-gray-100 mb-2" data-testid="league-quick-quizzes">
              {quickQuizzes.map((q) => (
                <li key={`quick-${q.id}`}>
                  <Link href="/quiz-hub" className="flex items-center gap-3 py-3 group">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-violet-50 text-violet-700">Quick quiz</span>
                    <span className="font-semibold text-gray-900 group-hover:text-primary truncate">{q.title}</span>
                    <span className="ml-auto text-xs text-gray-400 flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5" /> {q.questions_count ?? 0} questions
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {quizzes.length === 0 && quickQuizzes.length === 0 ? (
            <p className="text-gray-500 text-sm">No quizzes in this league yet.</p>
          ) : quizzes.length === 0 ? null : (
            <ul className="divide-y divide-gray-100">
              {quizzes.map((q) => (
                <li key={q.id}>
                  <Link href={`/quizzes/${q.id}`} className="flex items-center gap-3 py-3 group">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        q.availability === "active" ? "bg-emerald-50 text-emerald-700" : q.availability === "upcoming" ? "bg-sky-50 text-sky-700" : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {q.availability === "active" ? "Live" : q.availability === "upcoming" ? "Soon" : "Ended"}
                    </span>
                    <span className="font-semibold text-gray-900 group-hover:text-primary truncate">{q.title}</span>
                    <span className="ml-auto text-xs text-gray-400 flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5" /> {q.total_questions} questions
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
