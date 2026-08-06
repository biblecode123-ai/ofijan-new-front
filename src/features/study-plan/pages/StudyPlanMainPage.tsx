"use client";

import { useEffect, useState } from "react";
import { studyPlanApi } from "../studyPlanApi";
import type { StudyPlan, StudyPlanDashboard } from "@shared/lib/apiTypes";
import StudentLayout from "@shared/components/StudentLayout";
import StudyPlanWizard from "../components/StudyPlanWizard";
import StudyPlanToday from "../components/StudyPlanToday";
import StudyPlanOverviewTable from "../components/StudyPlanOverviewTable";
import Loader from "@shared/components/Loader";
import {
  Plus,
  Target,
  Layers,
  ListTodo,
  CalendarClock,
  Bell,
} from "lucide-react";

export default function StudyPlanMainPage() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [dashboard, setDashboard] = useState<StudyPlanDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<StudyPlan | null>(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      setLoading(true);
      // Real backend data: the student's plan list + aggregate dashboard.
      const { plans, dashboard } = await studyPlanApi.getCurrentStudyPlan();
      setPlans(plans);
      setDashboard(dashboard ?? null);
    } catch (e) {
      // Study plans load failed - UI will show empty state
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader />;

  // If viewing wizard
  if (showWizard) {
    return (
      <StudentLayout>
        <div className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto mb-6">
            <button
              onClick={() => setShowWizard(false)}
              className="px-4 py-2 text-sm font-bold text-gray-600 hover:text-[#594fb6] transition-colors"
            >
              ← Back to Study Plans
            </button>
          </div>
          <StudyPlanWizard
            onCompleted={() => {
              setShowWizard(false);
              loadPlans();
            }}
          />
        </div>
      </StudentLayout>
    );
  }

  // If viewing a plan's today tasks
  if (selectedPlan) {
    return (
      <StudentLayout>
        <div className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto mb-6">
            <button
              onClick={() => setSelectedPlan(null)}
              className="px-4 py-2 text-sm font-bold text-gray-600 hover:text-[#594fb6] transition-colors"
            >
              ← Back to Study Plans
            </button>
          </div>
          <StudyPlanToday />
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#594fb6] via-indigo-600 to-[#7b6fd8] rounded-3xl p-8 text-white shadow-lg mb-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold mb-3">
                  <Target className="w-3.5 h-3.5" /> PERSONALIZED LEARNING
                </div>
                <h1 className="text-3xl font-extrabold">My Study Plans</h1>
                <p className="text-sm text-white/80 mt-1">
                  Create tailored study plans for exams, courses, or personal goals.
                  Each plan generates a personalized timetable based on your schedule.
                </p>
              </div>

              <button
                onClick={() => setShowWizard(true)}
                className="px-6 py-3 bg-white text-[#594fb6] font-bold rounded-2xl flex items-center gap-2 hover:bg-white/90 transition-all shadow-lg shrink-0"
              >
                <Plus className="w-5 h-5" /> Create New Plan
              </button>
            </div>
          </div>

          {/* Dashboard aggregates (real backend counts) */}
          {dashboard && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                {
                  icon: Layers,
                  label: "Active Plans",
                  value: dashboard.active_study_plans ?? 0,
                  color: "text-[#594fb6] bg-[#594fb6]/10",
                },
                {
                  icon: ListTodo,
                  label: "Tasks Today",
                  value: dashboard.today_tasks ?? 0,
                  color: "text-emerald-600 bg-emerald-50",
                },
                {
                  icon: CalendarClock,
                  label: "Upcoming Tasks",
                  value: dashboard.upcoming_tasks?.length ?? 0,
                  color: "text-blue-600 bg-blue-50",
                },
                {
                  icon: Bell,
                  label: "Unread Notifications",
                  value: dashboard.unread_notifications ?? 0,
                  color: "text-amber-600 bg-amber-50",
                },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${s.color.split(" ")[1]}`}>
                    <s.icon className={`w-5 h-5 ${s.color.split(" ")[0]}`} />
                  </div>
                  <div>
                    <div className="text-xl font-bold text-gray-900 tabular-nums">{s.value}</div>
                    <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Study Plan Overview Table */}
          <StudyPlanOverviewTable
            plans={plans}
            onSelectPlan={(plan) => {
              if (plan.status === "active") setSelectedPlan(plan);
            }}
            onCreatePlan={() => setShowWizard(true)}
          />

          {/* Create Another */}
          {plans.length > 0 && (
            <button
              onClick={() => setShowWizard(true)}
              className="w-full mt-4 py-4 border-2 border-dashed border-gray-200 hover:border-[#594fb6]/40 rounded-2xl text-gray-500 hover:text-[#594fb6] font-bold text-sm flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" /> Create Another Study Plan
            </button>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
