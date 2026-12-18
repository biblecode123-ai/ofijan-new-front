"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import HomeStudyShortNotesSection from "../HomeStudyShortNotesSection";
import { useAuth } from "@shared/contexts/AuthContext";
import { curriculumApi } from "@shared/lib/curriculumApi";
import type { ShortNoteDetail } from "@shared/lib/apiClient";

interface YearGroup {
  /** Canonical display label (e.g. "2015 E.C."). */
  year: string;
  /** Stable numeric grouping key (e.g. "2015") — preferred for links. */
  key?: string;
  count: number;
}

interface YearGroupsResponse {
  years: YearGroup[];
  unclassifiedCount: number;
}

export default function HomeYearGrid() {
  const { user, isLoggedIn } = useAuth();
  const isPremium = isLoggedIn && (user?.is_premium === true || user?.is_tutorial === true);
  const userDeptId = user?.department_id ?? user?.department?.id;
  const userDeptName = user?.department?.name;

  const [yearGroups, setYearGroups] = useState<YearGroup[]>([]);
  const [unclassifiedCount, setUnclassifiedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [shortNotes, setShortNotes] = useState<ShortNoteDetail[]>([]);
  const [hasShortNotes, setHasShortNotes] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function fetchYearGroups() {
      try {
        setLoading(true);
        const res = await fetch("/api/exams/year-groups", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!res.ok) return;
        const data: YearGroupsResponse = await res.json();
        if (cancelled) return;
        setYearGroups(data.years || []);
        setUnclassifiedCount(data.unclassifiedCount || 0);
      } catch {
        /* keep empty state on error */
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchYearGroups();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch short notes only for premium student with assigned department
  useEffect(() => {
    let cancelled = false;
    if (!isPremium || !userDeptId) {
      setShortNotes([]);
      setHasShortNotes(false);
      return;
    }

    async function loadNotes() {
      try {
        const res = await curriculumApi.listShortNotes({
          department_id: userDeptId,
          per_page: 5,
        });
        if (cancelled) return;
        const list = res.data || [];
        setShortNotes(list);
        setHasShortNotes(list.length > 0);
      } catch {
        if (!cancelled) {
          setShortNotes([]);
          setHasShortNotes(false);
        }
      }
    }
    loadNotes();
    return () => {
      cancelled = true;
    };
  }, [isPremium, userDeptId]);

  if (loading) return null;

  const hasYears = yearGroups.length > 0;
  const hasUnclassified = unclassifiedCount > 0;

  if (!hasYears && !hasUnclassified) {
    if (hasShortNotes) {
      return (
        <div className="mb-16">
          <HomeStudyShortNotesSection notes={shortNotes} departmentName={userDeptName} />
        </div>
      );
    }
    return null;
  }

  return (
    <div className="mb-16">
      <div className={hasShortNotes ? "grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch" : "w-full"}>
        {/* Left Column: Explore Exams by Year */}
        <div className={hasShortNotes ? "lg:col-span-8 flex flex-col justify-between" : "w-full"}>
          <div>
            <div className="mb-6">
              <div aria-hidden="true" className="mb-4 h-1 w-12 bg-gold" />
              <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {userDeptName ? `Explore ${userDeptName} Exams by Year` : "Explore Exams by Year"}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-ink-soft">
                Past papers and model exams available for your department.
              </p>
            </div>

            <ul
              className={`grid gap-4 sm:gap-5 ${hasShortNotes ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"}`}
            >
              {yearGroups.map(({ year, key, count }) => (
                <li key={key ?? year} className="h-full">
                  <Link
                    href={`/exams/year/${encodeURIComponent(key ?? year)}`}
                    className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white p-5 pl-6 transition-all duration-200 hover:border-primary hover:shadow-[0_18px_38px_-22px_rgba(89,79,182,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1.5 bg-primary transition-colors duration-200 group-hover:bg-gold"
                    />
                    <span className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-4xl font-bold leading-none tracking-tight text-ink tabular-nums transition-colors group-hover:text-primary">
                        {year}
                      </h3>
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-mist text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </span>
                    <span className="mt-5 block text-sm font-semibold leading-snug text-ink">
                      Ethiopian Exit Exam &amp; Model Exams
                    </span>
                    <span className="mt-3 inline-flex w-fit items-center rounded-full bg-gold/15 px-2.5 py-1 text-[11px] font-bold text-gold-deep tabular-nums">
                      {count} Exam{count !== 1 ? "s" : ""} available
                    </span>
                  </Link>
                </li>
              ))}

              {hasUnclassified && (
                <li className="h-full">
                  <Link
                    href="/exams/year/unknown"
                    className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-dashed border-primary/35 bg-mist p-5 pl-6 transition-all duration-200 hover:border-primary hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-white text-primary transition-colors duration-200 group-hover:border-primary group-hover:bg-primary group-hover:text-white"
                      >
                        <CalendarDays className="h-5 w-5" />
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </span>
                    <h3 className="font-display mt-4 text-xl font-bold leading-tight text-ink transition-colors group-hover:text-primary">
                      Other Practice Exams
                    </h3>
                    <span className="mt-1.5 block text-sm leading-snug text-ink-soft">
                      Model and practice exams without a verified year
                    </span>
                    <span className="mt-3 inline-flex w-fit items-center rounded-full border border-primary/20 bg-white px-2.5 py-1 text-[11px] font-bold text-primary tabular-nums">
                      {unclassifiedCount} Exam{unclassifiedCount !== 1 ? "s" : ""} available
                    </span>
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Right Column: Study Short Notes (Only for premium student with department notes) */}
        {hasShortNotes && (
          <div className="lg:col-span-4 flex flex-col">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 hidden lg:block">&nbsp;</h2>
            <div className="flex-1">
              <HomeStudyShortNotesSection notes={shortNotes} departmentName={userDeptName} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
