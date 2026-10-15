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
  RefreshCw,
  AlertCircle,
  BookOpen,
  Sparkles,
} from "lucide-react";

export default function StudyPlanMainPage() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [dashboard, setDashboard] = useState<StudyPlanDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<StudyPlan | null>(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      setLoading(true);
      setError(null);
      const { plans, dashboard } = await studyPlanApi.getCurrentStudyPlan();
      setPlans(plans);
      setDashboard(dashboard ?? null);
    } catch (e) {
      console.error("Failed to load study plans:", e);
      setError("Failed to load study plans. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <StudentLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <Loader />
        </div>
      </StudentLayout>
    );
  }

  if (error) {
    return (
      <StudentLayout>
        <div className="min-h-screen bg-gray-50 py-12 px-4">
          <div className="max-w-md mx-auto text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Something went wrong</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={loadPlans}
              className="px-6 py-3 bg-[#594fb6] text-white font-bold rounded-xl hover:bg-[#4a409d] transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </StudentLayout>
    );
  }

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
      <div className="min-h-screen bg-gray-50">
        {/* Hero Section */}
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
                <Target className="w-3.5 h-3.5" />
                STUDY PLANS
              </div>
              <button
                onClick={loadPlans}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
              My{" "}
              <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
                Study Plans
              </span>
            </h1>
            <p className="text-base text-white/80 max-w-xl leading-relaxed">
              Create tailored study plans for exams, courses, or personal goals. Each plan generates a personalized timetable based on your schedule.
            </p>
          </div>

          <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
          </svg>
        </section>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Create Button */}
          <div className="mb-6">
            <button
              onClick={() => setShowWizard(true)}
              className="px-6 py-3 bg-[#594fb6] text-white font-bold rounded-2xl flex items-center gap-2 hover:bg-[#4a409d] transition-all shadow-lg"
            >
              <Plus className="w-5 h-5" /> Create New Plan
            </button>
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

          {/* Empty State when no plans */}
          {plans.length === 0 && !loading && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
              <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <BookOpen className="w-10 h-10 text-purple-500" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Study Plans Yet</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Create your first study plan to get a personalized timetable for your exam preparation.
                We'll help you organize your study schedule based on your goals and available time.
              </p>
              <button
                onClick={() => setShowWizard(true)}
                className="px-8 py-4 bg-[#594fb6] text-white font-bold rounded-2xl flex items-center gap-2 hover:bg-[#4a409d] transition-all shadow-lg mx-auto"
              >
                <Sparkles className="w-5 h-5" /> Create Your First Study Plan
              </button>
            </div>
          )}

          {/* Study Plan Overview Table */}
          {plans.length > 0 && (
            <StudyPlanOverviewTable
              plans={plans}
              onSelectPlan={(plan) => {
                if (plan.status === "active") setSelectedPlan(plan);
              }}
              onCreatePlan={() => setShowWizard(true)}
            />
          )}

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
