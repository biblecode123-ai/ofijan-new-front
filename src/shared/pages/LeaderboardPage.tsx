"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Flame, Minus } from "lucide-react";
import { quizEngineApi } from "../lib/apiClient";
import BoardPager from "../components/BoardPager";
import type { QuizEngineLeaguesResponse, QuizEngineMeProfile } from "../lib/apiTypes";
import {
  PERIOD_LABEL,
  climbShare,
  fromLeague,
  fromOverall,
  initials,
  ladder,
  medalFor,
  meIsListed,
  pageOfRank,
  type StandingRow,
  type Standings,
  type StandingsPeriod,
} from "../lib/standings";

interface LeaderboardPageProps {
  useStudentLayout?: boolean;
}

type Scope = "overall" | number;

const PERIODS: StandingsPeriod[] = ["daily", "weekly", "monthly", "all_time"];
const PAGE_SIZE = 20;

const MEDAL_EDGE: Record<"gold" | "silver" | "bronze", string> = {
  gold: "bg-[#F0B429]",
  silver: "bg-[#A7A3C2]",
  bronze: "bg-[#C07A3A]",
};

const fmt = (n: number) => n.toLocaleString();

/**
 * Standings: where the student stands on the overall XP board or one of
 * their leagues, who they can pass next, and the full table. Every number
 * comes from the server; an empty board says so.
 */
export default function LeaderboardPage({ useStudentLayout = false }: LeaderboardPageProps) {
  const [leagues, setLeagues] = useState<QuizEngineLeaguesResponse | null>(null);
  const [profile, setProfile] = useState<QuizEngineMeProfile | null>(null);
  const [scope, setScope] = useState<Scope>("overall");
  const [period, setPeriod] = useState<StandingsPeriod>("weekly");
  const [page, setPage] = useState(1);
  /** The table: the page being looked at. */
  const [standings, setStandings] = useState<Standings | null>(null);
  /** The standing panel: the page that holds the student's own row. */
  const [panel, setPanel] = useState<Standings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const runRef = useRef(0);

  useEffect(() => {
    quizEngineApi
      .leagues()
      .then((d) => setLeagues(d as QuizEngineLeaguesResponse))
      .catch(() => setLeagues(null));
    quizEngineApi
      .me()
      .then((res) => setProfile(((res as { data?: QuizEngineMeProfile })?.data ?? res) as QuizEngineMeProfile))
      .catch(() => setProfile(null));
  }, []);

  const fetchBoard = useCallback(
    async (p: number): Promise<Standings> =>
      scope === "overall"
        ? fromOverall(await quizEngineApi.overallBoard(period, PAGE_SIZE, p))
        : fromLeague(
            ((await quizEngineApi.leaderboard({ league_id: scope, period, page: p, per_page: PAGE_SIZE })) as { data?: unknown })?.data,
          ),
    [scope, period],
  );

  const load = useCallback(async () => {
    const run = ++runRef.current;
    setLoading(true);
    setError(null);
    try {
      const next = await fetchBoard(page);
      if (run !== runRef.current) return;
      setStandings(next);
      // Page 1 (a new board or period) also decides the standing panel: if
      // the student's row is further down, load the page that holds it so
      // "who to pass next" uses the right neighbours.
      if (page === 1) {
        const mine = next.me && !meIsListed(next) ? await fetchBoard(pageOfRank(next.me.rank, PAGE_SIZE)) : next;
        if (run === runRef.current) setPanel(mine);
      }
    } catch (e) {
      if (run === runRef.current) setError(e instanceof Error ? e.message : "The standings didn't load.");
    } finally {
      if (run === runRef.current) setLoading(false);
    }
  }, [fetchBoard, page]);

  const pickScope = (s: Scope) => {
    setScope(s);
    setPage(1);
  };
  const pickPeriod = (p: StandingsPeriod) => {
    setPeriod(p);
    setPage(1);
  };

  useEffect(() => {
    void load();
  }, [load]);

  // Joined leagues first, then the rest by tier.
  const scopes = useMemo(() => {
    const joined = new Set(leagues?.my_memberships ?? []);
    const list = [...(leagues?.leagues ?? [])].sort(
      (a, b) => Number(joined.has(b.id)) - Number(joined.has(a.id)) || (a.tier_order ?? 0) - (b.tier_order ?? 0),
    );
    return list.map((l) => ({ id: l.id, name: l.name, icon: l.icon, joined: joined.has(l.id) }));
  }, [leagues]);

  const scopeName = scope === "overall" ? "Overall" : scopes.find((s) => s.id === scope)?.name ?? "League";

  const content = (
    <main className={useStudentLayout ? "py-6" : "flex-1 py-10 min-h-screen bg-mist"}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-[2.25rem] sm:text-[2.75rem] font-extrabold leading-[0.95] tracking-[-0.03em] text-ink">
              Standings
            </h1>
            <p className="mt-3 max-w-[52ch] text-[0.95rem] leading-relaxed text-ink-soft">
              XP from every quiz you finish. Today, week and month boards start fresh each period; all-time never does.
            </p>
          </div>
          <PeriodSwitch value={period} onChange={pickPeriod} />
        </header>

        <nav aria-label="Board" className="mt-6 -mx-4 px-4 overflow-x-auto">
          <div className="flex w-max gap-2 pb-1">
            <ScopeChip active={scope === "overall"} onClick={() => pickScope("overall")}>
              Overall
            </ScopeChip>
            {scopes.map((s) => (
              <ScopeChip key={s.id} active={scope === s.id} onClick={() => pickScope(s.id)} joined={s.joined}>
                {s.icon && <span aria-hidden>{s.icon}</span>}
                {s.name}
              </ScopeChip>
            ))}
          </div>
        </nav>

        <StandingPanel
          standings={panel}
          loading={loading && !panel}
          period={period}
          scopeName={scopeName}
          profile={profile}
        />

        <section className="mt-10" aria-labelledby="table-title">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 id="table-title" className="font-display text-xl font-bold tracking-[-0.01em] text-ink">
              {scopeName}, {PERIOD_LABEL[period].toLowerCase()}
            </h2>
            {standings && standings.players > 0 && (
              <span className="text-sm tabular-nums text-ink-soft">
                {fmt(standings.players)} {standings.players === 1 ? "player" : "players"}
              </span>
            )}
          </div>

          {error ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4 text-sm">
              <span className="text-ink">The standings didn&apos;t load. Check your connection.</span>
              <button
                type="button"
                onClick={() => void load()}
                className="rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Try again
              </button>
            </div>
          ) : loading && !standings ? (
            <TableSkeleton />
          ) : standings && standings.rows.length > 0 ? (
            <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={loading}>
              <StandingsTable standings={standings} showMovement={scope !== "overall"} />
              <BoardPager page={standings.page} lastPage={standings.lastPage} onPage={setPage} busy={loading} />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
              <p className="font-display text-lg font-bold text-ink">No one has XP here yet.</p>
              <p className="mt-1 text-sm text-ink-soft">Finish a quiz and you&apos;ll start this board in first place.</p>
              <Link
                href="/quiz-hub"
                className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Find a quiz
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );

  return useStudentLayout ? content : <div className="min-h-screen flex flex-col bg-mist">{content}</div>;
}

function PeriodSwitch({ value, onChange }: { value: StandingsPeriod; onChange: (p: StandingsPeriod) => void }) {
  return (
    <div role="group" aria-label="Period" className="inline-flex self-start rounded-xl border border-line bg-white p-1 md:self-auto">
      {PERIODS.map((p) => (
        <button
          key={p}
          type="button"
          aria-pressed={value === p}
          onClick={() => onChange(p)}
          className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary ${
            value === p ? "bg-ink text-white" : "text-ink-soft hover:text-ink"
          }`}
        >
          {PERIOD_LABEL[p]}
        </button>
      ))}
    </div>
  );
}

function ScopeChip({
  active,
  joined,
  onClick,
  children,
}: {
  active: boolean;
  joined?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        active ? "border-primary bg-primary text-white" : "border-line bg-white text-ink hover:border-primary/50"
      }`}
    >
      {children}
      {joined && (
        <span
          className={`ml-0.5 h-1.5 w-1.5 rounded-full ${active ? "bg-white" : "bg-primary"}`}
          aria-label="You're a member"
          title="You're a member"
        />
      )}
    </button>
  );
}

/** The signature element: your place, who you can pass next, and your streak. */
function StandingPanel({
  standings,
  loading,
  period,
  scopeName,
  profile,
}: {
  standings: Standings | null;
  loading: boolean;
  period: StandingsPeriod;
  scopeName: string;
  profile: QuizEngineMeProfile | null;
}) {
  const me = standings?.me ?? null;
  const l = standings ? ladder(standings) : null;
  const share = me && l ? climbShare(l, me.xp) : 0;
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setFilled(true));
    return () => cancelAnimationFrame(t);
  }, []);

  return (
    <section
      aria-label="Your standing"
      className="mt-6 grid gap-8 rounded-[22px] bg-arena p-6 text-white sm:p-8 md:grid-cols-[minmax(0,auto)_minmax(0,1fr)] lg:grid-cols-[minmax(0,auto)_minmax(0,1fr)_minmax(0,15rem)]"
    >
      {/* Rank */}
      <div className="min-w-[11rem]">
        <p className="text-sm text-arena-soft">
          Your place, {scopeName.toLowerCase() === "overall" ? "overall" : scopeName}, {PERIOD_LABEL[period].toLowerCase()}
        </p>
        {loading ? (
          <div className="mt-3 h-[4.5rem] w-32 animate-pulse rounded-lg bg-arena-raised motion-reduce:animate-none" />
        ) : me ? (
          <>
            <p className="mt-1 font-display font-extrabold leading-none tracking-[-0.04em] tabular-nums">
              <span className="text-[4.75rem] sm:text-[5.5rem]">{fmt(me.rank)}</span>
              <span className="ml-2 text-xl font-semibold tracking-normal text-arena-soft">of {fmt(standings!.players)}</span>
            </p>
            <p className="mt-2 text-[0.95rem] text-arena-soft">
              <span className="font-semibold text-white tabular-nums">{fmt(me.xp)} XP</span> from {fmt(me.quizzes)}{" "}
              {me.quizzes === 1 ? "quiz" : "quizzes"}
            </p>
            {me.movement != null && me.movement !== 0 && (
              <p className={`mt-2 inline-flex items-center gap-1 text-sm font-semibold ${me.movement > 0 ? "text-emerald-300" : "text-rose-300"}`}>
                {me.movement > 0 ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                {me.movement > 0 ? "Up" : "Down"} {Math.abs(me.movement)} {Math.abs(me.movement) === 1 ? "place" : "places"}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-[-0.02em]">Not on this board yet</p>
            <p className="mt-2 max-w-[28ch] text-[0.95rem] text-arena-soft">Finish a quiz to get a place here.</p>
            <Link
              href="/quiz-hub"
              className="mt-4 inline-flex rounded-xl bg-gold px-4 py-2.5 text-sm font-bold text-ink hover:bg-[#F5C451] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              Find a quiz
            </Link>
          </>
        )}
      </div>

      {/* Ladder: who to pass next */}
      <div className="min-w-0 md:border-l md:border-arena-raised md:pl-8">
        {me && l ? (
          <>
            <p className="font-display text-lg font-bold leading-snug">
              {l.above ? (
                <>
                  <span className="text-gold tabular-nums">{fmt(l.gapToPass!)} XP</span> to pass {l.above.name}
                </>
              ) : me.rank > 1 ? (
                `${fmt(me.rank - 1)} ${me.rank - 1 === 1 ? "student is" : "students are"} ahead of you.`
              ) : (
                "Nobody above you. Keep the lead."
              )}
            </p>
            <ol className="mt-4 space-y-1.5" aria-label="Around you">
              {l.above && <LadderRow rank={l.above.rank} name={l.above.name} xp={l.above.xp} />}
              <li className="relative overflow-hidden rounded-xl bg-arena-raised px-3 py-2.5">
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-arena-deep" />
                <span
                  aria-hidden
                  className="absolute bottom-0 left-0 h-[3px] bg-gold transition-[width] duration-700 ease-out motion-reduce:transition-none"
                  style={{ width: `${filled ? share : 0}%` }}
                />
                <span className="relative flex items-center gap-3 text-sm">
                  <span className="w-8 text-right font-bold tabular-nums">{me.rank}</span>
                  <span className="font-bold">You</span>
                  <span className="ml-auto font-bold tabular-nums">{fmt(me.xp)}</span>
                </span>
              </li>
              {l.below && <LadderRow rank={l.below.rank} name={l.below.name} xp={l.below.xp} />}
            </ol>
            {l.below && l.lead != null && (
              <p className="mt-3 text-sm text-arena-soft">
                {l.below.name} is {fmt(l.lead)} XP behind you.
              </p>
            )}
          </>
        ) : (
          !loading && (
            <p className="max-w-[40ch] text-[0.95rem] leading-relaxed text-arena-soft">
              Once you&apos;re on the board, this shows who is just above you and how much XP it takes to pass them.
            </p>
          )
        )}
      </div>

      {/* Streak and league */}
      <div className="grid content-start gap-5 md:col-span-2 md:grid-cols-2 lg:col-span-1 lg:grid-cols-1 lg:border-l lg:border-arena-raised lg:pl-8">
        <div>
          <p className="flex items-center gap-1.5 text-sm text-arena-soft">
            <Flame className="h-4 w-4 text-gold" aria-hidden /> Streak
          </p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">
            {profile?.streak?.current_streak ?? 0} {profile?.streak?.current_streak === 1 ? "day" : "days"}
          </p>
          <p className="mt-0.5 text-sm text-arena-soft">
            {profile?.streak?.is_at_risk
              ? "Play a quiz today to keep it."
              : `Best: ${profile?.streak?.longest_streak ?? 0} days`}
          </p>
        </div>
        <div>
          <p className="text-sm text-arena-soft">League</p>
          <p className="mt-1 truncate font-display text-2xl font-bold">
            {profile?.my_league?.name ?? "None yet"}
          </p>
          <p className="mt-0.5 text-sm text-arena-soft">
            {profile?.next_league && profile.xp_to_next_league != null
              ? `${fmt(profile.xp_to_next_league)} XP to ${profile.next_league.name}`
              : `${fmt(profile?.lifetime_xp ?? 0)} XP in total`}
          </p>
        </div>
      </div>
    </section>
  );
}

function LadderRow({ rank, name, xp }: { rank: number; name: string; xp: number }) {
  return (
    <li className="flex items-center gap-3 px-3 py-1.5 text-sm text-arena-soft">
      <span className="w-8 text-right tabular-nums">{rank}</span>
      <span className="truncate">{name}</span>
      <span className="ml-auto tabular-nums">{fmt(xp)}</span>
    </li>
  );
}

function Movement({ value }: { value: number | null }) {
  if (value == null) return <span className="text-xs text-ink-soft">New</span>;
  if (value === 0) return <Minus className="ml-auto h-4 w-4 text-line" aria-label="No change" />;
  const up = value > 0;
  return (
    <span className={`inline-flex items-center justify-end gap-0.5 text-sm font-semibold tabular-nums ${up ? "text-emerald-700" : "text-rose-700"}`}>
      {up ? <ArrowUp className="h-3.5 w-3.5" aria-hidden /> : <ArrowDown className="h-3.5 w-3.5" aria-hidden />}
      <span className="sr-only">{up ? "Up" : "Down"}</span>
      {Math.abs(value)}
    </span>
  );
}

function Row({ row, showMovement }: { row: StandingRow; showMovement: boolean }) {
  const medal = medalFor(row.rank);
  return (
    <tr className={row.isMe ? "bg-primary/[0.06]" : "hover:bg-mist/70"}>
      <td className="relative w-16 py-3 pl-5 pr-2">
        {(medal || row.isMe) && (
          <span aria-hidden className={`absolute inset-y-2 left-0 w-1 rounded-r ${row.isMe ? "bg-primary" : MEDAL_EDGE[medal!]}`} />
        )}
        <span className={`font-display text-base tabular-nums ${medal ? "font-extrabold text-ink" : "font-semibold text-ink-soft"}`}>
          {row.rank}
        </span>
      </td>
      <td className="max-w-0 py-3 pr-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold ${
              row.isMe ? "bg-primary text-white" : "bg-mist text-ink-soft"
            }`}
          >
            {initials(row.name)}
          </span>
          <span className="truncate font-semibold text-ink">{row.name}</span>
          {row.isMe && <span className="shrink-0 rounded-md bg-primary px-1.5 py-0.5 text-[11px] font-bold text-white">You</span>}
        </div>
      </td>
      <td className="hidden py-3 pr-4 text-right tabular-nums text-ink-soft sm:table-cell">{fmt(row.quizzes)}</td>
      <td className="py-3 pr-5 text-right font-display text-base font-bold tabular-nums text-ink">{fmt(row.xp)}</td>
      {showMovement && (
        <td className="w-16 py-3 pr-5 text-right">
          <Movement value={row.movement} />
        </td>
      )}
    </tr>
  );
}

function StandingsTable({ standings, showMovement }: { standings: Standings; showMovement: boolean }) {
  const pinned = standings.me && !meIsListed(standings) ? standings.me : null;
  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-white">
      <table className="w-full table-fixed text-sm">
        <caption className="sr-only">Standings, ranked by XP</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs font-semibold text-ink-soft">
            <th scope="col" className="w-16 py-3 pl-5 pr-2 font-semibold">Pos</th>
            <th scope="col" className="py-3 pr-3 font-semibold">Player</th>
            <th scope="col" className="hidden w-24 py-3 pr-4 text-right font-semibold sm:table-cell">Quizzes</th>
            <th scope="col" className="w-24 py-3 pr-5 text-right font-semibold">XP</th>
            {showMovement && <th scope="col" className="w-16 py-3 pr-5 text-right font-semibold">Move</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {standings.rows.map((row) => (
            <Row key={row.userId} row={row} showMovement={showMovement} />
          ))}
          {pinned && (
            <>
              <tr aria-hidden>
                <td colSpan={showMovement ? 5 : 4} className="py-1 text-center text-ink-soft/60">⋯</td>
              </tr>
              <Row
                row={{ rank: pinned.rank, userId: -1, name: "You", xp: pinned.xp, quizzes: pinned.quizzes, movement: pinned.movement, isMe: true }}
                showMovement={showMovement}
              />
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-white" aria-busy="true" aria-label="Loading standings">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-3.5 last:border-0">
          <span className="h-4 w-6 rounded bg-mist" />
          <span className="h-9 w-9 rounded-full bg-mist" />
          <span className="h-4 rounded bg-mist" style={{ width: `${30 + ((i * 17) % 35)}%` }} />
          <span className="ml-auto h-4 w-14 rounded bg-mist" />
        </div>
      ))}
    </div>
  );
}
