"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Trophy,
  Flame,
  Target,
  Zap,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Calendar,
  Award,
  HistoryIcon,
  TrendingUp,
} from "lucide-react";
import { quizEngineApi } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";

interface XpRankData {
  total_xp: number;
  rank_all_time: number | null;
  rank_daily: number | null;
}

interface StreakData {
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  next_milestone: { day: number; bonus_xp: number; name?: string } | null;
}

interface RecentAttempt {
  date: string;
  exam_title: string;
  category?: string | null;
  mode?: string | null;
  score: number;
  passed: boolean;
  correct: number;
  total: number;
}

interface PerformanceOverview {
  overview: {
    total_attempts: number;
    exams_passed: number;
    pass_rate: number;
    average_score: number;
    best_score: number;
    overall_accuracy: number;
  };
  recent_activity: RecentAttempt[];
}

interface MonthlyTrend {
  month: string;
  month_label: string;
  total_attempts: number;
  total_questions: number;
  total_correct: number;
  average_score: number;
  accuracy: number;
}

interface MonthAttempt {
  attempt_id: number;
  date: string;
  exam_title: string;
  category?: string | null;
  mode?: string | null;
  score: number;
  passed: boolean;
  correct: number;
  total: number;
}

interface PerformanceTrends {
  trends: MonthlyTrend[];
  summary?: {
    improving: boolean;
    overall_change: number;
    total_months: number;
    current_streak: number;
  };
}

interface XpHistoryItem {
  id: number;
  source_type: string;
  source_id: number | null;
  xp_amount: number;
  description: string | null;
  exam: { id: number; title: string } | null;
  league: { id: number; name: string } | null;
  created_at: string;
}

function unwrap<T>(res: unknown): T {
  if (res && typeof res === "object" && "data" in res) {
    return (res as { data: T }).data;
  }
  return res as T;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return String(iso).slice(0, 10);
  }
}

export default function QuizPerformancePage() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();

  const [rank, setRank] = useState<XpRankData | null>(null);
  const [streak, setStreak] = useState<StreakData | null>(null);
  const [overview, setOverview] = useState<PerformanceOverview | null>(null);
  const [trends, setTrends] = useState<PerformanceTrends | null>(null);
  const [xpHistory, setXpHistory] = useState<XpHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestSeq = useRef(0);
  const [drillMonth, setDrillMonth] = useState<string | null>(null);
  const [drillAttempts, setDrillAttempts] = useState<MonthAttempt[]>([]);
  const [drillLoading, setDrillLoading] = useState(false);
  const [drillError, setDrillError] = useState<string | null>(null);
  const drillSeq = useRef(0);

  // Auth guard — performance is student-only data.
  useEffect(() => {
    if (!isLoading && !isLoggedIn) {
      router.replace(`/login?redirect=${encodeURIComponent("/quizzes/performance")}`);
    }
  }, [isLoading, isLoggedIn, router]);

  const load = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    try {
      const [rankRes, streakRes, overviewRes, trendsRes, xpRes] = await Promise.all([
        quizEngineApi.me(),
        quizEngineApi.myStreak(),
        // Quiz-only scope: the backend limits the whole overview (including
        // the accuracy-trend recent_activity) to the quiz category.
        quizEngineApi.stats({ category: "quiz" }).catch(() => null),
        quizEngineApi.trends({ category: "quiz" }).catch(() => null),
        // 200-item cap (backend max) so the 14-day per-day aggregation below
        // covers active students without truncating recent days.
        quizEngineApi.xpHistory(200),
      ]);
      if (seq !== requestSeq.current) return;
      const ov = overviewRes ? unwrap<PerformanceOverview>(overviewRes) : null;
      setOverview(ov);
      const tr = trendsRes ? unwrap<PerformanceTrends>(trendsRes) : null;
      setTrends(tr);
      if (seq !== requestSeq.current) return;
      setRank(unwrap<XpRankData>(rankRes));
      setStreak(unwrap<StreakData>(streakRes));
      const xpH = unwrap<XpHistoryItem[]>(xpRes);
      setXpHistory(Array.isArray(xpH) ? xpH : []);
    } catch (e) {
      if (seq !== requestSeq.current) return;
      setError(e instanceof Error ? e.message : "Failed to load performance");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  const attempts = overview?.recent_activity ?? [];
  const maxAccuracy = Math.max(100, ...attempts.map((a) => (a.total > 0 ? (a.correct / a.total) * 100 : 0)));

  // Drill-down: fetch the attempt list for the selected month (quiz-scoped).
  const openMonth = useCallback(async (month: string) => {
    if (drillMonth === month && !drillError) {
      setDrillMonth(null); // toggle closed
      return;
    }
    setDrillMonth(month);
    setDrillError(null);
    if (drillMonth === month) return; // retry after an error — refetch below
    const seq = ++drillSeq.current;
    setDrillLoading(true);
    setDrillAttempts([]);
    try {
      const res = await quizEngineApi.attemptsByMonth(month, { category: "quiz" });
      if (seq !== drillSeq.current) return;
      const data = unwrap<{ attempts: MonthAttempt[] }>(res);
      setDrillAttempts(Array.isArray(data.attempts) ? data.attempts : []);
    } catch (e) {
      if (seq !== drillSeq.current) return;
      setDrillError(e instanceof Error ? e.message : "Failed to load attempts");
    } finally {
      if (seq === drillSeq.current) setDrillLoading(false);
    }
  }, [drillMonth, drillError]);

  /** Monthly accuracy aggregates (quiz-scoped). Only months with attempts render. */
  const monthlyTrends = (trends?.trends ?? []).filter((m) => m.total_attempts > 0);

  // XP earned per local day over the last 14 days (including today).
  // Aggregated client-side from the authoritative xp-history ledger.
  const xpByDay = (() => {
    const days: { date: Date; label: string; xp: number }[] = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      days.push({
        date: d,
        label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        xp: 0,
      });
    }
    const index = new Map<string, number>();
    days.forEach((day, i) => index.set(day.date.toDateString(), i));
    xpHistory.forEach((item) => {
      const key = new Date(item.created_at).toDateString();
      const i = index.get(key);
      if (i !== undefined) days[i].xp += item.xp_amount;
    });
    return days;
  })();
  const maxDayXp = Math.max(1, ...xpByDay.map((d) => d.xp));
  const xpLast14d = xpByDay.reduce((sum, d) => sum + d.xp, 0);

  const stat = (label: string, value: string, sub?: string, icon?: React.ReactNode, color = "text-primary") => (
    <div className="bg-white rounded-2xl p-4 border border-line">
      <div className="flex items-center gap-2 text-xs text-ink-soft font-semibold mb-1.5">
        {icon && <span className={`w-4 h-4 ${color}`}>{icon}</span>}
        {label}
      </div>
      <div className="text-2xl font-extrabold text-ink">{value}</div>
      {sub && <div className="text-xs text-ink-soft mt-0.5">{sub}</div>}
    </div>
  );

  if (loading && !rank) {
    return (
      <main className="min-h-screen bg-mist">
        <div className="max-w-4xl mx-auto px-4 py-10">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ink mb-8">Quiz Performance</h1>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-5 border border-line animate-pulse">
                <div className="h-3 w-2/3 bg-mist rounded mb-3" />
                <div className="h-6 w-1/2 bg-mist rounded" />
              </div>
            ))}
          </div>
          <div className="mt-8 bg-white rounded-2xl p-5 border border-line animate-pulse">
            <div className="h-4 w-1/3 bg-mist rounded mb-3" />
            <div className="h-3 w-full bg-mist rounded" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-mist">
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-2">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ink flex items-center gap-2">
            <TrendingUp className="w-7 h-7 text-primary" /> Quiz Performance
          </h1>
          <Link
            href="/quizzes"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-primary transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back to Quizzes
          </Link>
        </div>
        <p className="text-sm text-ink-soft mb-8">Your accuracy trend and every XP award, from the authoritative quiz engine.</p>

        {error && (
          <div className="mb-6 bg-destructive/5 border border-destructive/20 rounded-2xl p-4 text-destructive">
            <p className="font-semibold">Couldn&apos;t load performance</p>
            <p className="text-sm mt-1">{error}</p>
            <button
              onClick={() => void load()}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-destructive hover:underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {stat("Total XP", String((rank as any)?.total_xp ?? (rank as any)?.lifetime_xp ?? 0), "lifetime", <Zap className="w-4 h-4 text-gold-deep" />, "text-gold-deep")}
          {stat("All-Time Rank", rank?.rank_all_time ? `#${rank.rank_all_time}` : "—", "by XP", <Trophy className="w-4 h-4 text-primary" />, "text-primary")}
          {stat("Daily Rank", rank?.rank_daily ? `#${rank.rank_daily}` : "—", "today", <Target className="w-4 h-4 text-primary" />, "text-primary")}
          {stat("Current Streak", `${streak?.current_streak ?? 0}d`, streak?.longest_streak ? `${streak.longest_streak}d best` : undefined, <Flame className="w-4 h-4 text-gold-deep" />, "text-gold-deep")}
        </div>

        {/* Accuracy trend */}
        <section className="mb-8 bg-white rounded-2xl border border-line p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              Accuracy Trend
            </h2>
            <span className="text-[11px] font-semibold text-ink-soft">
              last {attempts.length} attempt{attempts.length !== 1 ? "s" : ""}
            </span>
          </div>

          {attempts.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="w-10 h-10 text-line mx-auto mb-3" />
              <p className="text-lg font-semibold text-ink-soft">No completed quizzes yet</p>
              <p className="text-sm text-ink-soft mt-1">
                Complete your first quiz to start building your accuracy trend.
              </p>
              <Link
                href="/quizzes"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-primary-dark"
              >
                Browse quizzes <ChevronLeft className="w-3.5 h-3.5 rotate-180" />
              </Link>
            </div>
          ) : (
            <div className="flex items-end gap-2 h-48">
              {attempts.slice(-10).map((a, i) => {
                const acc = a.total > 0 ? Math.round((a.correct / a.total) * 100) : 0;
                const height = Math.max(4, Math.round((acc / maxAccuracy) * 100));
                return (
                  <div
                    key={i}
                    className="group relative flex-1 flex flex-col items-center justify-end"
                    title={`${a.exam_title}: ${a.correct}/${a.total} (${acc}%)`}
                  >
                    <div className="absolute bottom-full mb-1 hidden group-hover:block bg-ink text-white text-[10px] rounded px-1.5 py-0.5 whitespace-nowrap z-10">
                      {acc}%
                    </div>
                    <div
                      className={`w-full max-w-10 rounded-t-md transition-all ${acc >= 75 ? "bg-primary" : acc >= 50 ? "bg-gold" : "bg-destructive"}`}
                      style={{ height: `${height}%` }}
                    />
                    <span className="text-[9px] text-ink-soft mt-1 truncate w-full text-center">
                      {a.date ? String(a.date).slice(5) : `#${i + 1}`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {attempts.length > 0 && (
            <p className="text-xs text-ink-soft mt-4 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" /> ≥75%
              <span className="w-2.5 h-2.5 rounded-sm bg-gold inline-block ml-2" /> 50–74%
              <span className="w-2.5 h-2.5 rounded-sm bg-destructive inline-block ml-2" /> &lt;50%
            </p>
          )}
        </section>

        {/* Monthly accuracy trend — aggregate view from /student/performance/trends */}
        {monthlyTrends.length > 0 && (
          <section className="mb-8 bg-white rounded-2xl border border-line p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </span>
                Monthly Trend
              </h2>
              {trends?.summary && (
                <span
                  className={`text-[11px] font-bold px-2 py-1 rounded-full ${
                    trends.summary.improving
                      ? "bg-primary/10 text-primary"
                      : trends.summary.overall_change < 0
                        ? "bg-destructive/10 text-destructive"
                        : "bg-mist text-ink-soft"
                  }`}
                >
                  {trends.summary.improving
                    ? `↑ improving +${trends.summary.overall_change}%`
                    : trends.summary.overall_change < 0
                      ? `↓ ${trends.summary.overall_change}%`
                      : "no change"}
                </span>
              )}
            </div>

            <div className="space-y-3">
              {monthlyTrends.map((m) => {
                const acc = Math.round(m.accuracy);
                const barColor = acc >= 75 ? "bg-primary" : acc >= 50 ? "bg-gold" : "bg-destructive";
                const isSelected = drillMonth === m.month;
                return (
                  <div key={m.month}>
                    <button
                      type="button"
                      onClick={() => void openMonth(m.month)}
                      aria-expanded={isSelected}
                      className={`w-full flex items-center gap-3 rounded-lg px-1 py-1 -mx-1 text-left transition-colors hover:bg-mist focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${isSelected ? "bg-mist" : ""}`}
                      title={`Show ${m.month_label} attempts`}
                    >
                      <span className="w-16 shrink-0 text-sm font-semibold text-ink-soft">{m.month_label}</span>
                      <div className="flex-1 h-6 bg-mist rounded-lg overflow-hidden">
                        <div
                          className={`h-full rounded-lg transition-all ${barColor}`}
                          style={{ width: `${Math.max(2, Math.min(100, acc))}%` }}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-right text-sm font-bold text-ink">{acc}%</span>
                      <span className="hidden sm:block w-28 shrink-0 text-right text-xs text-ink-soft">
                        {m.total_attempts} attempt{m.total_attempts !== 1 ? "s" : ""}
                      </span>
                      <ChevronDown className={`w-4 h-4 shrink-0 text-ink-soft transition-transform ${isSelected ? "rotate-180" : ""}`} />
                    </button>
                    {isSelected && (
                      <div className="mt-2 mb-1 ml-2 mr-1 rounded-xl border border-line bg-mist/60 p-3">
                        {drillLoading ? (
                          <div className="flex items-center gap-2 py-3 text-sm text-ink-soft">
                            <span className="w-4 h-4 border-2 border-line border-t-primary rounded-full animate-spin" />
                            Loading attempts…
                          </div>
                        ) : drillError ? (
                          <div className="py-3 text-sm">
                            <p className="text-destructive font-medium">{drillError}</p>
                            <button
                              type="button"
                              onClick={() => void openMonth(m.month)}
                              className="mt-1 text-xs font-bold text-primary hover:underline"
                            >
                              Retry
                            </button>
                          </div>
                        ) : drillAttempts.length === 0 ? (
                          <p className="py-3 text-sm text-ink-soft">No quiz attempts recorded for {m.month_label}.</p>
                        ) : (
                          <ul className="divide-y divide-line">
                            {drillAttempts.map((a) => (
                              <li key={a.attempt_id}>
                                <Link
                                  href={`/attempts/${a.attempt_id}/result`}
                                  className="flex items-center gap-3 py-2.5 group"
                                >
                                  <span
                                    className={`w-11 shrink-0 text-center text-xs font-extrabold rounded-md px-1.5 py-1 ${
                                      a.passed ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
                                    }`}
                                  >
                                    {Math.round(a.score)}%
                                  </span>
                                  <span className="flex-1 min-w-0">
                                    <span className="block text-sm font-semibold text-ink truncate group-hover:text-primary transition-colors">
                                      {a.exam_title}
                                    </span>
                                    <span className="block text-xs text-ink-soft">
                                      {formatDate(a.date)}
                                      {a.mode ? ` · ${a.mode}` : ""} · {a.correct}/{a.total} correct
                                    </span>
                                  </span>
                                  <ChevronRight className="w-4 h-4 shrink-0 text-line group-hover:text-primary transition-colors" />
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* XP earned per day — last 14 days */}
        <section className="mb-8 bg-white rounded-2xl border border-line p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-gold/15 text-gold-deep flex items-center justify-center">
                <Zap className="w-4 h-4" />
              </span>
              XP Per Day
            </h2>
            <span className="text-[11px] font-semibold text-ink-soft">
              last 14 days · {xpLast14d} XP total
            </span>
          </div>

          {xpLast14d === 0 ? (
            <div className="text-center py-12">
              <Zap className="w-10 h-10 text-line mx-auto mb-3" />
              <p className="text-lg font-semibold text-ink-soft">No XP in the last 14 days</p>
              <p className="text-sm text-ink-soft mt-1">
                Play a quiz to start earning XP — your daily totals will appear here.
              </p>
            </div>
          ) : (
            <div className="flex items-end gap-1.5 h-44">
              {xpByDay.map((day) => {
                const height = Math.max(3, Math.round((day.xp / maxDayXp) * 100));
                return (
                  <div
                    key={day.date.toDateString()}
                    className="group relative flex-1 flex flex-col items-center justify-end"
                    title={`${day.label}: ${day.xp} XP`}
                  >
                    <div className="absolute bottom-full mb-1 hidden group-hover:block bg-ink text-white text-[10px] rounded px-1.5 py-0.5 whitespace-nowrap z-10">
                      {day.xp} XP
                    </div>
                    <div
                      className={`w-full max-w-8 rounded-t-md transition-all ${day.xp > 0 ? "bg-gold" : "bg-line"}`}
                      style={{ height: `${day.xp > 0 ? height : 3}%` }}
                    />
                    <span className="text-[9px] text-ink-soft mt-1 truncate w-full text-center">
                      {day.date.toLocaleDateString(undefined, { weekday: "short" })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* XP history */}
        <section className="bg-white rounded-2xl border border-line p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-gold/15 text-gold-deep flex items-center justify-center">
                <Award className="w-4 h-4" />
              </span>
              XP History
            </h2>
            <span className="text-[11px] font-semibold text-ink-soft">newest first</span>
          </div>

          {xpHistory.length === 0 ? (
            <div className="text-center py-12">
              <Award className="w-10 h-10 text-line mx-auto mb-3" />
              <p className="text-lg font-semibold text-ink-soft">No XP earned yet</p>
              <p className="text-sm text-ink-soft mt-1">
                Answer questions correctly in quizzes to earn XP and climb the leaderboard.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {xpHistory.map((item) => (
                <li key={item.id} className="flex items-start gap-3 py-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      item.source_type === "STREAK_MILESTONE" ? "bg-gold/15 text-gold-deep" : "bg-primary/10 text-primary"
                    }`}
                  >
                    {item.source_type === "STREAK_MILESTONE" ? (
                      <Flame className="w-4.5 h-4.5" />
                    ) : (
                      <Zap className="w-4.5 h-4.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-ink text-sm truncate">
                      {item.description || item.exam?.title || (item.source_type === "STREAK_MILESTONE" ? "Streak milestone" : "Quiz answer")}
                    </p>
                    <p className="text-xs text-ink-soft flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {formatDate(item.created_at)}
                      {item.league && <span className="text-ink-soft">· {item.league.name}</span>}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-gold-deep shrink-0">+{item.xp_amount} XP</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}