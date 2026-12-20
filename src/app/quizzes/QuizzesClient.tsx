"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Flame, History as HistoryIcon,
  Loader2, Lock, LogIn, Play, RotateCcw, TrendingUp, Trophy, UserPlus,
} from "lucide-react";
import {
  quizAttemptStatusFrom, quizEngineApi, quizExamIdFor, quizResultHref, quizStartInGamingMode,
} from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import { formatCountdown, useAvailabilityCountdown } from "@shared/hooks/useQuizEngine";
import { formatQuizTime } from "@shared/lib/quizData";
import {
  featuredQuiz, groupQuizzes, leagueProgress, quizMinutes, quizState, secondsUntilOpen, windowElapsed,
} from "@shared/lib/quizSchedule";
import type { QuizEngineMeProfile, QuizEngineQuiz } from "@shared/lib/apiTypes";

type Attempt = ReturnType<typeof quizAttemptStatusFrom>;
type Meta = { current_page: number; last_page: number };

const LOGIN_HREF = `/login?redirect=${encodeURIComponent("/quizzes")}`;
const REGISTER_HREF = `/register?redirect=${encodeURIComponent("/quizzes")}`;
/** Reload the list when the tab comes back after this long, so states stay true. */
const STALE_AFTER_MS = 60_000;
/** Closed quizzes shown before "Show all". */
const CLOSED_PREVIEW = 3;
const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * /quizzes: what a student can play now, what opens next, and where they
 * stand. The featured quiz shows its window as a bar from opening to
 * closing time; everything else is a plain schedule list. All states and
 * times come from the backend (availability, server-anchored countdowns);
 * quizzes are played through the standard exam flow in gaming mode.
 */
export default function QuizzesClient({
  initialQuizzes = null,
  initialMeta = null,
}: {
  /** The public list as the server fetched it, so quiz titles are in the first HTML. */
  initialQuizzes?: QuizEngineQuiz[] | null;
  initialMeta?: Meta | null;
} = {}) {
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<QuizEngineQuiz[]>(() => initialQuizzes ?? []);
  const [meta, setMeta] = useState<Meta | null>(initialMeta);
  const [profile, setProfile] = useState<QuizEngineMeProfile | null>(null);
  const [loading, setLoading] = useState(!initialQuizzes);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const loadedAt = useRef(0);

  const loadQuizzes = useCallback(async (page = 1, quiet = false) => {
    if (page === 1) setLoading(!quiet);
    else setLoadingMore(true);
    setError(null);
    try {
      // The backend scopes, filters and paginates the list; signed-in
      // students get their own attempt state on each quiz.
      const res = await quizEngineApi.list({ page });
      const data = Array.isArray(res?.data) ? res.data : [];
      setMeta(res?.meta ?? null);
      setQuizzes((prev) => (page === 1 ? data : [...prev, ...data.filter((q) => !prev.some((p) => p.id === q.id))]));
      if (page === 1) loadedAt.current = Date.now();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Quizzes could not be loaded.");
      // A failed background refresh keeps the list already on screen.
      if (page === 1 && !quiet) setQuizzes([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    if (!isLoggedIn) {
      setProfile(null);
      return;
    }
    try {
      const res = await quizEngineApi.me();
      const data = (res as { data?: QuizEngineMeProfile })?.data ?? (res as unknown as QuizEngineMeProfile);
      setProfile(data && typeof data === "object" && "lifetime_xp" in data ? data : null);
    } catch {
      setProfile(null);
    }
  }, [isLoggedIn]);

  // Wait until sign-in state is known, then load once with the right credentials.
  useEffect(() => {
    if (authLoading) return;
    void loadQuizzes(1, quizzes.length > 0);
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isLoggedIn]);

  // Coming back to the tab after a while refreshes quietly, so a quiz that
  // opened or closed meanwhile shows its real state (replaces the old
  // Refresh button).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible" || authLoading) return;
      if (Date.now() - loadedAt.current < STALE_AFTER_MS) return;
      void loadQuizzes(1, true);
      void loadProfile();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [authLoading, loadQuizzes, loadProfile]);

  const startQuiz = async (quiz: QuizEngineQuiz) => {
    setStartError(null);
    if (!isLoggedIn) {
      router.push(LOGIN_HREF);
      return;
    }
    setStarting(quiz.id);
    const res = await quizStartInGamingMode(quiz.id);
    if (res.ok) {
      router.push(`/student/exam/${quizExamIdFor(quiz.id)}/gaming`);
      return;
    }
    if (res.code === "DEPARTMENT_REQUIRED") {
      // Same place the test and study pages send students to pick one.
      router.push("/student/profile?focus=academic");
      return;
    }
    if (res.code === "QUIZ_ALREADY_COMPLETED") {
      const attempt = quizAttemptStatusFrom(quiz.my_attempt);
      if (attempt) {
        router.push(quizResultHref(attempt.id));
        return;
      }
      setStartError("You already finished this quiz.");
    } else if (res.code === "INSUFFICIENT_ENTITLEMENT") {
      setStartError("This quiz isn't included in your current plan.");
    } else {
      setStartError(res.message);
    }
    setStarting(null);
  };

  const groups = useMemo(() => groupQuizzes(quizzes), [quizzes]);
  const featured = featuredQuiz(groups);
  const openRest = groups.open.filter((q) => q !== featured);
  const upcomingRest = groups.upcoming.filter((q) => q !== featured);
  const guest = !authLoading && !isLoggedIn;

  const rowProps = (quiz: QuizEngineQuiz): RowProps => ({
    quiz,
    attempt: quizAttemptStatusFrom(quiz.my_attempt),
    guest,
    authLoading,
    starting: starting === quiz.id,
    onStart: () => void startQuiz(quiz),
  });

  return (
    <main className="min-h-screen bg-mist">
      <Header guest={guest} profile={profile} />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-8">
          {startError && (
            <div role="alert" className="px-4 py-3 bg-destructive/5 border border-destructive/20 text-destructive text-sm rounded-xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" /> {startError}
            </div>
          )}

          {loading ? (
            <FeaturedSkeleton />
          ) : error && quizzes.length === 0 ? (
            <LoadError onRetry={() => void loadQuizzes()} />
          ) : featured ? (
            <FeaturedQuiz {...rowProps(featured)} />
          ) : (
            <NothingOpen hadQuizzes={groups.closed.length > 0} />
          )}

          {!loading && openRest.length > 0 && (
            <ScheduleSection title="Also open now" quizzes={openRest} rowProps={rowProps} />
          )}
          {!loading && upcomingRest.length > 0 && (
            <ScheduleSection title="Coming up" quizzes={upcomingRest} rowProps={rowProps} />
          )}
          {!loading && groups.closed.length > 0 && (
            <ClosedSection quizzes={groups.closed} rowProps={rowProps} />
          )}

          {meta && meta.current_page < meta.last_page && (
            <div className="text-center">
              <button
                onClick={() => void loadQuizzes(meta.current_page + 1)}
                disabled={loadingMore}
                className={`inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-line text-ink text-sm font-semibold rounded-xl hover:border-primary/40 hover:text-primary disabled:opacity-60 transition-colors ${FOCUS_RING}`}
              >
                {loadingMore ? <><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Loading</> : "Load more quizzes"}
              </button>
            </div>
          )}
        </div>

        <aside className="space-y-5" aria-label="Your progress">
          {isLoggedIn ? <ProgressPanel profile={profile} /> : <HowItWorks />}
          {isLoggedIn && (
            <nav aria-label="Your quizzes" className="bg-white rounded-2xl border border-line divide-y divide-line">
              <SideLink href="/quizzes/history" icon={<HistoryIcon className="w-4 h-4" />} label="Quiz history" />
              <SideLink href="/quizzes/performance" icon={<TrendingUp className="w-4 h-4" />} label="Performance" />
              <SideLink href="/leaderboard" icon={<Trophy className="w-4 h-4" />} label="Leaderboard" />
            </nav>
          )}
        </aside>
      </div>
    </main>
  );
}

/* ─── Header ─────────────────────────────────────────────────────────── */

function Header({ guest, profile }: { guest: boolean; profile: QuizEngineMeProfile | null }) {
  return (
    <section className="relative overflow-hidden bg-primary text-white">
      <div
        className="absolute inset-0 opacity-[0.10]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
        aria-hidden="true"
      />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-11 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            Timed quizzes for Exit Exam and NGAT practice
          </h1>
          <p className="mt-3 text-white/80 leading-relaxed">
            Each quiz is open for a set time. Finish it while it&apos;s open to earn XP, keep your daily streak going and move up the leagues.
          </p>
        </div>

        {guest ? (
          <div className="flex flex-wrap gap-3">
            <Link
              href={REGISTER_HREF}
              className="inline-flex items-center gap-2 px-5 py-3 bg-white text-primary font-bold rounded-xl hover:bg-white/90 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" /> Create an account
            </Link>
            <Link
              href={LOGIN_HREF}
              className="inline-flex items-center gap-2 px-5 py-3 border border-white/40 text-white font-bold rounded-xl hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" /> Log in
            </Link>
          </div>
        ) : profile ? (
          <dl className="grid grid-cols-3 gap-px bg-white/15 rounded-xl overflow-hidden text-center lg:min-w-[340px]">
            <HeaderFigure label="Day streak" value={String(profile.streak?.current_streak ?? 0)} />
            <HeaderFigure label="XP today" value={`+${profile.xp_earned_today ?? 0}`} />
            <HeaderFigure label="Total XP" value={String(profile.lifetime_xp ?? 0)} />
          </dl>
        ) : null}
      </div>
    </section>
  );
}

function HeaderFigure({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-primary-dark/60 px-4 py-3 flex flex-col-reverse">
      <dt className="text-xs text-white/75 mt-0.5">{label}</dt>
      <dd className="font-display text-2xl font-bold tabular-nums">{value}</dd>
    </div>
  );
}

/* ─── Featured quiz ──────────────────────────────────────────────────── */

interface RowProps {
  quiz: QuizEngineQuiz;
  attempt: Attempt;
  guest: boolean;
  authLoading: boolean;
  starting: boolean;
  onStart: () => void;
}

function FeaturedQuiz(props: RowProps) {
  const { quiz } = props;
  const remaining = useAvailabilityCountdown(quiz.remaining_availability ?? null);
  const untilOpen = useAvailabilityCountdown(quiz.availability === "upcoming" ? secondsUntilOpen(quiz) : null);
  const state = quizState(quiz, remaining);
  const minutes = quizMinutes(quiz);
  const opens = formatQuizTime(quiz.starts_at);
  const closes = formatQuizTime(quiz.expires_at);
  const elapsed = state === "open" ? windowElapsed(quiz, remaining) : state === "upcoming" ? 0 : 1;
  const status =
    state === "open"
      ? remaining !== null ? `Closes in ${formatCountdown(remaining)}` : "Open any time"
      : state === "upcoming"
        ? untilOpen !== null ? `Opens in ${formatCountdown(untilOpen)}` : opens ? `Opens ${opens}` : "Opens soon"
        : "Closed";

  return (
    <section aria-labelledby="featured-quiz-title">
      <h2 className="text-sm font-semibold text-ink-soft mb-3">
        {state === "upcoming" ? "Next quiz" : state === "open" ? "Open now" : "Just closed"}
      </h2>
      <article className="bg-white rounded-2xl border border-line overflow-hidden">
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-5">
          <div className="min-w-0">
            <h3 id="featured-quiz-title" className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight">
              <Link href={`/quizzes/${quiz.id}`} className={`hover:text-primary transition-colors rounded ${FOCUS_RING}`}>
                {quiz.title}
              </Link>
            </h3>
            {quiz.description && <p className="mt-2 text-ink-soft line-clamp-3 max-w-prose">{quiz.description}</p>}
            <QuizFacts quiz={quiz} minutes={minutes} />
          </div>
          <div className="flex-shrink-0 sm:pt-1">
            <QuizAction {...props} state={state} size="lg" />
          </div>
        </div>
        <WindowBar elapsed={elapsed} opens={opens} closes={closes} status={status} open={state === "open"} />
      </article>
    </section>
  );
}

/**
 * The quiz window from opening to closing time (Addis Ababa time), filled
 * up to now, with a gold marker at now while the quiz is open.
 */
function WindowBar({ elapsed, opens, closes, status, open }: {
  elapsed: number | null;
  opens: string | null;
  closes: string | null;
  status: string;
  open: boolean;
}) {
  const pct = elapsed === null || (!opens && !closes) ? null : Math.round(elapsed * 1000) / 10;
  const marker = open && pct !== null && pct > 0 && pct < 100;
  return (
    <div className="border-t border-line bg-mist/60 px-6 sm:px-8 py-5">
      <p className="font-display text-lg font-bold text-ink tabular-nums">{status}</p>
      {pct !== null && (
        <div className="relative mt-3 h-2 rounded-full bg-line" aria-hidden="true">
          <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${pct}%` }} />
          {marker && (
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-gold ring-4 ring-white"
              style={{ left: `${pct}%` }}
            />
          )}
        </div>
      )}
      {(opens || closes) && (
        <div className="mt-2 flex justify-between gap-4 text-xs text-ink-soft">
          <span>{opens ? `Opens ${opens}` : ""}</span>
          <span className="text-right">{closes ? `Closes ${closes}` : "No closing time"}</span>
        </div>
      )}
      {(opens || closes) && <p className="mt-1 text-xs text-ink-soft">Times are Addis Ababa time.</p>}
    </div>
  );
}

function QuizFacts({ quiz, minutes }: { quiz: QuizEngineQuiz; minutes: number | null }) {
  const facts: string[] = [];
  if (quiz.total_questions > 0) facts.push(`${quiz.total_questions} question${quiz.total_questions === 1 ? "" : "s"}`);
  if (minutes) facts.push(`${minutes} minute${minutes === 1 ? "" : "s"} to finish`);
  if (facts.length === 0 && !quiz.league?.name) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      {facts.map((fact) => (
        <span key={fact} className="px-2.5 py-1 rounded-lg bg-mist text-ink font-medium">{fact}</span>
      ))}
      {quiz.league?.name && (
        <span className="px-2.5 py-1 rounded-lg bg-gold/15 text-gold-deep font-semibold">{quiz.league.name} league</span>
      )}
    </div>
  );
}

/* ─── Actions ────────────────────────────────────────────────────────── */

function QuizAction({ quiz, attempt, state, guest, authLoading, starting, onStart, size }: RowProps & {
  state: ReturnType<typeof quizState>;
  size: "lg" | "sm";
}) {
  const base = `${size === "lg"
    ? "px-6 py-3 rounded-xl font-bold text-base gap-2"
    : "px-4 py-2 rounded-lg font-semibold text-sm gap-1.5"} inline-flex items-center justify-center transition-colors whitespace-nowrap ${FOCUS_RING}`;
  const icon = size === "lg" ? "w-5 h-5" : "w-4 h-4";
  const primary = `${base} bg-primary text-white hover:bg-primary-dark`;
  const quiet = `${base} bg-mist text-ink-soft cursor-not-allowed`;

  // Keep the space while sign-in state loads, so nothing jumps.
  if (authLoading) return <span className={`${quiet} invisible`} aria-hidden="true">Start quiz</span>;

  if (attempt?.status === "completed") {
    return (
      <Link href={quizResultHref(attempt.id)} className={`${base} bg-emerald-600 text-white hover:bg-emerald-700`}>
        <CheckCircle2 className={icon} aria-hidden="true" /> See your result
      </Link>
    );
  }
  if (state === "closed") {
    return <span className={quiet}><Lock className={icon} aria-hidden="true" /> Closed</span>;
  }
  if (state === "upcoming") {
    // The server refuses a start before the opening time.
    return <span className={quiet}><Lock className={icon} aria-hidden="true" /> Not open yet</span>;
  }
  if (guest) {
    return (
      <Link href={LOGIN_HREF} className={primary}>
        <LogIn className={icon} aria-hidden="true" /> Log in to play
      </Link>
    );
  }
  if (attempt) {
    return (
      <Link href={`/student/exam/${quizExamIdFor(quiz.id)}/gaming`} className={`${base} bg-gold text-ink hover:bg-gold-deep hover:text-white`}>
        <RotateCcw className={icon} aria-hidden="true" /> Continue quiz
      </Link>
    );
  }
  return (
    <button onClick={onStart} disabled={starting} className={`${primary} disabled:opacity-70`}>
      {starting
        ? <><Loader2 className={`${icon} animate-spin`} aria-hidden="true" /> Starting</>
        : <><Play className={icon} aria-hidden="true" /> Start quiz</>}
    </button>
  );
}

/* ─── Schedule lists ─────────────────────────────────────────────────── */

function ScheduleSection({ title, quizzes, rowProps }: {
  title: string;
  quizzes: QuizEngineQuiz[];
  rowProps: (quiz: QuizEngineQuiz) => RowProps;
}) {
  return (
    <section aria-label={title}>
      <h2 className="text-sm font-semibold text-ink-soft mb-3">{title}</h2>
      <ul className="bg-white rounded-2xl border border-line divide-y divide-line">
        {quizzes.map((quiz) => <ScheduleRow key={quiz.id} {...rowProps(quiz)} />)}
      </ul>
    </section>
  );
}

function ClosedSection({ quizzes, rowProps }: { quizzes: QuizEngineQuiz[]; rowProps: (quiz: QuizEngineQuiz) => RowProps }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? quizzes : quizzes.slice(0, CLOSED_PREVIEW);
  return (
    <section aria-label="Recently closed">
      <h2 className="text-sm font-semibold text-ink-soft mb-3">Recently closed</h2>
      <ul className="bg-white/70 rounded-2xl border border-line divide-y divide-line">
        {shown.map((quiz) => <ScheduleRow key={quiz.id} {...rowProps(quiz)} />)}
      </ul>
      {quizzes.length > CLOSED_PREVIEW && (
        <button
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className={`mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark rounded ${FOCUS_RING}`}
        >
          {showAll ? "Show fewer" : `Show all ${quizzes.length} closed quizzes`}
          <ChevronDown className={`w-4 h-4 motion-safe:transition-transform ${showAll ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

function ScheduleRow(props: RowProps) {
  const { quiz } = props;
  const remaining = useAvailabilityCountdown(quiz.remaining_availability ?? null);
  const state = quizState(quiz, remaining);
  const minutes = quizMinutes(quiz);
  const when =
    state === "open"
      ? remaining !== null ? `Closes in ${formatCountdown(remaining)}` : "Open any time"
      : state === "upcoming"
        ? `Opens ${formatQuizTime(quiz.starts_at) ?? "soon"}`
        : `Closed ${formatQuizTime(quiz.expires_at) ?? ""}`.trim();
  const facts = [
    quiz.total_questions > 0 ? `${quiz.total_questions} question${quiz.total_questions === 1 ? "" : "s"}` : null,
    minutes ? `${minutes} min` : null,
    quiz.league?.name ? `${quiz.league.name} league` : null,
  ].filter(Boolean).join(", ");

  return (
    <li className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
      <div className="min-w-0 flex-1">
        <Link href={`/quizzes/${quiz.id}`} className={`font-semibold text-ink hover:text-primary transition-colors rounded ${FOCUS_RING}`}>
          {quiz.title}
        </Link>
        <p className="mt-0.5 text-sm text-ink-soft">
          <span className={state === "open" ? "text-primary font-semibold tabular-nums" : ""}>{when}</span>
          {facts && <span>. {facts}</span>}
        </p>
      </div>
      <QuizAction {...props} state={state} size="sm" />
    </li>
  );
}

/* ─── Empty, error and loading ───────────────────────────────────────── */

function NothingOpen({ hadQuizzes }: { hadQuizzes: boolean }) {
  return (
    <section aria-labelledby="nothing-open-title" className="bg-white rounded-2xl border border-line p-6 sm:p-8">
      <h2 id="nothing-open-title" className="font-display text-2xl font-bold text-ink">No quiz is open right now</h2>
      <p className="mt-2 text-ink-soft max-w-prose">
        {hadQuizzes
          ? "The last quizzes have closed and the next one isn't scheduled yet."
          : "The next quiz isn't scheduled yet."}{" "}
        Check this page again later. Meanwhile, the full practice exams are open any time.
      </p>
      <div className="mt-5 grid sm:grid-cols-2 gap-3">
        <PracticeLink href="/exams/exit-exam" title="Exit Exam practice" body="Exams by department, with explanations" />
        <PracticeLink href="/exams/gat" title="NGAT practice" body="Practice exams for the national GAT" />
      </div>
    </section>
  );
}

function PracticeLink({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link
      href={href}
      className={`group flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3.5 hover:border-primary/40 transition-colors ${FOCUS_RING}`}
    >
      <span>
        <span className="block font-semibold text-ink group-hover:text-primary transition-colors">{title}</span>
        <span className="block text-sm text-ink-soft">{body}</span>
      </span>
      <ChevronRight className="w-4 h-4 text-ink-soft group-hover:text-primary flex-shrink-0" aria-hidden="true" />
    </Link>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <section role="alert" className="bg-white rounded-2xl border border-line p-6 sm:p-8">
      <h2 className="font-display text-xl font-bold text-ink">Quizzes didn&apos;t load</h2>
      <p className="mt-2 text-ink-soft">Check your internet connection, then try again.</p>
      <button
        onClick={onRetry}
        className={`mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-colors ${FOCUS_RING}`}
      >
        Try again
      </button>
    </section>
  );
}

function FeaturedSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-line overflow-hidden motion-safe:animate-pulse" aria-busy="true" aria-label="Loading quizzes">
      <div className="p-6 sm:p-8">
        <div className="h-7 w-2/3 bg-mist rounded mb-3" />
        <div className="h-4 w-1/2 bg-mist rounded mb-5" />
        <div className="flex gap-2"><div className="h-7 w-28 bg-mist rounded-lg" /><div className="h-7 w-36 bg-mist rounded-lg" /></div>
      </div>
      <div className="border-t border-line px-6 sm:px-8 py-5">
        <div className="h-5 w-40 bg-mist rounded mb-3" />
        <div className="h-2 w-full bg-mist rounded-full" />
      </div>
    </div>
  );
}

/* ─── Side panels ────────────────────────────────────────────────────── */

function ProgressPanel({ profile }: { profile: QuizEngineMeProfile | null }) {
  if (!profile) {
    return (
      <div className="bg-white rounded-2xl border border-line p-5">
        <h2 className="font-semibold text-ink">Your league</h2>
        <p className="mt-1 text-sm text-ink-soft">Your XP, streak and league show here once you finish a quiz.</p>
        <Link href="/leagues" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark">
          See the leagues <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }
  const progress = leagueProgress(profile);
  const streak = profile.streak;
  return (
    <div className="bg-white rounded-2xl border border-line divide-y divide-line">
      <div className="p-5">
        <h2 className="text-sm font-semibold text-ink-soft">Your league</h2>
        <p className="mt-1 font-display text-2xl font-bold text-ink">{profile.my_league?.name ?? "Not ranked yet"}</p>
        {progress ? (
          <>
            <div className="mt-3 h-2 rounded-full bg-line" aria-hidden="true">
              <div className="h-full rounded-full bg-gold" style={{ width: `${Math.round(progress.fraction * 100)}%` }} />
            </div>
            <p className="mt-2 text-sm text-ink-soft">
              <span className="font-semibold text-ink tabular-nums">{progress.xpToNext} XP</span> to {progress.next}
            </p>
          </>
        ) : profile.my_league ? (
          <p className="mt-1 text-sm text-ink-soft">You&apos;re in the top league.</p>
        ) : null}
        <Link href="/leagues" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark">
          See all leagues <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
      {streak && (
        <div className="p-5 flex gap-3">
          <Flame className={`w-5 h-5 flex-shrink-0 mt-0.5 ${streak.current_streak > 0 ? "text-orange-500" : "text-line"}`} aria-hidden="true" />
          <div>
            <h2 className="font-semibold text-ink">
              {streak.current_streak > 0 ? `${streak.current_streak}-day streak` : "No streak yet"}
            </h2>
            <p className="mt-0.5 text-sm text-ink-soft">
              {streak.is_at_risk
                ? "Finish a quiz today to keep it."
                : streak.longest_streak > 0
                  ? `Your best is ${streak.longest_streak} days.`
                  : "Finish a quiz to start one."}
            </p>
            {streak.next_milestone && (
              <p className="mt-1 text-sm text-ink-soft">
                Day {streak.next_milestone.day} adds <span className="font-semibold text-gold-deep">+{streak.next_milestone.bonus_xp} XP</span>.
              </p>
            )}
            {(streak.freezes_available ?? 0) > 0 && (
              <p className="mt-1 text-sm text-ink-soft">
                🧊 {streak.freezes_available} streak freeze{streak.freezes_available === 1 ? "" : "s"} saved: each one covers a day you miss.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function HowItWorks() {
  const steps = [
    { title: "Create an account", body: "Your XP, streak and league are saved to your account." },
    { title: "Play while a quiz is open", body: "Each quiz has an opening and closing time, shown in Addis Ababa time." },
    { title: "Earn XP and move up", body: "Finished quizzes add XP to your total and keep your daily streak going." },
  ];
  return (
    <div className="bg-white rounded-2xl border border-line p-5">
      <h2 className="font-semibold text-ink">How quizzes work</h2>
      <ol className="mt-4 space-y-4">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold text-ink text-sm">{step.title}</p>
              <p className="text-sm text-ink-soft">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link href="/leagues" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark">
        See the leagues <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

function SideLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-5 py-3.5 text-sm font-semibold text-ink hover:text-primary transition-colors first:rounded-t-2xl last:rounded-b-2xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
    >
      <span className="text-ink-soft" aria-hidden="true">{icon}</span>
      <span className="flex-1">{label}</span>
      <ChevronRight className="w-4 h-4 text-ink-soft" aria-hidden="true" />
    </Link>
  );
}
