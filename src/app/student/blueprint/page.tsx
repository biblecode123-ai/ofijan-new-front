"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Network, BookMarked, AlertTriangle, Building2, ArrowRight,
  GraduationCap, Layers3, Sparkles, ChevronRight,
} from "lucide-react";
import DepartmentSelector from "@shared/components/student/blueprint/DepartmentSelector";
import StudentLayout from "@shared/components/StudentLayout";
import { useDepartmentBlueprints } from "@features/blueprint/hooks";

export default function StudentBlueprintPage() {
  const router = useRouter();
  const [selectedDept, setSelectedDept] = useState<{ id: number | string; name: string; college?: string | null } | null>(null);
  const { blueprints, isLoading: loadingBlueprints, error: blueprintError } = useDepartmentBlueprints(selectedDept?.id ?? null);

  const handleSelectBlueprint = (blueprintId: number | string) => {
    if (selectedDept) router.push(`/student/blueprint/${selectedDept.id}?bp=${blueprintId}`);
  };

  return (
    <StudentLayout>
      <main className="min-h-screen bg-[#f6f7fb]">
        <section className="relative isolate overflow-hidden bg-[#111a3a] text-white">
          <div aria-hidden="true" className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(#a5b4fc 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
          <div aria-hidden="true" className="absolute -right-24 -top-40 h-[28rem] w-[28rem] rounded-full bg-indigo-500/30 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-48 left-1/4 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-20">
            <div className="mb-7 flex flex-wrap items-center gap-2 text-xs font-semibold text-indigo-100/80">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5"><Network className="h-3.5 w-3.5" /> EXAM BLUEPRINTS</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-50" />
              <span>Student resources</span>
            </div>
            <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
              <div className="max-w-3xl">
                <div className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-cyan-200"><Sparkles className="h-4 w-4" /> Prepare with a clear direction</div>
                <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">Know what to study.<br /><span className="text-cyan-300">Own your exam.</span></h1>
                <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">Explore your department’s exam blueprint to understand course coverage, weight distribution and the structure of your exit exam.</p>
                <div className="mt-8 flex flex-wrap gap-3 text-sm">
                  <a href="#departments" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-[#172044] shadow-lg transition hover:-translate-y-0.5 hover:bg-cyan-50">Find my department <ArrowRight className="h-4 w-4" /></a>
                  <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-slate-200"><BookMarked className="h-4 w-4 text-cyan-300" /> Official blueprint resources</span>
                </div>
              </div>
              <div className="hidden min-w-56 rounded-2xl border border-white/15 bg-white/[0.07] p-5 shadow-2xl backdrop-blur sm:block">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-300/15 text-cyan-200"><Layers3 className="h-5 w-5" /></div>
                <p className="mt-5 text-3xl font-black">01<span className="text-cyan-300">.</span></p>
                <p className="mt-1 text-sm font-semibold text-white">Choose your department</p>
                <p className="mt-1 text-xs leading-5 text-slate-300">Start with the programme you are studying.</p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <section id="departments" className="scroll-mt-24">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-indigo-600"><span className="h-px w-6 bg-indigo-500" /> Step 01</div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Select your department</h2>
                <p className="mt-2 text-sm text-slate-500 sm:text-base">Find your programme to see the available exam blueprints.</p>
              </div>
              <div className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 shadow-sm sm:self-auto"><GraduationCap className="h-4 w-4 text-indigo-600" /> Department directory</div>
            </div>
            <DepartmentSelector selectedId={selectedDept?.id ?? null} onSelect={setSelectedDept} />
          </section>

          {selectedDept && (
            <section className="border-t border-slate-200 pt-8">
              <div className="mb-5 flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-black text-white shadow-lg shadow-indigo-600/20">02</div>
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Step 02 · Available resources</div>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">{selectedDept.name} blueprints</h2>
                  {selectedDept.college && <p className="mt-1 text-sm text-slate-500">{selectedDept.college}</p>}
                  <p className="mt-1 text-sm text-slate-500">Choose an academic year to open the complete blueprint.</p>
                </div>
              </div>
              {loadingBlueprints ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((n) => <div key={n} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"><div className="h-10 w-10 rounded-xl bg-slate-100" /><div className="mt-5 h-4 w-3/4 rounded bg-slate-100" /><div className="mt-3 h-3 w-1/2 rounded bg-slate-100" /></div>)}</div>
              ) : blueprintError ? (
                <div className="flex items-center gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800"><AlertTriangle className="h-6 w-6 shrink-0" /><div><p className="font-bold">Could not load blueprints</p><p className="mt-1 text-sm">Please try again in a moment.</p></div></div>
              ) : blueprints.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><BookMarked className="mx-auto h-9 w-9 text-slate-300" /><h3 className="mt-3 font-bold text-slate-800">No blueprint available yet</h3><p className="mx-auto mt-1 max-w-md text-sm text-slate-500">An official blueprint has not been published for {selectedDept.name}. Please check again later.</p></div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{blueprints.map((bp) => (
                  <article key={bp.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl">
                    <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-400" />
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><BookMarked className="h-5 w-5" /></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">Available</span></div>
                      <h3 className="mt-5 font-extrabold leading-snug text-slate-900">{selectedDept.name} Exit Exam Blueprint</h3>
                      <p className="mt-2 text-sm text-slate-500">Academic year · <span className="font-bold text-slate-700">{bp.academic_year_ec || "Not specified"}</span></p>
                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Building2 className="h-4 w-4 text-indigo-500" /><span><strong className="text-slate-800">{bp.themes_count ?? bp.themes?.length ?? 0}</strong> themes</span></div><button onClick={() => handleSelectBlueprint(bp.id)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">Open <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></button></div>
                    </div>
                  </article>
                ))}</div>
              )}
            </section>
          )}
        </div>
      </main>
    </StudentLayout>
  );
}
