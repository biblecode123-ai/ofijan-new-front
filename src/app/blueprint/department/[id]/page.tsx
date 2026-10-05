"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpenCheck, AlertTriangle } from "lucide-react";
import Loader from "@shared/components/Loader";
import DepartmentBlueprint, {
  type BlueprintDepartmentRef,
} from "@shared/components/blueprint/DepartmentBlueprint";
import { API_BASE_URL } from "@shared/lib/config";

interface LoadedDept extends BlueprintDepartmentRef {
  examCount: number | null;
}

export default function DepartmentBlueprintPage() {
  const params = useParams();
  const id = params.id as string;
  const [dept, setDept] = useState<LoadedDept | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        // Try the departments proxy first
        let d: any = null;
        try {
          const res = await fetch(`/api/departments?id=${encodeURIComponent(id)}`);
          if (res.ok) {
            const json = await res.json();
            d = json?.data;
          }
        } catch { /* fall through */ }

        // Fallback: fetch from dept-list and filter client-side
        if (!d || !d.id) {
          try {
            const res = await fetch(`${API_BASE_URL}/dept-list`);
            if (res.ok) {
              const json = await res.json();
              const arr = Array.isArray(json) ? json : json.data || [];
              d = arr.find((item: any) => String(item.id) === String(id)) || null;
            }
          } catch { /* fall through */ }
        }

        if (cancelled) return;

        if (!d || !d.id) {
          setError("Department not found.");
          return;
        }

        setDept({
          id: d.id,
          name: d.name || `Department #${d.id}`,
          abbreviation: d.abbreviation ?? null,
          college: d.college ? { name: d.college.name } : null,
          examCount: typeof d.exams?.length === "number" ? d.exams.length : null,
        });
      } catch {
        if (!cancelled) setError("Failed to load department details.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (id) load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      {/* ============================ HERO ============================ */}
      {/* Same identity as the Blueprint listing page */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#594fb6] via-[#4a409d] to-[#2d2a5e] text-white">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-16 w-80 h-80 bg-[#7b6fd8]/40 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <Link
            href="/blueprint"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All blueprints
          </Link>

          {loading ? (
            <div className="h-10 w-72 max-w-full rounded-xl bg-white/15 animate-pulse" aria-label="Loading department" />
          ) : !error && dept ? (
            <>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
                {dept.name}{" "}
                {dept.abbreviation && (
                  <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
                    ({dept.abbreviation})
                  </span>
                )}
              </h1>
              <div className="flex flex-wrap items-center gap-3">
                {dept.college?.name && (
                  <span className="text-sm font-medium text-white/75">{dept.college.name}</span>
                )}
                {dept.examCount != null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-bold">
                    <BookOpenCheck className="w-3.5 h-3.5" />
                    {dept.examCount} {dept.examCount === 1 ? "exam" : "exams"}
                  </span>
                )}
              </div>
            </>
          ) : null}
        </div>

        <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {loading && (
          <div className="flex justify-center p-20">
            <Loader />
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-12 text-center">
            <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-4" />
            <h1 className="text-lg font-bold text-gray-900">Could not load this department</h1>
            <p className="text-sm text-red-600 mt-1">{error}</p>
          </div>
        )}

        {!loading && !error && dept && <DepartmentBlueprint department={dept} />}
      </div>
    </main>
  );
}
