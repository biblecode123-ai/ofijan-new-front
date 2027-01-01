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

  if (error) return <StudentLayout><div className="mx-auto max-w-3xl px-4 py-16 text-center"><p className="text-red-600">{error}</p><Link href="/student/performance" className="mt-4 inline-block text-primary">Open performance</Link></div></StudentLayout>;
  if (!data) return <StudentLayout><div className="flex items-center justify-center gap-3 py-24 text-ink-soft"><Loader2 className="h-5 w-5 animate-spin" /> Loading your diagnostic result…</div></StudentLayout>;
  return <StudentLayout><DiagnosticDashboard attemptData={data} backHref="/student/performance" /></StudentLayout>;
}
