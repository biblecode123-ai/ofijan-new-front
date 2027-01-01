"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, Loader2 } from "lucide-react";
import { fetchAPI } from "@shared/lib/apiClient";

type DiagnosticStatus = "not_started" | "in_progress" | "completed" | "department_required";

export default function BlueprintDiagnosticCard() {
  const [status, setStatus] = useState<DiagnosticStatus | null>(null);

  useEffect(() => {
    let active = true;
    fetchAPI<{ success: boolean; status: DiagnosticStatus }>("/student/diagnostic/status")
      .then((response) => {
        if (active) setStatus(response.status);
      })
      .catch(() => {
        // The dashboard remains usable if the diagnostic status endpoint is unavailable.
      });
    return () => { active = false; };
  }, []);

  if (!status || status === "completed" || status === "department_required") return null;

  const inProgress = status === "in_progress";

  return (
    <section className="mb-6 rounded-2xl border border-primary/20 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-primary">Your learning baseline</p>
            <h2 className="mt-1 text-lg font-bold text-ink">
              {inProgress ? "Continue your diagnostic" : "Take your first Exit Exam diagnostic"}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-soft">
              {inProgress
                ? "Your questions and saved answers are waiting. Continue where you left off."
                : "Answer one randomly selected question from each course in your department’s official blueprint. It is free and helps your existing performance insights and Study Coach understand where to begin."}
            </p>
          </div>
        </div>
        <Link
          href="/student/diagnostic"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary/90"
        >
          {inProgress ? "Resume diagnostic" : "Start free diagnostic"}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
