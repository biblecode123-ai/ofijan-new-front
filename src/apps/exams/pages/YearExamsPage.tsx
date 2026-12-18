"use client";

import React, { useState, useMemo, useCallback } from "react";
import StudentLayout from "@shared/components/StudentLayout";
import ExamCard from "@shared/components/ExamCard";
import { useAuth } from "@shared/contexts/AuthContext";
import Loader from "@shared/components/Loader";
import { Search, Grid3X3, List, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface YearExam {
  id: string | number;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number | null;
  duration: number | null;
  isPremium: boolean;
  departmentName?: string | null;
  departmentId?: string | number | null;
  academicYear?: string | null;
}

interface PaginatedResponse {
  success: boolean;
  exams: YearExam[];
  total: number;
  pagination: {
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
  department_id?: string | number;
  year?: string;
  message?: string;
}

export default function YearExamsPage({ year }: { year: string }) {
  const { user } = useAuth();
  const [exams, setExams] = useState<YearExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<{
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [accessFilter, setAccessFilter] = useState<"all" | "free" | "premium">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [currentPage, setCurrentPage] = useState(1);

  const isUnknownYear = year === "unknown" || year === "__none__";

  const fetchExams = useCallback(async (page: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/exams/by-year?year=${encodeURIComponent(year)}&page=${page}&per_page=12&access=${accessFilter}`,
        {
          headers: { Accept: "application/json" },
          cache: "no-store",
        },
      );

      if (!res.ok) {
        if (res.status === 401) {
          setError("Please log in to view exams.");
          setLoading(false);
          return;
        }
        if (res.status === 403) {
          setError("You are not authorized to view exams for your department.");
          setLoading(false);
          return;
        }
        throw new Error(`Failed to load exams (HTTP ${res.status})`);
      }

      const data: PaginatedResponse = await res.json();

      if (!data.success) {
        setError(data.message || "Failed to load exams.");
        setLoading(false);
        return;
      }

      setExams(data.exams);
      setPagination(data.pagination);
      setCurrentPage(page);
    } catch (e) {
      console.error("Error fetching exams:", e);
      setError(
        e instanceof Error ? e.message : "Failed to load exams. Please try again later.",
      );
    } finally {
      setLoading(false);
    }
  }, [year, accessFilter]);

  React.useEffect(() => {
    fetchExams(1);
  }, [fetchExams, user]);

  const filteredAndSearched = useMemo(() => {
    if (!searchQuery.trim()) return exams;
    const q = searchQuery.toLowerCase();
    return exams.filter(
      (e) =>
        (e.name || "").toLowerCase().includes(q) ||
        (e.category || "").toLowerCase().includes(q) ||
        (e.departmentName || "").toLowerCase().includes(q),
    );
  }, [exams, searchQuery]);

  const pageTitle = isUnknownYear
    ? "Other Practice Exams"
    : `Exams for ${year}`;

  const pageDescription = isUnknownYear
    ? "Model and practice exams in your department that do not have a verified academic year."
    : `Exit Exam and model exams from ${year} in your department.`;

  if (loading) return <Loader />;
  if (error) return (
    <div className="text-center py-20 text-red-500">{error}</div>
  );

  return (
    <StudentLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/" className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">{pageTitle}</h1>
        </div>

        <p className="text-gray-500 mb-8">{pageDescription}</p>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-8">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exams…"
              className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm"
            />
          </div>
          <div className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm" role="group" aria-label="Filter exams by access">
            {([
              { value: "all", label: "All exams" },
              { value: "free", label: "Free" },
              { value: "premium", label: "Premium" },
            ] as const).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setAccessFilter(option.value)}
                aria-pressed={accessFilter === option.value}
                className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  accessFilter === option.value
                    ? "bg-[#594fb6] text-white"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="flex items-center bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2.5 ${viewMode === "grid" ? "bg-[#594fb6] text-white" : "text-gray-400"}`}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-2.5 ${viewMode === "list" ? "bg-[#594fb6] text-white" : "text-gray-400"}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {filteredAndSearched.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-dashed border-gray-200">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {accessFilter !== "all"
                ? `No ${accessFilter} exams found`
                : isUnknownYear
                  ? "No unconfirmed-year exams"
                  : "No exams found for this year."}
            </h3>
            <p className="text-gray-500 max-w-md mx-auto mb-6">
              {accessFilter !== "all"
                ? `Try another access filter or view all exams for this year.`
                : isUnknownYear
                  ? "Your department has no exams without a confirmed academic year."
                  : "There are no exams available for this academic year in your department."}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#594fb6] text-white rounded-xl font-semibold hover:bg-[#463c9b] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
          </div>
        ) : (
          <>
            <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" : "flex flex-col gap-3"}>
              {filteredAndSearched.map((exam) => (
                <ExamCard key={exam.id} exam={exam as any} />
              ))}
            </div>

            {pagination && pagination.last_page > 1 && (
              <div className="flex flex-col items-center gap-4 mt-12">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => fetchExams(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:border-[#594fb6] hover:text-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5]
                      .filter((p) => p >= 1 && p <= pagination.last_page)
                      .map((pageNum) => (
                        <button
                          key={pageNum}
                          onClick={() => fetchExams(pageNum)}
                          className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                            currentPage === pageNum
                              ? "bg-[#594fb6] text-white shadow-sm shadow-[#594fb6]/20"
                              : "border border-gray-200 bg-white text-gray-500 hover:border-[#594fb6] hover:text-[#594fb6]"
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                  </div>
                  <button
                    onClick={() => fetchExams(Math.min(pagination.last_page, currentPage + 1))}
                    disabled={currentPage === pagination.last_page}
                    className="w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:border-[#594fb6] hover:text-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <span className="w-4 h-4">→</span>
                  </button>
                </div>
                <p className="text-sm text-gray-400">
                  Page <span className="font-semibold text-gray-600">{currentPage}</span> of{" "}
                  <span className="font-semibold text-gray-600">{pagination.last_page}</span>{" "}
                  · {pagination.total} exam{pagination.total !== 1 ? "s" : ""}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </StudentLayout>
  );
}
