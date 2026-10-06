"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Network,
  BookMarked,
  AlertTriangle,
  RefreshCw,
  Building2,
  ArrowRight,
} from "lucide-react";
import DepartmentSelector from "@shared/components/student/blueprint/DepartmentSelector";
import StudentLayout from "@shared/components/StudentLayout";
import { useDepartmentBlueprints } from "@features/blueprint/hooks";

export default function StudentBlueprintPage() {
  const router = useRouter();
  const [selectedDept, setSelectedDept] = useState<{ id: number | string; name: string; college?: string | null } | null>(null);
  const { blueprints, isLoading: loadingBlueprints, error: blueprintError } = useDepartmentBlueprints(selectedDept?.id ?? null);

  // The detail page is department-scoped (the tree endpoint takes a
  // departmentId). Preserve the clicked blueprint so the roadmap preselects
  // that academic year.
  const handleSelectBlueprint = (blueprintId: number | string) => {
    if (selectedDept) router.push(`/student/blueprint/${selectedDept.id}?bp=${blueprintId}`);
  };

  return (
    <StudentLayout>
    <main className="min-h-screen bg-gray-50">
      {/* Hero */}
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

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-xs font-semibold tracking-wide">
              <Network className="w-3.5 h-3.5" />
              EXAM BLUEPRINTS
            </div>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
            Student{" "}
            <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
              Blueprints
            </span>
          </h1>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            View the official exam blueprint for your department — courses, weight distribution, question breakdown, and exam coverage.
          </p>
        </div>

        <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-8">
        {/* Step 1: Department Selection */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-[#594fb6] text-white flex items-center justify-center text-sm font-bold">
              1
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Select Your Department</h2>
              <p className="text-sm text-gray-500">Choose your department to view available blueprints.</p>
            </div>
          </div>
          <DepartmentSelector
            selectedId={selectedDept?.id ?? null}
            onSelect={setSelectedDept}
          />
        </div>

        {/* Step 2: Blueprint List */}
        {selectedDept && (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-[#594fb6] text-white flex items-center justify-center text-sm font-bold">
                2
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {selectedDept.name} Blueprints
                </h2>
                <p className="text-sm text-gray-500">
                  {selectedDept.college && <span className="text-gray-400">{selectedDept.college} • </span>}
                  Select a blueprint to view its full structure.
                </p>
              </div>
            </div>

            {loadingBlueprints ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="bg-white border border-gray-200 rounded-2xl p-5 animate-pulse">
                    <div className="flex items-start gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-gray-100" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-3/4 bg-gray-100 rounded" />
                        <div className="h-3 w-1/2 bg-gray-100 rounded" />
                      </div>
                    </div>
                    <div className="h-9 w-full bg-gray-100 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : blueprintError ? (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h2 className="font-bold text-red-800 mb-1">Could not load blueprints</h2>
                  <p className="text-sm text-red-700">Failed to fetch blueprints for this department.</p>
                </div>
              </div>
            ) : blueprints.length === 0 ? (
              <div className="bg-white border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-gray-100 text-gray-400 flex items-center justify-center">
                  <BookMarked className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-gray-700">No blueprint available</h4>
                <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                  No official blueprint has been published for {selectedDept.name} yet. Check back later.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {blueprints.map((bp) => (
                  <div
                    key={bp.id}
                    className="bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-lg hover:border-[#594fb6]/40 transition-all group"
                  >
                    <div className="bg-gradient-to-r from-[#594fb6]/[0.07] to-[#7b6fd8]/[0.12] px-5 py-4 border-b border-gray-100">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#594fb6] text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                          <BookMarked className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-gray-900 leading-snug">
                            {selectedDept.name} Exit Exam Blueprint
                          </h3>
                          <div className="flex items-center gap-3 mt-1.5 text-[11px] font-semibold text-gray-500">
                            <span>Academic Year: {bp.academic_year_ec || "—"}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="px-5 py-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-[#594fb6]/10 flex items-center justify-center">
                            <Building2 className="w-4 h-4 text-[#594fb6]" />
                          </div>
                          <div>
                            <div className="text-lg font-bold text-gray-900 tabular-nums">
                              {bp.themes_count ?? bp.themes?.length ?? 0}
                            </div>
                            <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Themes</div>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleSelectBlueprint(bp.id)}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#594fb6] text-white text-sm font-bold hover:bg-[#4a409d] transition-colors"
                      >
                        View Blueprint
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
    </StudentLayout>
  );
}
