"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Lock, Trophy, XCircle } from "lucide-react";
import LazyMathText from "@shared/components/LazyMathText";
import { useAuth } from "@shared/contexts/AuthContext";
import { liveShowApi } from "@shared/lib/apiClient";
import { countdownSeconds, msUntil, optionStyle, phaseKey, type LiveShowMe } from "@shared/lib/liveShow";
import { ordinal } from "@shared/lib/quizLeague";
import { useLiveShowState } from "@shared/components/live/useLiveShowState";

/**
 * The phone side of a live quiz show: big coloured answer buttons while a
 * question is open, then right or wrong, points and place. Needs an Ofijan
 * account, so the points count toward the player's XP and league.
 */
export default function PlayClient({ code }: { code: string }) {
  const router = useRouter();
  const { isLoading: authLoading, isLoggedIn } = useAuth();
  const { state, offset, now, notFound, refresh } = useLiveShowState(code, { pauseWhenHidden: true });
  const [me, setMe] = useState<LiveShowMe | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) router.replace(`/login?redirect=${encodeURIComponent(`/play/${code}`)}`);
  }, [authLoading, isLoggedIn, code, router]);

  // Join once signed in.
  useEffect(() => {
    if (!isLoggedIn) return;
    liveShowApi
      .join(code)
      .then((res) => setMe(res.data))
      .catch((e: { status?: number; message?: string }) => {
        if (e?.status === 409) setJoinError("This live quiz has ended.");
        else if (e?.status === 404) setJoinError("No live quiz has this code.");
        else setJoinError(e?.message || "Could not join. Try again.");
      });
  }, [code, isLoggedIn]);

  // Fresh score, place and answer result whenever the show moves on.
  const key = phaseKey(state);
  const loadMe = useCallback(() => {
    if (!isLoggedIn) return;
    liveShowApi.me(code).then((res) => setMe(res.data)).catch(() => {});
  }, [code, isLoggedIn]);
  useEffect(() => {
    if (!key) return;
    setNotice(null);
    setPicked(null);
    loadMe();
  }, [key, loadMe]);

  const question = state?.question ?? null;
  const myAnswer = me?.answer && question && me.answer.question_id === question.id ? me.answer : null;
  const left = question ? countdownSeconds(msUntil(question.ends_at, offset, now)) ?? 0 : 0;
  const pct = question && question.seconds > 0 ? Math.max(0, Math.min(100, (left / question.seconds) * 100)) : 0;

  const answer = async (optionId: number) => {
    if (!question || sending || myAnswer) return;
    setPicked(optionId);
    setSending(true);
    try {
      const res = await liveShowApi.answer(code, question.id, optionId);
      setMe(res.data);
      if (!res.success && res.reason === "already_answered") setNotice("You already answered this one.");
    } catch (e) {
      const err = e as { status?: number; data?: { reason?: string; data?: LiveShowMe } };
      if (err?.data?.data) setMe(err.data.data);
      setPicked(null);
      setNotice(err?.data?.reason === "closed" ? "Too late — time was up." : "That didn't go through. Tap again.");
      refresh();
    } finally {
      setSending(false);
    }
  };

  const shell = (children: React.ReactNode) => (
    <div className="fixed inset-0 z-[60] bg-gradient-to-b from-[#2a1f6b] via-[#1a1442] to-[#0f0b24] text-white flex flex-col">
      <div className="mx-auto w-full max-w-md flex-1 flex flex-col p-4">{children}</div>
    </div>
  );

  if (notFound || joinError) {
    return shell(
      <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg text-white/90">{joinError ?? "No live quiz has this code."}</p>
        <Link href="/play" className="rounded-xl bg-white text-[#1a1442] font-bold px-5 py-3">Enter another code</Link>
      </div>
    );
  }

  if (!state || authLoading || !isLoggedIn || !me) {
    return shell(
      <div className="flex-1 flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-white/70" /></div>
    );
  }

  const header = (
    <div className="flex items-center gap-2 text-sm">
      <span className="font-black tracking-widest text-amber-300">{state.code}</span>
      <span className="text-white/60 truncate">{state.quiz.title}</span>
      <span className="ml-auto font-bold tabular-nums">{(me.score ?? 0).toLocaleString()} pts</span>
    </div>
  );

  // Lobby
  if (state.status === "lobby") {
    return shell(
      <>
        {header}
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
          <CheckCircle2 className="w-14 h-14 text-emerald-300" />
          <h1 className="text-2xl font-black">You&apos;re in, {me.name}!</h1>
          <p className="text-white/80">Watch the stream. The first question is coming.</p>
          <p className="text-white/60 text-sm">{state.players} {state.players === 1 ? "player" : "players"} so far</p>
        </div>
      </>
    );
  }

  // Question open
  if (state.status === "question" && question) {
    const locked = myAnswer || sending;
    const lockedOption = question.options.find((o) => o.id === (myAnswer?.option_id ?? picked));
    return shell(
      <>
        {header}
        <div className="mt-3 h-2 rounded-full bg-white/15 overflow-hidden">
          <div className={`h-full ${left <= 5 ? "bg-red-400" : "bg-amber-300"} transition-[width] duration-200`} style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-3 rounded-2xl bg-white text-[#1a1442] p-4">
          <div className="text-xs font-bold text-[#1a1442]/60 mb-1">
            Question {state.question_index + 1} of {state.question_count} · {left}s
          </div>
          <LazyMathText as="div" className="text-lg font-extrabold leading-snug">{question.text}</LazyMathText>
        </div>
        {locked && lockedOption ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
            <div className={`w-24 h-24 rounded-3xl ${optionStyle(lockedOption.letter).bg} flex flex-col items-center justify-center shadow-xl`}>
              <span className="text-4xl font-black">{lockedOption.letter}</span>
              <span className="text-sm">{optionStyle(lockedOption.letter).shape}</span>
            </div>
            <p className="text-xl font-black flex items-center gap-2"><Lock className="w-5 h-5" /> Answer locked in</p>
            <p className="text-white/70">Watch the stream for the answer.</p>
          </div>
        ) : left <= 0 ? (
          <div className="flex-1 flex items-center justify-center text-xl font-black text-amber-300">Time&apos;s up!</div>
        ) : (
          <div className={`flex-1 grid gap-3 mt-3 ${question.options.length > 2 ? "grid-cols-2" : "grid-cols-1"}`}>
            {question.options.map((o) => {
              const style = optionStyle(o.letter);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => answer(o.id)}
                  disabled={!!locked}
                  className={`${style.bg} rounded-2xl p-3 flex flex-col items-center justify-center gap-1 text-center shadow-lg active:scale-95 transition-transform disabled:opacity-60 min-h-[96px]`}
                  aria-label={`Answer ${o.letter}`}
                >
                  <span className="text-3xl font-black leading-none">{o.letter}</span>
                  <span className="text-xs opacity-80">{style.shape}</span>
                  <LazyMathText as="span" className="text-sm font-bold leading-tight break-words line-clamp-3">{o.text}</LazyMathText>
                </button>
              );
            })}
          </div>
        )}
        {notice && <p className="mt-3 text-center text-amber-200 text-sm">{notice}</p>}
      </>
    );
  }

  // Reveal, board and final results
  const result = myAnswer?.is_correct;
  const correctLetters = state.reveal?.correct_letters.join(", ");
  return shell(
    <>
      {header}
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
        {state.status === "reveal" && (
          myAnswer ? (
            result ? (
              <>
                <CheckCircle2 className="w-20 h-20 text-emerald-300" />
                <h1 className="text-3xl font-black">Correct!</h1>
                <p className="text-2xl font-black text-amber-300">+{(myAnswer.points ?? 0).toLocaleString()}</p>
                {(me.answer_streak ?? 0) >= 2 && <p className="text-lg">🔥 {me.answer_streak} in a row</p>}
              </>
            ) : (
              <>
                <XCircle className="w-20 h-20 text-red-300" />
                <h1 className="text-3xl font-black">Not this time</h1>
                {correctLetters && <p className="text-white/80">The answer was {correctLetters}.</p>}
              </>
            )
          ) : (
            <>
              <h1 className="text-2xl font-black">No answer</h1>
              {correctLetters && <p className="text-white/80">The answer was {correctLetters}. Be quicker next time!</p>}
            </>
          )
        )}
        {state.status === "leaderboard" && (
          <>
            <Trophy className="w-16 h-16 text-amber-300" />
            <h1 className="text-2xl font-black">You&apos;re {me.rank ? ordinal(me.rank) : "on the board"}</h1>
            <p className="text-white/80">{(me.score ?? 0).toLocaleString()} points · get ready for the next question</p>
          </>
        )}
        {state.status === "ended" && (
          <>
            <Trophy className="w-20 h-20 text-amber-300" />
            <h1 className="text-3xl font-black">{me.rank ? `You finished ${ordinal(me.rank)}` : "Thanks for playing!"}</h1>
            <p className="text-white/80">
              {(me.score ?? 0).toLocaleString()} points · {me.correct_count ?? 0} of {state.question_count} right
            </p>
            <p className="text-white/60 text-sm">Your correct answers earn XP for your profile and league.</p>
            <div className="flex gap-2 mt-2">
              {state.league && (
                <Link href={`/leagues/${state.league.id}`} className="rounded-xl bg-white text-[#1a1442] font-bold px-4 py-2.5">
                  League board
                </Link>
              )}
              <Link href="/quiz-hub" className="rounded-xl bg-white/15 font-bold px-4 py-2.5">More quizzes</Link>
            </div>
          </>
        )}
      </div>
    </>
  );
}
