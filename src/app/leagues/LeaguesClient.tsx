"use client";

import { useEffect, useState, useCallback } from "react";
import { quizEngineApi } from "@shared/lib/apiClient";
import { Loader2, Crown, Zap, Check, Plus, AlertTriangle, Users, ListChecks } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@shared/contexts/AuthContext";
import type { QuizEngineLeaguesResponse } from "@shared/lib/apiTypes";

/**
 * League tier discovery (GET /quiz-engine/leagues). Shows every active tier
 * plus the requester's progression (my league, next league, XP gap) — all
 * server-computed. Students can JOIN any league to compete on its XP and
 * speed leaderboards; membership is per-league and persists, so one student
 * competes on many leagues at once.
 */
export default function LeagueDiscoveryPage() {
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [data, setData] = useState<QuizEngineLeaguesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [memberships, setMemberships] = useState<number[]>([]);
  const [toggling, setToggling] = useState<number | null>(null);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await quizEngineApi.leagues()) as { data?: unknown };
      const parsed = (res?.data ?? res) as QuizEngineLeaguesResponse;
      setData(parsed);
      setMemberships(parsed.my_memberships ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load leagues");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleMembership = async (leagueId: number, joined: boolean) => {
    // Joining needs an account: send guests to sign in (and back here)
    // instead of calling the API and showing its raw error.
    if (!isLoggedIn) {
      if (!authLoading) router.push(`/login?redirect=${encodeURIComponent("/leagues")}`);
      return;
    }
    setToggling(leagueId);
    setToggleError(null);
    try {
      if (joined) {
        await quizEngineApi.leaveLeague(leagueId);
      } else {
        await quizEngineApi.joinLeague(leagueId);
      }
      // Refresh from the server — the authoritative membership list.
      const res = (await quizEngineApi.leagues()) as { data?: unknown };
      const parsed = (res?.data ?? res) as QuizEngineLeaguesResponse;
      setData(parsed);
      setMemberships(parsed.my_memberships ?? []);
    } catch (e) {
      setToggleError(e instanceof Error ? e.message : "Failed to update competition");
    } finally {
      setToggling(null);
    }
  };

  const leagues = data?.leagues ?? [];
  const myLeague = data?.my_league;

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary mb-2">
            <Crown className="w-4 h-4" /> LEAGUES
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Explore Leagues</h1>
          <p className="text-gray-500 text-sm">
            Climb tiers by earning XP — and join as many competitions as you like. You compete on every league you join.
          </p>
        </div>

        {myLeague && (
          <div className="mb-6 bg-gradient-to-br from-[#594fb6] to-[#4a409d] rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex items-center gap-3 flex-grow">
              <div className="w-12 h-12 bg-white/15 rounded-xl flex items-center justify-center text-2xl">
                {myLeague.icon ?? <Crown className="w-6 h-6" />}
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-white/70 font-semibold">Your league</div>
                <div className="text-xl font-bold">{myLeague.name}</div>
              </div>
            </div>
            <div className="text-sm text-white/80">
              <span className="font-black text-white tabular-nums">{data?.lifetime_xp?.toLocaleString() ?? 0}</span> lifetime XP
              {data?.next_league && data.xp_to_next_league !== null && (
                <div className="text-white/60 text-xs mt-0.5">
                  {data.xp_to_next_league.toLocaleString()} XP to {data.next_league.name}
                </div>
              )}
            </div>
          </div>
        )}

        {memberships.length > 0 && (
          <div className="mb-6 flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3">
            <Check className="w-4 h-4 flex-shrink-0" />
            Competing in <span className="font-bold">{memberships.length}</span> of {leagues.length} leagues. Quizzes in a
            league you joined count on that league&apos;s board.
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 mb-6">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}

        {toggleError && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 mb-6">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {toggleError}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : leagues.length === 0 ? (
          <p className="text-center py-20 text-gray-500">No leagues configured yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {leagues.map(league => {
              const joined = memberships.includes(league.id);
              return (
                <div
                  key={league.id}
                  className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-primary/30 transition-all flex flex-col"
                >
                  <Link href={`/leagues/${league.id}`} className="flex-grow group">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-11 h-11 bg-primary/10 rounded-xl flex items-center justify-center text-2xl">
                        {league.icon ?? <Crown className="w-5 h-5 text-primary" />}
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-gray-900 group-hover:text-primary transition-colors flex items-center gap-2">
                          {league.name}
                          {joined && (
                            <span className="text-[10px] font-black bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Competing</span>
                          )}
                        </h2>
                        <p className="text-xs text-gray-400">Tier {league.tier_order}</p>
                      </div>
                    </div>
                    {league.description && <p className="text-sm text-gray-600 mb-2 line-clamp-2">{league.description}</p>}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500">
                      <span className="inline-flex items-center gap-1"><Users className="w-4 h-4" /> {(league.members_count ?? 0).toLocaleString()} competing</span>
                      <span className="inline-flex items-center gap-1"><ListChecks className="w-4 h-4" /> {(league.quizzes_count ?? 0).toLocaleString()} quizzes</span>
                      {league.min_xp > 0 && (
                        <span className="inline-flex items-center gap-1"><Zap className="w-4 h-4 text-amber-500" /> {league.min_xp.toLocaleString()} XP tier</span>
                      )}
                    </div>
                  </Link>

                  <button
                    onClick={() => void toggleMembership(league.id, joined)}
                    disabled={toggling === league.id}
                    className={`mt-4 w-full py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                      joined
                        ? "bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                        : "bg-gradient-to-r from-primary to-primary-dark text-white hover:shadow-md hover:shadow-primary/25"
                    }`}
                  >
                    {toggling === league.id ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Updating...</>
                    ) : joined ? (
                      <><Check className="w-4 h-4" /> Competing — Leave</>
                    ) : (
                      <><Plus className="w-4 h-4" /> Join Competition</>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
