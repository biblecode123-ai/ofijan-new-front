"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";

interface YearGroup {
  year: string;
  count: number;
}

interface YearGroupsResponse {
  years: YearGroup[];
  unclassifiedCount: number;
}

export default function HomeYearGrid() {
  const [yearGroups, setYearGroups] = useState<YearGroup[]>([]);
  const [unclassifiedCount, setUnclassifiedCount] = useState(0);
  const [loading, setLoading] = useState(true);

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

  if (loading) return null;

  const hasYears = yearGroups.length > 0;
  const hasUnclassified = unclassifiedCount > 0;

  if (!hasYears && !hasUnclassified) return null;

  return (
    <div className="mb-16">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Explore Exams by Year</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {yearGroups.map(({ year, count }) => (
          <Link
            key={year}
            href={`/exams/year/${encodeURIComponent(year)}`}
            className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6]"
          >
            <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-4">
              <CalendarDays className="w-7 h-7 text-[#594fb6]" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">{year}</h3>
            <p className="text-sm text-gray-700 font-semibold mb-1">Ethiopian Exit Exam & Model Exams</p>
            <p className="text-gray-500 font-medium">
              {count} Exam{count !== 1 ? "s" : ""} available
            </p>
          </Link>
        ))}

        {hasUnclassified && (
          <Link
            href="/exams/year/unknown"
            className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6]"
          >
            <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-4">
              <CalendarDays className="w-7 h-7 text-[#594fb6]" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Year Not Specified</h3>
            <p className="text-sm text-gray-700 font-semibold mb-1">Ethiopian Exit Exam & Model Exams</p>
            <p className="text-gray-500 font-medium">
              {unclassifiedCount} Exam{unclassifiedCount !== 1 ? "s" : ""} available
            </p>
          </Link>
        )}
      </div>
    </div>
  );
}
