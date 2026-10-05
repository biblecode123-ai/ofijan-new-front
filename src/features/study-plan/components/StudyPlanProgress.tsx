"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  BookOpen,
  Target,
} from "lucide-react";
import { studyPlanApi, type StudentProgressMetrics, type AdaptiveRevisionItem } from "../studyPlanApi";
import Loader from "@shared/components/Loader";

export default function StudyPlanProgress() {
  const [metrics, setMetrics] = useState<StudentProgressMetrics | null>(null);
  const [adaptiveItems, setAdaptiveItems] = useState<AdaptiveRevisionItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMetrics() {
      try {
        setLoading(true);
        const [m, a] = await Promise.all([
          studyPlanApi.getProgressMetrics(),
          studyPlanApi.getAdaptiveRecommendations(),
        ]);
        setMetrics(m);
        setAdaptiveItems(a);
      } catch (e) {
        // Progress metrics load failed - UI will show empty state
      } finally {
        setLoading(false);
      }
    }
    loadMetrics();
  }, []);

  if (loading) return <Loader />;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-gray-900">Student Progress & Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">
          Track your overall topic completion, questions solved, accuracy, and adaptive study alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#594fb6]/10 text-[#594fb6] flex items-center justify-center shrink-0">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <span className="text-2xl font-black text-gray-900">
              {metrics?.completed_topics} / {metrics?.total_topics}
            </span>
            <span className="block text-xs font-semibold text-gray-500">Completed Topics</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Target className="w-7 h-7" />
          </div>
          <div>
            <span className="text-2xl font-black text-gray-900">
              {metrics?.questions_solved.toLocaleString()}
            </span>
            <span className="block text-xs font-semibold text-gray-500">Questions Solved</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-7 h-7" />
          </div>
          <div>
            <span className="text-2xl font-black text-gray-900">{metrics?.average_accuracy}%</span>
            <span className="block text-xs font-semibold text-gray-500">Average Accuracy</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 space-y-4">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-lg">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Strong Areas
          </div>
          <div className="space-y-3">
            {metrics?.strong_areas.map((area, idx) => (
              <div key={idx} className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 flex items-center justify-between">
                <span className="font-bold text-gray-800 text-sm">{area}</span>
                <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold">
                  High Accuracy
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 space-y-4">
          <div className="flex items-center gap-2 text-rose-700 font-bold text-lg">
            <AlertTriangle className="w-5 h-5 text-rose-600" /> Weak Areas (&lt; 50% Accuracy)
          </div>
          <div className="space-y-3">
            {metrics?.weak_areas.map((area, idx) => (
              <div key={idx} className="p-4 bg-rose-50/50 rounded-2xl border border-rose-100 flex items-center justify-between">
                <span className="font-bold text-gray-800 text-sm">{area}</span>
                <span className="px-3 py-1 bg-rose-100 text-rose-800 rounded-full text-xs font-bold">
                  Needs Revision
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-white rounded-3xl p-8 border border-amber-200 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-xl text-gray-900">Adaptive Revision System</h3>
              <p className="text-xs text-gray-600">Automatically adds revision tasks when accuracy drops below 50%.</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {adaptiveItems.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl p-5 border border-amber-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-gray-900 text-base">{item.topic_name}</h4>
                <p className="text-xs text-rose-600 font-semibold mt-1">⚠️ {item.reason} ({item.accuracy}% score)</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="px-3 py-1.5 bg-amber-100 text-amber-900 rounded-xl text-xs font-extrabold">
                  +{item.recommended_questions} Practice Questions
                </span>
                <Link
                  href="/exams"
                  className="px-4 py-2 bg-[#594fb6] hover:bg-[#4a409d] text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  Revise Now <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
