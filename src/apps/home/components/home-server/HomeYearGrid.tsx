"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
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
              <h2 className="text-2xl font-bold text-gray-900">
                {userDeptName ? `Explore ${userDeptName} Exams by Year` : "Explore Exams by Year"}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Past papers and model exams available for your department.
              </p>
            </div>
            <div className={`grid gap-4 sm:gap-6 ${hasShortNotes ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"}`}>
              {yearGroups.map(({ year, key, count }) => (
                <Link
                  key={key ?? year}
                  href={`/exams/year/${encodeURIComponent(key ?? year)}`}
                  className="group bg-white rounded-2xl p-5 sm:p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6]"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-4">
                    <CalendarDays className="w-6 h-6 text-[#594fb6]" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{year}</h3>
                  <p className="text-sm text-gray-700 font-semibold mb-1">Ethiopian Exit Exam &amp; Model Exams</p>
                  <p className="text-gray-500 font-medium text-sm">
                    {count} Exam{count !== 1 ? "s" : ""} available
                  </p>
                </Link>
              ))}

              {hasUnclassified && (
                <Link
                  href="/exams/year/unknown"
                  className="group bg-white rounded-2xl p-5 sm:p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6]"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-4">
                    <CalendarDays className="w-6 h-6 text-[#594fb6]" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Other Practice Exams</h3>
                  <p className="text-sm text-gray-700 font-semibold mb-1">Model and practice exams without a verified year</p>
                  <p className="text-gray-500 font-medium text-sm">
                    {unclassifiedCount} Exam{unclassifiedCount !== 1 ? "s" : ""} available
                  </p>
                </Link>
              )}
            </div>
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
