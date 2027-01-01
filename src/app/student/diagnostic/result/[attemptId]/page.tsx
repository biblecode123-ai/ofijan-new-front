"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import DiagnosticDashboard from "@apps/exams/components/DiagnosticDashboard";
import { fetchAPI } from "@shared/lib/apiClient";

export default function DiagnosticResultPage() {
  const params = useParams<{ attemptId: string }>();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchAPI<any>(`/student/exams/attempts/${encodeURIComponent(params.attemptId)}/result`)
      .then((result) => { if (active) setData(result); })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : "Unable to load the result."); });
    return () => { active = false; };
  }, [params.attemptId]);

  const coverage = data?.data?.attempt?.diagnostic_course_coverage ?? data?.attempt?.diagnostic_course_coverage;
  const notTestedCourses = Array.isArray(coverage?.courses)
    ? coverage.courses.filter((course: any) => course.status === "not_tested")
    : [];

  if (error) return <StudentLayout><div className="mx-auto max-w-3xl px-4 py-16 text-center"><p className="text-red-600">{error}</p><Link href="/student/performance" className="mt-4 inline-block text-primary">Open performance</Link></div></StudentLayout>;
  if (!data) return <StudentLayout><div className="flex items-center justify-center gap-3 py-24 text-ink-soft"><Loader2 className="h-5 w-5 animate-spin" /> Loading your diagnostic result…</div></StudentLayout>;
  return (
    <StudentLayout>
      <div>
        <DiagnosticDashboard attemptData={data} backHref="/student/performance" />
        {notTestedCourses.length > 0 && (
          <section className="mx-auto mb-6 max-w-5xl rounded-2xl border border-amber-200 bg-white p-5">
            <h2 className="font-bold text-ink">Courses not assessed yet</h2>
            <p className="mt-1 text-sm text-ink-soft">
              These blueprint courses did not have an eligible approved question. They were not replaced with questions from another course.
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {notTestedCourses.map((course: any) => (
                <li key={course.course_id} className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  {course.course_name}
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="mx-auto mb-10 mt-6 flex max-w-5xl flex-col gap-3 rounded-2xl border border-primary/20 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-ink">Use these insights in your study plan</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Your diagnostic answers now contribute to your existing performance profile. Open Study Coach to review your current plan and next learning tasks.
            </p>
          </div>
          <Link href="/student/study-plan" className="inline-flex shrink-0 items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white">
            Open my study plan
          </Link>
        </section>
      </div>
    </StudentLayout>
  );
}
