"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { tutorialAPI, type TutorialPackageInfo } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  GraduationCap,
  UserPlus,
  ShieldCheck,
  Clock,
  Loader2,
  ArrowRight,
  BookOpen,
  Sparkles,
  HelpCircle,
} from "lucide-react";

interface DeptExam {
  id: number;
  exam_title: string;
  description?: string | null;
  total_questions_count?: number;
  questions_count?: number;
  category?: { name?: string } | null;
}

/**
 * Personalized dashboard section — the student's department is favored:
 * department banner + their department's exams first, then the Tutorial
 * Package card (live plan price from the backend, never hardcoded).
 * Department resolution is server-side; this component never sends one.
 */
export default function StudentDepartmentSection() {
  const { isLoggedIn, user } = useAuth();

  const [pkg, setPkg] = useState<TutorialPackageInfo | null>(null);
  const [exams, setExams] = useState<DeptExam[]>([]);
  const [deptName, setDeptName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    // Package info + department exams load independently — one failing
    // shouldn't blank the other.
    tutorialAPI
      .getPackage()
      .then(setPkg)
      .catch(() => setPkg(null));
    tutorialAPI
      .getDepartmentExams(1, 6)
      .then((r) => {
        setExams(r.exams);
        setDeptName(r.department?.name ?? null);
      })
      .catch(() => {
        setExams([]);
        setDeptName(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      let cancelled = false;
      (async () => {
        // Await first so the setLoading inside load() isn't a direct
        // effect-time setState call.
        await Promise.resolve();
        if (!cancelled) load();
      })();
      return () => {
        cancelled = true;
      };
    }
  }, [isLoggedIn, load]);

  if (!isLoggedIn) return null;

  const hasDepartment = Boolean(user?.department_id);
  const state = pkg?.state ?? "loading";
  const priceFormatted = pkg ? `${Number(pkg.plan.price).toLocaleString()} ${pkg.plan.currency}` : "—";

  return (
    <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-10">
      {loading && !pkg ? (
        <div className="max-w-7xl mx-auto flex items-center justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
        </div>
      ) : (
        <div className="max-w-7xl mx-auto space-y-6">
          {/* ── Department banner ───────────────────────────────── */}
          {hasDepartment && deptName ? (
            <div className="rounded-2xl border border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-purple-100 flex items-center justify-center">
                  <GraduationCap className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-purple-500">Your Department</p>
                  <p className="text-lg font-bold text-slate-900">{deptName}</p>
                </div>
              </div>
              <Link
                href="/tutorial"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:text-purple-800"
              >
                View all department exams <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            !hasDepartment && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center">
                    <UserPlus className="h-6 w-6 text-slate-500" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Personalize Your Dashboard</p>
                    <p className="text-sm text-slate-500">
                      Add your department to see your department&apos;s exams and tutorial resources first.
                    </p>
                  </div>
                </div>
                <Link
                  href="/student/profile?focus=academic"
                  className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700"
                >
                  Complete Profile <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            {/* ── Department exams (favored, take 2/3 width) ──────── */}
            <div className="lg:col-span-2">
              {hasDepartment && (
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-purple-500" />
                      {deptName ? `Your ${deptName} Exams` : "Department Exams"}
                    </h2>
                  </div>

                  {exams.length === 0 ? (
                    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
                      <HelpCircle className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                      <p className="text-sm text-slate-600">
                        No exams published for {deptName ?? "your department"} yet — check back soon.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {exams.map((exam) => (
                        <Link
                          key={exam.id}
                          href={`/exam/${exam.id}`}
                          className="group rounded-2xl border border-slate-200 bg-white shadow-sm p-5 transition-all hover:border-purple-300 hover:shadow-md"
                        >
                          {exam.category?.name && (
                            <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-purple-700">
                              {exam.category.name}
                            </span>
                          )}
                          <h3 className="mt-2 font-semibold text-slate-900 group-hover:text-purple-700 line-clamp-2">
                            {exam.exam_title}
                          </h3>
                          <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                            <HelpCircle className="h-3.5 w-3.5" />
                            {Number(exam.total_questions_count ?? exam.questions_count ?? 0)} questions
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── Tutorial Package card ───────────────────────────── */}
            <div>
              <div className="rounded-2xl border border-purple-200 bg-gradient-to-br from-purple-50 to-indigo-50 p-6 h-full flex flex-col">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-purple-100 flex items-center justify-center">
                    <GraduationCap className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Tutorial Package</h3>
                    <p className="text-xs text-slate-500">Department-focused learning</p>
                  </div>
                </div>

                {state === "active" && pkg?.subscription ? (
                  <div className="mt-4 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-700">
                      <ShieldCheck className="h-3.5 w-3.5" /> Active
                    </span>
                    <p className="mt-3 text-sm text-slate-600">
                      Department: <span className="font-medium">{pkg.department?.name ?? "—"}</span>
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-sm text-slate-600">
                      <Clock className="h-3.5 w-3.5" />
                      Expires:{" "}
                      {pkg.subscription.end_date
                        ? new Date(pkg.subscription.end_date).toLocaleDateString()
                        : "—"}
                    </p>
                    <Link
                      href="/tutorial"
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700"
                    >
                      <BookOpen className="h-4 w-4" /> Continue Tutorial
                    </Link>
                  </div>
                ) : state === "pending" ? (
                  <div className="mt-4 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                      <Clock className="h-3.5 w-3.5" /> Payment Pending
                    </span>
                    <p className="mt-3 text-sm text-slate-600">
                      Your payment is being processed. Please wait for confirmation.
                    </p>
                    <Link
                      href="/tutorial-package"
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:text-purple-800"
                    >
                      View details <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ) : (
                  <div className="mt-4 flex-1">
                    <p className="text-sm text-slate-600">
                      Get access to your department&apos;s tutorial and exam resources.
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-purple-700">{priceFormatted}</p>
                    <Link
                      href="/tutorial-package"
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700"
                    >
                      Get Tutorial Package <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
