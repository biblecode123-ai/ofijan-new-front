"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Users, Zap, Timer, Trophy, Loader2 } from "lucide-react";
import { quizEngineApi } from "@shared/lib/apiClient";
import type { QuizEngineLeagueLive, QuizEngineLeaderboardPeriod } from "@shared/lib/apiTypes";
import { formatCountdown, formatDuration, secondsLeft } from "@shared/lib/quizLeague";
import LiveStage from "@shared/components/live/LiveStage";

const PERIOD_LABEL: Record<QuizEngineLeaderboardPeriod, string> = {
  daily: "Today",
  weekly: "This week",
  monthly: "This month",
  all_time: "All time",
};

const MEDAL = ["from-yellow-300 to-amber-500 text-amber-950", "from-gray-100 to-gray-300 text-gray-800", "from-orange-300 to-orange-500 text-orange-950"];

/**
 * Full-screen, vertical (9:16) live board for TikTok streams. Polls the
 * public live endpoint, pauses while the tab is hidden, keeps the last good
 * data on a failed poll, and highlights rows that moved since the last poll.
 * Names are the server's short public names; nothing here is invented.
 * While a live quiz show runs for the league, the page shows the show's
 * stage instead, so the stream URL never has to change.
 */
export default function LiveBoardClient({ leagueId, period }: { leagueId: string; period: QuizEngineLeaderboardPeriod }) {
  const [data, setData] = useState<QuizEngineLeagueLive | null>(null);
  const [fetchedAt, setFetchedAt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [flash, setFlash] = useState<Record<number, "up" | "down">>({});
  // The live quiz show on screen. It stays until it is over, even after the
  // board stops listing it.
  const [showCode, setShowCode] = useState<string | null>(null);
  const lastRanks = useRef<Map<number, number>>(new Map());

  // Poll loop.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const load = async () => {
      if (typeof document !== "undefined" && document.hidden) {
        timer = setTimeout(load, 3000);
        return;
      }
      let delay = 15;
      try {
        const res = (await quizEngineApi.leagueLive(leagueId, period)) as { data?: QuizEngineLeagueLive };
        const next = (res?.data ?? res) as QuizEngineLeagueLive;
        if (cancelled) return;
        // Rows that changed place since the previous poll get a short highlight.
        const moved: Record<number, "up" | "down"> = {};
        for (const row of next.rows ?? []) {
          const before = lastRanks.current.get(row.user_id);
          if (before != null && before !== row.rank) moved[row.user_id] = row.rank < before ? "up" : "down";
        }
        lastRanks.current = new Map((next.rows ?? []).map((r) => [r.user_id, r.rank]));
        setFlash(moved);
        setData(next);
        if (next.live_show?.code) setShowCode(next.live_show.code);
        setFetchedAt(Date.now());
        setFailed(false);
        delay = Math.max(5, Number(next.refresh_seconds) || 15);
      } catch (e) {
        if (cancelled) return;
        if (Number((e as { status?: unknown })?.status) === 404) {
          setNotFound(true);
          return;
        }
        setFailed(true);
      }
      timer = setTimeout(load, delay * 1000);
    };

    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [leagueId, period]);

  // Clock for the quiz countdown.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Drop the highlight after a few seconds.
  useEffect(() => {
    if (Object.keys(flash).length === 0) return;
    const t = setTimeout(() => setFlash({}), 4000);
    return () => clearTimeout(t);
  }, [flash]);

  const liveCode = data?.live_show?.code ?? null;
  const clearShow = useCallback(() => setShowCode(null), []);

  const quiz = data?.featured_quiz ?? null;
  const left = quiz?.status === "active" ? secondsLeft(quiz.ends_at, data?.server_time, fetchedAt, now) : null;

  if (showCode) {
    return <LiveStageUntilEnded code={showCode} onDone={clearShow} stillLive={liveCode === showCode} />;
  }

  return (
    <div className="fixed inset-0 z-[60] bg-[#0f0b24] flex items-center justify-center overflow-hidden">
      <div
        className="relative h-full max-h-screen aspect-[9/16] max-w-full bg-gradient-to-b from-[#2a1f6b] via-[#1a1442] to-[#0f0b24] text-white flex flex-col px-[4%] py-[5%] overflow-hidden"
      >
        {!data && !notFound && (
          <div className="flex-1 flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-white/70" /></div>
        )}
        {notFound && (
          <div className="flex-1 flex items-center justify-center text-center text-white/80 text-lg px-6">This league isn&apos;t open right now.</div>
        )}

        {data && (
          <>
            {/* Header */}
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 bg-red-600 text-white text-xs font-black tracking-widest px-2.5 py-1 rounded-md">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" /> LIVE
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-white/60">{PERIOD_LABEL[data.period] ?? data.period}</span>
              <span className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-white/80">
                <Users className="w-4 h-4" /> {data.players.toLocaleString()}
              </span>
            </div>
            <h1 className="text-[clamp(1.5rem,4.5vh,2.75rem)] font-black leading-tight flex items-center gap-2 mb-[3%]">
              {data.league.icon && <span>{data.league.icon}</span>}
              <span className="truncate">{data.league.name}</span>
            </h1>

            {/* Quiz running now */}
            {quiz && (
              <div className="rounded-2xl bg-white/10 border border-white/15 p-3 mb-[3%]">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                  <Trophy className="w-3.5 h-3.5" /> {quiz.status === "active" ? "Quiz now" : "Last quiz"}
                  {left != null && (
                    <span className="ml-auto inline-flex items-center gap-1 text-amber-300 normal-case tracking-normal text-sm tabular-nums">
                      <Timer className="w-4 h-4" /> {formatCountdown(left)}
                    </span>
                  )}
                </div>
                <div className="font-extrabold text-lg leading-snug truncate">{quiz.title}</div>
                <div className="text-xs text-white/60 mb-2">{quiz.players.toLocaleString()} played</div>
                {quiz.top.length > 0 ? (
                  <ol className="space-y-1">
                    {quiz.top.slice(0, 5).map((row) => (
                      <li key={row.user_id} className="flex items-center gap-2 text-sm">
                        <span className="w-6 text-center font-black text-white/70">{row.rank}</span>
                        <span className="font-semibold truncate">{row.name}</span>
                        <span className="ml-auto tabular-nums text-white/80">{row.correct_answers}/{row.total_questions}</span>
                        <span className="w-14 text-right tabular-nums text-white/50 text-xs">{formatDuration(row.time_used_seconds)}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-white/60">No one has finished it yet.</p>
                )}
              </div>
            )}

            {/* League board */}
            <div className="flex-1 min-h-0 flex flex-col">
              {data.rows.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-center text-white/70 px-6">
                  No scores yet. Finish a quiz in this league to get on the board.
                </div>
              ) : (
                <ol className="flex-1 min-h-0 flex flex-col gap-[1.2%]">
                  {data.rows.map((row) => {
                    const top3 = row.rank <= 3;
                    const f = flash[row.user_id];
                    return (
                      <li
                        key={row.user_id}
                        className={`flex items-center gap-3 rounded-xl px-3 py-[1.6%] transition-colors duration-700 ${
                          f === "up" ? "bg-emerald-500/40" : f === "down" ? "bg-red-500/30" : top3 ? "bg-white/15" : "bg-white/5"
                        }`}
                      >
                        <span
                          className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-black ${
                            top3 ? `bg-gradient-to-b ${MEDAL[row.rank - 1]}` : "bg-white/10 text-white/80"
                          }`}
                        >
                          {row.rank}
                        </span>
                        <span className={`truncate ${top3 ? "font-extrabold text-lg" : "font-semibold"}`}>{row.name}</span>
                        <span className="ml-auto inline-flex items-center gap-1 font-bold tabular-nums">
                          <Zap className="w-4 h-4 text-amber-300" /> {row.total_xp.toLocaleString()}
                        </span>
                        <span className="w-8 flex justify-end">
                          {row.movement != null && row.movement > 0 && (
                            <span className="inline-flex items-center text-emerald-300 text-xs font-black"><ArrowUp className="w-3.5 h-3.5" />{row.movement}</span>
                          )}
                          {row.movement != null && row.movement < 0 && (
                            <span className="inline-flex items-center text-red-300 text-xs font-black"><ArrowDown className="w-3.5 h-3.5" />{Math.abs(row.movement)}</span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* Footer */}
            <div className="mt-[3%] flex items-center justify-between text-xs text-white/60">
              <span className="font-bold text-white/80">Play on ofijan.com</span>
              <span>{failed ? "Reconnecting…" : `Updates every ${data.refresh_seconds}s`}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * The show's stage. Once the show is over and no longer listed for the
 * league, the podium stays up for a minute before the board comes back.
 */
function LiveStageUntilEnded({ code, stillLive, onDone }: { code: string; stillLive: boolean; onDone: () => void }) {
  useEffect(() => {
    if (stillLive) return;
    const t = setTimeout(onDone, 60_000);
    return () => clearTimeout(t);
  }, [stillLive, onDone]);
  return <LiveStage code={code} />;
}
