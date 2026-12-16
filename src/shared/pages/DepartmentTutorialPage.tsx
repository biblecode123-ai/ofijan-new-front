"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { tutorialAPI } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  GraduationCap,
  Loader2,
  FileText,
  HelpCircle,
  UserPlus,
  ArrowRight,
} from "lucide-react";

interface DeptExam {
  id: number;
  exam_title: string;
  description?: string | null;
  total_questions_count?: number;
  questions_count?: number;
  category?: { name?: string } | null;
  department?: { name?: string } | null;
}

/**
 * Department Tutorial page — the student's department-scoped exam hub.
 * The department is resolved SERVER-SIDE from the authenticated user
 * (never from the URL), so this page can't be pointed at another
 * department's content.
 */
export default function DepartmentTutorialPage() {
  const { isLoggedIn, user } = useAuth();

  const [exams, setExams] = useState<DeptExam[]>([]);
  const [department, setDepartment] = useState<{ id: number; name: string } | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // All setState calls happen after awaits — safe to call from effects.
  const fetchPage = useCallback(async (p: number) => {
    try {
      const res = await tutorialAPI.getDepartmentExams(p, 12);
      setExams(res.exams);
      setDepartment(res.department);
      setTotal(res.total);
      setLastPage(res.lastPage);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load your department exams.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Event-handler wrapper: shows the spinner immediately on manual reloads.
  const load = useCallback(
    (p: number) => {
      setLoading(true);
      fetchPage(p);
    },
    [fetchPage]
  );

  useEffect(() => {
    if (isLoggedIn) fetchPage(page);
  }, [isLoggedIn, page, fetchPage]);

  const hasDepartment = Boolean(user?.department_id);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50">
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
            <GraduationCap className="h-7 w-7 text-purple-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {department ? `Your ${department.name} Exams` : "Your Department Exams"}
            </h1>
            <p className="text-sm text-slate-500">
              Exams for your department, prioritized for your Tutorial Package.
            </p>
          </div>
        </div>

        {/* No department → never guess; prompt for profile completion */}
        {isLoggedIn && !hasDepartment && !loading && (
          <div className="mt-8 rounded-2xl border border-purple-200 bg-white shadow-sm p-8 text-center">
            <UserPlus className="h-10 w-10 mx-auto text-purple-400 mb-3" />
            <h2 className="text-lg font-semibold text-slate-900">Personalize Your Dashboard</h2>
            <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
              Add your department to see your department&apos;s exams and tutorial resources first.
            </p>
            <Link
              href="/student/profile?focus=academic"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700"
            >
              Complete Profile <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Not logged in */}
        {!isLoggedIn && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">Log in to see your department exams</h2>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              This page lists the exams for the department on your profile, with each exam&apos;s question count. The
              department comes from your account, so the list is only shown after you log in.
            </p>
            <Link
              href={`/login?redirect=${encodeURIComponent("/tutorial")}`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white hover:bg-purple-700"
            >
              Log in <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-8 rounded-2xl border border-red-200 bg-white p-6 text-center">
            <p className="text-red-600 text-sm">{error}</p>
            <button
              onClick={() => load(page)}
              className="mt-3 rounded-xl bg-purple-600 px-5 py-2 text-sm font-semibold text-white hover:bg-purple-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading (guests never load anything here) */}
        {isLoggedIn && loading && (
          <div className="mt-8 flex items-center justify-center py-12">
            <Loader2 className="h-7 w-7 animate-spin text-purple-500" />
          </div>
        )}

        {/* Empty (department set) */}
        {!loading && !error && hasDepartment && exams.length === 0 && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm p-10 text-center">
            <FileText className="h-10 w-10 mx-auto text-slate-300 mb-3" />
            <p className="font-medium text-slate-900">
              No exams available for {department?.name ?? "your department"} yet
            </p>
            <p className="text-sm text-slate-500 mt-1">
              New department exams appear here automatically as they&apos;re published.
            </p>
          </div>
        )}

        {/* Exam grid */}
        {!loading && exams.length > 0 && (
          <>
            <p className="mt-6 text-sm text-slate-500">
              {total} exam{total === 1 ? "" : "s"} in {department?.name ?? "your department"}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {exams.map((exam) => (
                <Link
                  key={exam.id}
                  href={`/exam/${exam.id}`}
                  className="group rounded-2xl border border-slate-200 bg-white shadow-sm p-5 transition-all hover:border-purple-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900 group-hover:text-purple-700 line-clamp-2">
                      {exam.exam_title}
                    </h3>
                    {exam.category?.name && (
                      <span className="shrink-0 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-purple-700">
                        {exam.category.name}
                      </span>
                    )}
                  </div>
                  {exam.description && (
                    <p className="mt-2 text-sm text-slate-500 line-clamp-2">{exam.description}</p>
                  )}
                  <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <HelpCircle className="h-3.5 w-3.5" />
                      {Number(exam.total_questions_count ?? exam.questions_count ?? 0)} questions
                    </span>
                    {exam.department?.name && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <GraduationCap className="h-3.5 w-3.5" />
                        {exam.department.name}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {lastPage > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium disabled:opacity-40 hover:bg-slate-50"
                >
                  Previous
                </button>
                <span className="text-sm text-slate-600">
                  Page {page} of {lastPage}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                  disabled={page >= lastPage}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium disabled:opacity-40 hover:bg-slate-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
