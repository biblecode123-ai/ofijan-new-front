"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

/** Previous / Page n of m / Next for leaderboards. Hidden when there is one page. */
export default function BoardPager({
  page,
  lastPage,
  onPage,
  busy = false,
  tone = "light",
}: {
  page: number;
  lastPage: number;
  onPage: (page: number) => void;
  busy?: boolean;
  tone?: "light" | "plain";
}) {
  if (lastPage <= 1) return null;
  const btn =
    "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-mist disabled:cursor-not-allowed disabled:text-ink-soft/50 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
  return (
    <nav
      aria-label="Leaderboard pages"
      className={`flex items-center justify-between gap-3 ${tone === "light" ? "px-2 py-2" : "pt-3"}`}
    >
      <button type="button" className={btn} onClick={() => onPage(page - 1)} disabled={busy || page <= 1}>
        <ChevronLeft className="h-4 w-4" aria-hidden /> Previous
      </button>
      <span className="text-sm tabular-nums text-ink-soft" aria-live="polite">
        Page {page} of {lastPage}
      </span>
      <button type="button" className={btn} onClick={() => onPage(page + 1)} disabled={busy || page >= lastPage}>
        Next <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}
