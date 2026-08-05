"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { studyPlanApi } from "../studyPlanApi";
import type { StudyPlan } from "@shared/lib/apiTypes";
import StudentLayout from "@shared/components/StudentLayout";
import StudyPlanToday from "../components/StudyPlanToday";
import StudyPlanWizard from "../components/StudyPlanWizard";
import Loader from "@shared/components/Loader";
import { Sparkles, TrendingUp, Wand2, ArrowRight } from "lucide-react";

export default function StudyPlanMainPage() {
  const [activePlan, setActivePlan] = useState<StudyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"today" | "wizard">("today");

  useEffect(() => {
    async function loadPlan() {
      try {
        setLoading(true);
        const { plan } = await studyPlanApi.getCurrentStudyPlan();
        setActivePlan(plan);
        if (!plan) {
          setView("wizard"); // Default to wizard if no plan exists
        } else {
          setView("today");
        }
      } catch (e) {
        console.warn("Failed to check study plan state:", e);
        setView("wizard");
      } finally {
        setLoading(false);
      }
    }
    loadPlan();
  }, []);

  const refreshPlan = async () => {
    try {
      setLoading(true);
      const { plan } = await studyPlanApi.getCurrentStudyPlan();
      setActivePlan(plan);
      setView("today");
    } catch (e) {
      console.warn("Failed to refresh study plan:", e);
      setView("today");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <StudentLayout>
      <div className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-6 lg:px-8">
        {/* Navigation Sub-Header */}
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 pb-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setView("today")}
              className={`px-5 py-2.5 rounded-2xl font-bold text-sm transition-all ${
                view === "today"
                  ? "bg-[#594fb6] text-white shadow-md shadow-[#594fb6]/20"
                  : "bg-white text-gray-600 border border-gray-200 hover:border-[#594fb6]"
              }`}
            >
              Today&apos;s Study
            </button>
            <button
              onClick={() => setView("wizard")}
              className={`px-5 py-2.5 rounded-2xl font-bold text-sm transition-all ${
                view === "wizard"
                  ? "bg-[#594fb6] text-white shadow-md shadow-[#594fb6]/20"
                  : "bg-white text-gray-600 border border-gray-200 hover:border-[#594fb6]"
              }`}
            >
              <Wand2 className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
              {activePlan ? "Re-Generate Plan Wizard" : "Creation Wizard"}
            </button>
          </div>

          <Link
            href="/student/study-plan/progress"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#594fb6] hover:underline"
          >
            <TrendingUp className="w-4 h-4" /> View Analytics & Progress <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {view === "wizard" ? (
          <StudyPlanWizard
            onCompleted={() => {
              refreshPlan();
            }}
          />
        ) : (
          <StudyPlanToday />
        )}
      </div>
    </StudentLayout>
  );
}
