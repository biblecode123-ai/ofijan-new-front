"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Building2, AlertTriangle } from "lucide-react";
import Loader from "@shared/components/Loader";
import DepartmentBlueprint, {
  type BlueprintDepartmentRef,
} from "@shared/components/blueprint/DepartmentBlueprint";

export default function DepartmentBlueprintPage() {
  const params = useParams();
  const id = params.id as string;
  const [dept, setDept] = useState<BlueprintDepartmentRef | null>(null);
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
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'https://ofijan.barakaagroplc.com/api'}/dept-list`);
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/blueprint"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#594fb6] hover:text-[#4a409d] transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> All blueprints
        </Link>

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

        {!loading && !error && dept && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#594fb6] to-[#7b6fd8] text-white flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{dept.name}</h1>
              </div>
            </div>
            <DepartmentBlueprint department={dept} />
          </div>
        )}
      </div>
    </main>
  );
}
