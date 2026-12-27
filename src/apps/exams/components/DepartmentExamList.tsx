"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { EXAM_ACCESS_LABEL, type ExamAccess } from "@shared/lib/examAccess";

export interface DepartmentExamRow {
  id: string;
  title: string;
  questions: number | null;
  /** Year key ("2016") when the exam belongs to an exit exam year. */
  year: string | null;
  access: ExamAccess;
}

const FIRST_ROWS = 12;
/** Below this many exams, filters are more work than reading the list. */
const FILTER_FROM = 8;

const BADGE_COLORS: Record<ExamAccess, string> = {
  free: "bg-[#dff3ea] text-[#0b5a43]",
  premium: "bg-[#ffedbd] text-[#6b4800]",
  password: "bg-mist text-ink ring-1 ring-line",
};

export function AccessBadge({ access, solid = false }: { access: ExamAccess; solid?: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-3 py-0.5 text-[0.95rem] font-bold ${
        solid && access === "free" ? "bg-[#0b6b4f] text-white" : BADGE_COLORS[access]
      }`}
    >
      {EXAM_ACCESS_LABEL[access]}
    </span>
  );
}

/**
 * Every exam of one department. All rows are in the server HTML; filters and
 * "Show all" only hide them, so search engines always see every link.
 */
export default function DepartmentExamList({ exams }: { exams: DepartmentExamRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(false);

  const years = useMemo(
    () => [...new Set(exams.flatMap((e) => (e.year ? [e.year] : [])))].sort((a, b) => Number(b) - Number(a)),
    [exams],
  );
  const hasBoth = exams.some((e) => e.access === "free") && exams.some((e) => e.access !== "free");
  const showFilters = exams.length >= FILTER_FROM;
  const filters = [
    { key: "all", label: "All" },
    ...(hasBoth ? [{ key: "free", label: "Free" }] : []),
    ...(years.length > 1 ? years.map((y) => ({ key: y, label: `${y} E.C.` })) : []),
  ];

  const q = query.trim().toLowerCase();
  const matches = exams.filter(
    (e) =>
      (filter === "all" || (filter === "free" ? e.access === "free" : e.year === filter)) && (!q || e.title.toLowerCase().includes(q)),
  );
  const filtering = filter !== "all" || q !== "";
  const visible = new Set((expanded || filtering ? matches : matches.slice(0, FIRST_ROWS)).map((e) => e.id));

  return (
    <div>
      {showFilters && (
        <div className="mt-4 space-y-3">
          <div className="relative max-w-xl">
            <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search these exams"
              placeholder="Search these exams"
              className="h-13 w-full rounded-xl border border-[#8f87cf] bg-white pl-12 pr-4 text-lg text-ink placeholder:text-ink-soft focus-visible:outline-3 focus-visible:outline-gold"
            />
          </div>
          {filters.length > 1 && (
            <div role="group" aria-label="Filter exams" className="flex flex-wrap gap-2">
              {filters.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                  className={`min-h-11 cursor-pointer rounded-full border px-4 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                    filter === key
                      ? "border-primary bg-primary text-white"
                      : "border-line bg-white text-ink hover:border-primary"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <ul className="mt-4 lg:grid lg:grid-cols-2 lg:gap-x-12">
        {exams.map((exam) => (
          <li key={exam.id} hidden={!visible.has(exam.id)} className="border-t border-line">
            <Link
              href={`/exam/${exam.id}`}
              className="group flex min-h-20 items-center justify-between gap-4 py-3 focus-visible:outline-3 focus-visible:outline-gold"
            >
              <span className="min-w-0">
                <span className="block text-lg font-bold leading-snug group-hover:text-primary">{exam.title}</span>
                {exam.questions !== null && (
                  <span className="block text-ink-soft">
                    {exam.questions.toLocaleString("en-US")} {exam.questions === 1 ? "question" : "questions"}
                  </span>
                )}
              </span>
              <AccessBadge access={exam.access} />
            </Link>
          </li>
        ))}
      </ul>

      <p role="status" className={matches.length === 0 ? "py-4 text-lg text-ink-soft" : "sr-only"}>
        {matches.length === 0
          ? "No exam matches. Try another word or year."
          : filtering
            ? `${matches.length} exams shown`
            : ""}
      </p>
      {!filtering && !expanded && exams.length > FIRST_ROWS && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-4 min-h-13 w-full cursor-pointer rounded-xl border-2 border-primary px-6 text-lg font-bold text-primary hover:bg-mist focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold sm:w-auto"
        >
          Show all {exams.length} exams
        </button>
      )}
    </div>
  );
}
