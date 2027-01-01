"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import DiagnosticDashboard from "@apps/exams/components/DiagnosticDashboard";
import { fetchAPI } from "@shared/lib/apiClient";
import { studyPlanApi } from "@features/study-plan/studyPlanApi";
import type { StudyPlan } from "@shared/lib/apiTypes";

export default function DiagnosticResultPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [planChecked, setPlanChecked] = useState(false);
  const [updatingPlan, setUpdatingPlan] = useState(false);
  const [planError, setPlanError] = useState("");

  useEffect(() => {
    let active = true;
    fetchAPI<any>(`/student/exams/attempts/${encodeURIComponent(params.attemptId)}/result`)
      .then((result) => { if (active) setData(result); })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : "Unable to load the result."); });
    studyPlanApi.getCurrentStudyPlan()
      .then((result) => { if (active) setPlan(result.plan?.status === "active" ? result.plan : null); })
      .catch(() => { if (active) setPlan(null); })
      .finally(() => { if (active) setPlanChecked(true); });
    return () => { active = false; };
  }, [params.attemptId]);

  const coverage = data?.data?.attempt?.diagnostic_course_coverage ?? data?.attempt?.diagnostic_course_coverage;
  const notTestedCourses = Array.isArray(coverage?.courses)
    ? coverage.courses.filter((course: any) => course.status === "not_tested")
    : [];

  if (error) return <StudentLayout><div className="mx-auto max-w-3xl px-4 py-16 text-center"><p className="text-red-600">{error}</p><Link href="/student/performance" className="mt-4 inline-block text-primary">Open performance</Link></div></StudentLayout>;
  if (!data) return <StudentLayout><div className="flex items-center justify-center gap-3 py-24 text-ink-soft"><Loader2 className="h-5 w-5 animate-spin" /> Loading your diagnostic result…</div></StudentLayout>;
  const updateExistingPlan = async () => {
    if (!plan || updatingPlan) return;
    setUpdatingPlan(true);
    setPlanError("");
    try {
      await studyPlanApi.replanStudyPlan(plan.id);
      router.push("/student/study-plan/today");
    } catch (e) {
      setPlanError(e instanceof Error ? e.message : "Your study plan could not be updated.");
      setUpdatingPlan(false);
    }
  };

  return (
    <StudentLayout>
      <DiagnosticDashboard attemptData={data} backHref="/student/performance" />
      {planChecked && (
        <section className="mx-auto mb-10 mt-2 max-w-5xl rounded-2xl border border-primary/20 bg-white p-5 shadow-sm sm:p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-primary">Next step · Ofijan Study Coach</p>
          {plan ? (
            <>
              <h2 className="mt-1 text-lg font-bold text-ink">Use your diagnostic to improve your existing study plan</h2>
              <p className="mt-1 text-sm leading-6 text-ink-soft">
                Your diagnostic answers now contribute to your existing performance insights. Reorganize unfinished study sessions around the new evidence; completed tasks are kept.
              </p>
              <button type="button" onClick={updateExistingPlan} disabled={updatingPlan} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
                {updatingPlan ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {updatingPlan ? "Updating your plan…" : "Update my existing plan"}
              </button>
            </>
          ) : (
            <>
              <h2 className="mt-1 text-lg font-bold text-ink">Turn your results into a daily study plan</h2>
              <p className="mt-1 text-sm leading-6 text-ink-soft">
                Set your exam date and the time you can study. Study Coach will use your diagnostic and future practice results to guide your preparation.
              </p>
              <Link href="/student/study-plan/create" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white">
                Create my study plan
              </Link>
            </>
          )}
          {planError && <p role="alert" className="mt-3 text-sm text-red-600">{planError}</p>}
        </section>
      )}
    </StudentLayout>
  );
}
