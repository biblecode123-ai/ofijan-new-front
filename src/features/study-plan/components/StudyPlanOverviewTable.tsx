"use client";

import { useMemo } from "react";
import {
  GraduationCap,
  BookOpen,
  FileCheck,
  Clock,
  Sparkles,
  Target,
  CalendarDays,
  ChevronRight,
  Layers,
  Play,
  Pause,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { StudyPlan } from "@shared/lib/apiTypes";

const GOAL_ICONS: Record<string, typeof GraduationCap> = {
  "Exit Exam": GraduationCap,
  "Entrance Exam": BookOpen,
  "Final Exam": FileCheck,
  "Mid Exam": Clock,
  "Personal Study": Sparkles,
};

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700",
  completed: "bg-blue-100 text-blue-700",
  paused: "bg-amber-100 text-amber-700",
  cancelled: "bg-gray-100 text-gray-500",
};

const STATUS_ICONS: Record<string, typeof CheckCircle2> = {
  active: Play,
  completed: CheckCircle2,
  paused: Pause,
  cancelled: AlertCircle,
};

interface StudyPlanOverviewTableProps {
  plans: StudyPlan[];
  loading?: boolean;
  onSelectPlan?: (plan: StudyPlan) => void;
  onCreatePlan?: () => void;
}

/** Skeleton row shown while loading. */
function SkeletonRow() {
  return (
    <tr className="border-b border-gray-100 animate-pulse">
      <td className="px-4 py-3"><div className="h-4 w-32 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3"><div className="h-4 w-20 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden md:table-cell"><div className="h-4 w-28 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden lg:table-cell"><div className="h-4 w-24 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden lg:table-cell"><div className="h-4 w-16 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3"><div className="h-4 w-20 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden sm:table-cell"><div className="h-4 w-16 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3"><div className="h-8 w-8 bg-gray-100 rounded-lg" /></td>
    </tr>
  );
}

/** Placeholder row shown when no plans exist — shows what columns will be filled. */
function PlaceholderRow({ index }: { index: number }) {
  const placeholders = [
    { title: "Exit Exam Study Plan", goal: "Exit Exam", dept: "Computer Science", date: "2026-12-15", hours: "3h/day", progress: "45%" },
    { title: "Final Exam Prep", goal: "Final Exam", dept: "Pharmacy", date: "2026-11-20", hours: "2h/day", progress: "72%" },
    { title: "Mid Semester Review", goal: "Mid Exam", dept: "Nursing", date: "2026-10-10", hours: "2h/day", progress: "100%" },
  ];
  const p = placeholders[index % placeholders.length];
  const GoalIcon = GOAL_ICONS[p.goal] || Target;

  return (
    <tr className="border-b border-gray-50 opacity-50">
      <td className="px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#594fb6]/5 flex items-center justify-center">
            <GoalIcon className="w-4 h-4 text-[#594fb6]/40" />
          </div>
          <span className="text-sm font-medium text-gray-400 italic">{p.title}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-400 uppercase">
          {p.goal}
        </span>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <span className="text-sm text-gray-400">{p.dept}</span>
      </td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <span className="text-sm text-gray-400">{p.date}</span>
      </td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <span className="text-sm text-gray-400">{p.hours}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden max-w-[80px]">
            <div className="bg-gray-300 h-full rounded-full" style={{ width: p.progress }} />
          </div>
          <span className="text-[11px] text-gray-400">{p.progress}</span>
        </div>
      </td>
      <td className="px-4 py-3 hidden sm:table-cell">
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-400 uppercase">
          active
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="w-8 h-8 rounded-lg bg-gray-50 border border-dashed border-gray-200" />
      </td>
    </tr>
  );
}

export default function StudyPlanOverviewTable({
  plans,
  loading = false,
  onSelectPlan,
  onCreatePlan,
}: StudyPlanOverviewTableProps) {
  const sortedPlans = useMemo(
    () =>
      [...plans].sort((a, b) => {
        const order = { active: 0, paused: 1, completed: 2, cancelled: 3 };
        const aO = order[a.status as keyof typeof order] ?? 4;
        const bO = order[b.status as keyof typeof order] ?? 4;
        if (aO !== bO) return aO - bO;
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }),
    [plans],
  );

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#594fb6]/10 flex items-center justify-center">
            <Layers className="w-4.5 h-4.5 text-[#594fb6]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">Study Plans</h3>
            <p className="text-[11px] text-gray-500">
              {loading ? "Loading..." : `${plans.length} plan${plans.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>
        {onCreatePlan && (
          <button
            onClick={onCreatePlan}
            className="text-xs font-bold text-[#594fb6] hover:text-[#4a409d] transition-colors"
          >
            + New Plan
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-100">
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Plan</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Goal</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden md:table-cell">Department</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Exam Date</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Daily</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Progress</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden sm:table-cell">Status</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider w-12"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={`sk-${i}`} />)
            ) : plans.length === 0 ? (
              Array.from({ length: 3 }).map((_, i) => <PlaceholderRow key={`ph-${i}`} index={i} />)
            ) : (
              sortedPlans.map((plan) => {
                const GoalIcon = GOAL_ICONS[plan.goal_type || ""] || Target;
                const StatusIcon = STATUS_ICONS[plan.status || "active"] || CheckCircle2;
                const completed = plan.completed_tasks || 0;
                const total = plan.total_tasks || 0;
                const progress = total > 0 ? Math.round((completed / total) * 100) : Number(plan.progress_percentage || 0);

                return (
                  <tr
                    key={plan.id}
                    className="border-b border-gray-50 hover:bg-[#594fb6]/[0.02] transition-colors cursor-pointer group"
                    onClick={() => onSelectPlan?.(plan)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#594fb6]/10 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                          <GoalIcon className="w-4 h-4 text-[#594fb6]" />
                        </div>
                        <span className="text-sm font-bold text-gray-900 group-hover:text-[#594fb6] transition-colors truncate max-w-[200px]">
                          {plan.title || plan.name || `${plan.goal_type || "Study"} Plan`}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#594fb6]/10 text-[#594fb6] uppercase">
                        {plan.goal_type || "Study"}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="text-sm text-gray-600 truncate max-w-[160px] block">
                        {plan.department_name || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <CalendarDays className="w-3 h-3 text-gray-400 shrink-0" />
                        {plan.exam_date || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="flex items-center gap-1 text-sm text-gray-600">
                        <Clock className="w-3 h-3 text-gray-400 shrink-0" />
                        {plan.daily_hours || 2}h
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-[100px]">
                        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              progress >= 100 ? "bg-emerald-500" : progress > 50 ? "bg-[#594fb6]" : "bg-amber-400"
                            }`}
                            style={{ width: `${Math.min(100, progress)}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-gray-600 tabular-nums w-14 text-right">
                          {completed}/{total}
                          <span className="text-gray-400 ml-0.5">({progress}%)</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        STATUS_STYLES[plan.status || "active"] || STATUS_STYLES.active
                      }`}>
                        <StatusIcon className="w-3 h-3" />
                        {plan.status || "active"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#594fb6] transition-colors" />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Empty state footer */}
      {!loading && plans.length === 0 && (
        <div className="px-5 py-4 border-t border-gray-100 bg-gray-50/50 text-center">
          <p className="text-xs text-gray-500">
            Create your first study plan to see your tasks, progress, and schedule here.
          </p>
        </div>
      )}
    </div>
  );
}
