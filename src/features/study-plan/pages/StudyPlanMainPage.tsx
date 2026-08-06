"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { studyPlanApi } from "../studyPlanApi";
import type { StudyPlan } from "@shared/lib/apiTypes";
import StudentLayout from "@shared/components/StudentLayout";
import StudyPlanWizard from "../components/StudyPlanWizard";
import StudyPlanToday from "../components/StudyPlanToday";
import Loader from "@shared/components/Loader";
import {
  Plus,
  Sparkles,
  Target,
  CalendarDays,
  Clock,
  CheckCircle2,
  ArrowRight,
  BookOpen,
  GraduationCap,
  FileCheck,
  Pause,
  Play,
  Trash2,
} from "lucide-react";

const GOAL_ICONS: Record<string, typeof GraduationCap> = {
  "Exit Exam": GraduationCap,
  "Entrance Exam": BookOpen,
  "Final Exam": FileCheck,
  "Mid Exam": Clock,
  "Personal Study": Sparkles,
};

export default function StudyPlanMainPage() {
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<StudyPlan | null>(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      setLoading(true);
      const { plan } = await studyPlanApi.getCurrentStudyPlan();
      setPlans(plan ? [plan] : []);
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

          {/* Existing Plans */}
          {plans.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 shadow-sm border border-gray-100 text-center">
              <div className="w-20 h-20 bg-[#594fb6]/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <BookOpen className="w-10 h-10 text-[#594fb6]" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Study Plans Yet</h3>
              <p className="text-gray-500 max-w-md mx-auto mb-6">
                Create your first personalized study plan. We&apos;ll generate a weekly timetable
                based on your department, goals, and availability.
              </p>
              <button
                onClick={() => setShowWizard(true)}
                className="px-8 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-2xl flex items-center gap-2 transition-all shadow-lg shadow-[#594fb6]/20 mx-auto"
              >
                <Sparkles className="w-5 h-5" /> Create Your First Plan
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#594fb6]" /> Your Plans
              </h2>

              {plans.map((plan) => {
                const GoalIcon = GOAL_ICONS[plan.goal_type || ""] || Target;
                const completed = plan.completed_tasks || 0;
                const total = plan.total_tasks || 0;
                const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
                const isActive = plan.status === "active";

                return (
                  <div
                    key={plan.id}
                    className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:border-[#594fb6]/30 transition-all"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 bg-[#594fb6]/10 rounded-2xl flex items-center justify-center shrink-0">
                        <GoalIcon className="w-7 h-7 text-[#594fb6]" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-bold text-gray-900 truncate">
                            {plan.title || plan.name || `${plan.goal_type} Plan`}
                          </h3>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isActive
                              ? "bg-emerald-100 text-emerald-700"
                              : plan.status === "completed"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-500"
                          }`}>
                            {plan.status || "active"}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mb-3">
                          <span className="flex items-center gap-1">
                            <Target className="w-3 h-3" /> {plan.goal_type || "Study"}
                          </span>
                          {plan.department_name && (
                            <span className="flex items-center gap-1">
                              <BookOpen className="w-3 h-3" /> {plan.department_name}
                            </span>
                          )}
                          {plan.exam_date && (
                            <span className="flex items-center gap-1">
                              <CalendarDays className="w-3 h-3" /> Until {plan.exam_date}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {plan.daily_hours || 2}h/day
                          </span>
                        </div>

                        {/* Progress */}
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="bg-[#594fb6] h-full rounded-full transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-gray-600 shrink-0">
                            {completed}/{total} ({progress}%)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isActive && (
                          <button
                            onClick={() => setSelectedPlan(plan)}
                            className="px-4 py-2 bg-[#594fb6] hover:bg-[#4a409d] text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5" /> Today
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Create Another */}
              <button
                onClick={() => setShowWizard(true)}
                className="w-full py-4 border-2 border-dashed border-gray-200 hover:border-[#594fb6]/40 rounded-2xl text-gray-500 hover:text-[#594fb6] font-bold text-sm flex items-center justify-center gap-2 transition-all"
              >
                <Plus className="w-4 h-4" /> Create Another Study Plan
              </button>
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
