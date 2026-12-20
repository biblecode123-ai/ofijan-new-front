"use client";

import { Check, Loader2, Timer, Trophy, Users } from "lucide-react";
import MathText from "@shared/components/MathText";
import {
  answerShares,
  countdownSeconds,
  msUntil,
  optionStyle,
  phaseLabel,
  type LiveShowOption,
  type LiveShowRow,
  type LiveShowState,
} from "@shared/lib/liveShow";
import { useLiveShowState } from "./useLiveShowState";

/** Shown on screen as the place to play; read from the site URL. */
const JOIN_HOST = (process.env.NEXT_PUBLIC_SITE_URL || "https://ofijan.com").replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");

/**
 * The stage screen of a live quiz show, sized 9:16 for TikTok LIVE Studio
 * or an OBS browser source (1080x1920). Kahoot-style: the question with a
 * timer and four coloured answers, then the answer split, then the top
 * players, then a podium. Never shows the answer before the server does.
 */
export default function LiveStage({ code }: { code: string }) {
  const { state, offset, now, failed, notFound } = useLiveShowState(code);
  const host = JOIN_HOST;

  return (
    <div className="fixed inset-0 z-[60] bg-[#0f0b24] flex items-center justify-center overflow-hidden">
      <div className="relative h-full max-h-screen aspect-[9/16] max-w-full bg-gradient-to-b from-[#2a1f6b] via-[#1a1442] to-[#0f0b24] text-white flex flex-col px-[4%] py-[4%] overflow-hidden @container">
        {!state && !notFound && (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-10 h-10 animate-spin text-white/70" />
          </div>
        )}
        {notFound && (
          <div className="flex-1 flex items-center justify-center text-center text-white/80 text-lg px-6">
            This live quiz can&apos;t be found. Check the code.
          </div>
        )}
        {state && (
          <>
            <Header state={state} />
            {state.status !== "lobby" && <JoinBanner state={state} host={host} failed={failed} />}
            <div className="flex-1 min-h-0 flex flex-col">
              {state.status === "lobby" && <Lobby state={state} host={host} />}
            {state.status === "lobby" && failed && <div className="text-center text-xs text-white/50">Reconnecting…</div>}
              {state.status === "question" && <QuestionView state={state} offset={offset} now={now} />}
              {state.status === "reveal" && <RevealView state={state} offset={offset} now={now} />}
              {state.status === "leaderboard" && <Board rows={state.leaderboard} title="Top players" offset={offset} now={now} nextAt={state.next_at} />}
              {state.status === "ended" && <Podium rows={state.leaderboard} />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Header({ state }: { state: LiveShowState }) {
  return (
    <div className="mb-[2.5%]">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 bg-red-600 text-white text-xs font-black tracking-widest px-2.5 py-1 rounded-md">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" /> LIVE
        </span>
        <span className="text-xs font-bold uppercase tracking-wider text-white/60">{phaseLabel(state)}</span>
        <span className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-white/80">
          <Users className="w-4 h-4" /> {state.players.toLocaleString()}
        </span>
      </div>
      <h1 className="mt-1 text-[clamp(1.1rem,3.2vh,2rem)] font-black leading-tight truncate">
        {state.league?.icon && <span className="mr-2">{state.league.icon}</span>}
        {state.quiz.title ?? state.league?.name ?? "Live quiz"}
      </h1>
      {state.question_count > 0 && state.status !== "lobby" && (
        <div className="mt-2 flex gap-1">
          {Array.from({ length: state.question_count }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full ${
                i < state.question_index || (i === state.question_index && state.status !== "question") || state.status === "ended"
                  ? "bg-amber-300"
                  : i === state.question_index
                    ? "bg-white"
                    : "bg-white/15"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * How to play, kept near the top: TikTok draws its comments over the bottom
 * third of the stream, so nothing important goes there.
 */
function JoinBanner({ state, host, failed }: { state: LiveShowState; host: string; failed: boolean }) {
  return (
    <div className="mb-[2.5%] rounded-xl bg-white/10 px-3 py-1.5 text-center leading-tight">
      <div className="text-[clamp(0.75rem,1.9vh,1.05rem)] font-bold">
        Play at <span className="text-amber-300">{host}/play</span> · code{" "}
        <span className="font-black tracking-[0.15em] text-amber-300">{state.code}</span>
        {state.allow_tiktok && <span className="font-normal text-white/75"> · or comment A B C D</span>}
      </div>
      {failed && <div className="text-xs text-white/50">Reconnecting…</div>}
    </div>
  );
}

function Lobby({ state, host }: { state: LiveShowState; host: string }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-start pt-[6vh] text-center gap-[3vh]">
      <p className="text-[clamp(1rem,2.6vh,1.5rem)] text-white/80">Join the quiz on your phone</p>
      <div className="rounded-3xl bg-white text-[#1a1442] px-[8%] py-[4vh] shadow-2xl w-[88%]">
        <div className="text-[clamp(0.9rem,2.2vh,1.25rem)] font-bold">{host}/play</div>
        <div className="mt-1 text-[11cqw] font-black tracking-[0.12em] leading-none">{state.code}</div>
      </div>
      {state.allow_tiktok && (
        <p className="text-[clamp(0.95rem,2.4vh,1.35rem)] text-white/80 px-4">
          Or just comment <b className="text-white">A, B, C or D</b> on TikTok when a question is up.
        </p>
      )}
      <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-[clamp(1rem,2.6vh,1.5rem)] font-bold">
        <Users className="w-5 h-5" /> {state.players.toLocaleString()} {state.players === 1 ? "player" : "players"} in
      </div>
      <p className="text-white/60 text-sm">{state.question_count} questions · the faster you answer, the more points</p>
    </div>
  );
}

function TimerBadge({ seconds, total }: { seconds: number; total: number }) {
  const urgent = seconds <= 5;
  const pct = total > 0 ? Math.max(0, Math.min(1, seconds / total)) : 0;
  return (
    <div className="relative w-[clamp(3.5rem,9vh,6rem)] aspect-square shrink-0">
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="3" />
        <circle
          cx="18" cy="18" r="16" fill="none"
          stroke={urgent ? "#f87171" : "#fcd34d"} strokeWidth="3" strokeLinecap="round"
          strokeDasharray={`${pct * 100.5} 100.5`}
          className="transition-[stroke-dasharray] duration-200"
        />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center font-black tabular-nums text-[clamp(1.3rem,3.6vh,2.3rem)] ${urgent ? "text-red-300" : ""}`}>
        {seconds}
      </span>
    </div>
  );
}

function QuestionText({ state }: { state: LiveShowState }) {
  const q = state.question!;
  return (
    <div className="rounded-2xl bg-white text-[#1a1442] p-[4%] shadow-xl">
      <MathText as="div" className="text-[clamp(1.05rem,3vh,1.9rem)] font-extrabold leading-snug">{q.text}</MathText>
      {q.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={q.image} alt="" className="mt-3 max-h-[22vh] mx-auto rounded-lg object-contain" />
      )}
    </div>
  );
}

function OptionTile({ option, dim = false, correct = false, share }: { option: LiveShowOption; dim?: boolean; correct?: boolean; share?: number }) {
  const style = optionStyle(option.letter);
  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${style.bg} px-3 py-[1.6vh] flex items-center gap-3 shadow-lg transition-opacity duration-500 ${
        dim ? "opacity-35" : ""
      } ${correct ? `ring-4 ${style.ring}` : ""}`}
    >
      {share != null && <span className="absolute inset-y-0 left-0 bg-black/20" style={{ width: `${share}%` }} />}
      <span className="relative flex flex-col items-center leading-none shrink-0 w-10">
        <span className="text-[clamp(1.3rem,3.4vh,2.1rem)] font-black">{option.letter}</span>
        <span className="text-xs opacity-80" aria-label={style.label}>{style.shape}</span>
      </span>
      <MathText as="div" className="relative flex-1 min-w-0 text-[clamp(0.95rem,2.4vh,1.45rem)] font-bold leading-tight break-words">
        {option.text}
      </MathText>
      {share != null && <span className="relative font-black tabular-nums text-[clamp(0.9rem,2.2vh,1.3rem)]">{share}%</span>}
      {correct && <Check className="relative w-7 h-7 shrink-0" strokeWidth={4} />}
    </div>
  );
}

function QuestionView({ state, offset, now }: { state: LiveShowState; offset: number; now: number }) {
  const q = state.question;
  if (!q) return null;
  const left = countdownSeconds(msUntil(q.ends_at, offset, now)) ?? 0;
  const timeUp = left <= 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-[2vh]">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0"><QuestionText state={state} /></div>
        <TimerBadge seconds={left} total={q.seconds} />
      </div>
      <div className="min-h-0 flex flex-col gap-[1.4vh]">
        {q.options.map((o) => <OptionTile key={o.id} option={o} />)}
      </div>
      <div className="text-center text-[clamp(0.9rem,2.2vh,1.25rem)] font-bold">
        {timeUp ? (
          <span className="text-amber-300">
            <Timer className="inline w-5 h-5 -mt-1 mr-1" />
            Time&apos;s up!{state.allow_tiktok ? " Counting TikTok answers…" : ""}
          </span>
        ) : (
          <span className="text-white/80">{state.answered.toLocaleString()} answered</span>
        )}
      </div>
    </div>
  );
}

function RevealView({ state, offset, now }: { state: LiveShowState; offset: number; now: number }) {
  const q = state.question;
  const r = state.reveal;
  if (!q || !r) return null;
  const shares = answerShares(r.counts, q.options.map((o) => o.id));
  const nextIn = countdownSeconds(msUntil(state.next_at, offset, now));

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-[2vh]">
      <QuestionText state={state} />
      <div className="min-h-0 flex flex-col gap-[1.4vh]">
        {q.options.map((o) => {
          const correct = r.correct_option_ids.includes(o.id);
          return <OptionTile key={o.id} option={o} correct={correct} dim={!correct} share={shares[o.id]} />;
        })}
      </div>
      <div className="text-center">
        <div className="text-[clamp(1rem,2.6vh,1.5rem)] font-black">
          Answer: <span className="text-amber-300">{r.correct_letters.join(", ")}</span> ·{" "}
          {r.correct_count.toLocaleString()} got it right
        </div>
        {r.explanation && (
          <MathText as="p" className="mt-1 text-white/70 text-[clamp(0.8rem,1.9vh,1.05rem)] line-clamp-3">{r.explanation}</MathText>
        )}
        {nextIn != null && <div className="mt-1 text-xs text-white/50">Next in {nextIn}s</div>}
      </div>
    </div>
  );
}

const MEDAL = ["from-yellow-300 to-amber-500 text-amber-950", "from-gray-100 to-gray-300 text-gray-800", "from-orange-300 to-orange-500 text-orange-950"];

function SourceTag({ source }: { source: LiveShowRow["source"] }) {
  return source === "tiktok" ? (
    <span className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] font-black tracking-wide text-pink-300">TikTok</span>
  ) : null;
}

function Board({ rows, title, offset, now, nextAt }: { rows: LiveShowRow[]; title: string; offset: number; now: number; nextAt: string | null }) {
  const nextIn = countdownSeconds(msUntil(nextAt, offset, now));
  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <h2 className="text-center text-[clamp(1.3rem,3.6vh,2.2rem)] font-black mb-[2vh] flex items-center justify-center gap-2">
        <Trophy className="w-7 h-7 text-amber-300" /> {title}
      </h2>
      {rows.length === 0 ? (
        <p className="flex-1 flex items-center justify-center text-white/70 text-center">No points yet. Next question is yours!</p>
      ) : (
        <ol className="flex flex-col gap-[1.2vh]">
          {rows.map((row) => (
            <li key={row.player_id} className={`flex items-center gap-3 rounded-xl px-3 py-[1.4vh] ${row.rank <= 3 ? "bg-white/15" : "bg-white/5"}`}>
              <span className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center font-black ${row.rank <= 3 ? `bg-gradient-to-b ${MEDAL[row.rank - 1]}` : "bg-white/10"}`}>
                {row.rank}
              </span>
              <span className="truncate font-extrabold text-[clamp(1rem,2.6vh,1.5rem)]">{row.name}</span>
              <SourceTag source={row.source} />
              {row.streak >= 3 && <span className="text-sm" title={`${row.streak} in a row`}>🔥{row.streak}</span>}
              <span className="ml-auto font-black tabular-nums text-[clamp(1rem,2.6vh,1.5rem)]">{row.score.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
      {nextIn != null && <div className="mt-auto pt-2 text-center text-xs text-white/50">Next question in {nextIn}s</div>}
    </div>
  );
}

function Podium({ rows }: { rows: LiveShowRow[] }) {
  const [first, second, third] = rows;
  const rest = rows.slice(3);
  const step = (row: LiveShowRow | undefined, height: string, medal: string) => (
    <div className="flex-1 flex flex-col items-center justify-end min-w-0">
      {row && (
        <>
          <span className="truncate max-w-full font-black text-[clamp(0.9rem,2.3vh,1.35rem)]">{row.name}</span>
          <span className="tabular-nums text-white/80 text-sm">{row.score.toLocaleString()}</span>
        </>
      )}
      <div className={`mt-1 w-full rounded-t-xl bg-gradient-to-b ${medal} flex items-start justify-center pt-2 font-black text-[clamp(1.5rem,4vh,2.5rem)]`} style={{ height }}>
        {row?.rank ?? ""}
      </div>
    </div>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <h2 className="text-center text-[clamp(1.4rem,4vh,2.4rem)] font-black mb-[2vh]">🏆 Winners</h2>
      {rows.length === 0 ? (
        <p className="flex-1 flex items-center justify-center text-white/70">Thanks for watching!</p>
      ) : (
        <>
          <div className="flex items-end gap-2 h-[26vh]">
            {step(second, "55%", MEDAL[1])}
            {step(first, "80%", MEDAL[0])}
            {step(third, "40%", MEDAL[2])}
          </div>
          <ol className="mt-[2vh] flex flex-col gap-[1vh]">
            {rest.map((row) => (
              <li key={row.player_id} className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-[1vh]">
                <span className="w-7 text-center font-black text-white/70">{row.rank}</span>
                <span className="truncate font-semibold">{row.name}</span>
                <SourceTag source={row.source} />
                <span className="ml-auto tabular-nums font-bold">{row.score.toLocaleString()}</span>
              </li>
            ))}
          </ol>
          <p className="mt-auto pt-2 text-center text-white/70 text-sm">Thanks for playing! Ofijan players earned XP for their league.</p>
        </>
      )}
    </div>
  );
}
