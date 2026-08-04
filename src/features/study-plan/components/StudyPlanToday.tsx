"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowRight,
  Bot,
  Check,
} from "lucide-react";
import { studyPlanApi } from "../studyPlanApi";
import type { StudyPlanTask } from "@shared/lib/apiTypes";
import AITutorModal from "./AITutorModal";

interface SubTask {
  id: string;
  label: string;
  type: "notes" | "practice" | "mistakes" | "ai";
  href?: string;
  completed: boolean;
}

export default function StudyPlanToday() {
  const [tasks, setTasks] = useState<StudyPlanTask[]>([]);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [activeTopic, setActiveTopic] = useState("Database Systems — Normalization & 3NF");

  const [subTasks, setSubTasks] = useState<SubTask[]>([
    { id: "st_1", label: "Read Notes on Normalization", type: "notes", href: "/short-notes", completed: false },
    { id: "st_2", label: "Practice 20 Exam Questions", type: "practice", href: "/exams", completed: false },
    { id: "st_3", label: "Review Incorrect Answers", type: "mistakes", href: "/exams", completed: false },
    { id: "st_4", label: "Ask AI Tutor for Concept Explanation", type: "ai", completed: false },
  ]);

  useEffect(() => {
    async function loadToday() {
      try {
        const todayTasks = await studyPlanApi.getTodayTasks();
        setTasks(todayTasks);
        if (todayTasks.length > 0 && todayTasks[0].title) {
          setActiveTopic(todayTasks[0].title);
        }
      } catch (e) {
        console.warn("Failed to fetch today's tasks:", e);
      }
    }
    loadToday();
  }, []);

  const completedCount = subTasks.filter((t) => t.completed).length;
  const progressPercent = Math.round((completedCount / subTasks.length) * 100);

  const toggleSubTask = async (id: string, type: SubTask["type"]) => {
    setSubTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );

    if (type === "ai") {
      setAiModalOpen(true);
    }

    if (tasks.length > 0) {
      await studyPlanApi.completeTask(tasks[0].id);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#594fb6] via-indigo-600 to-[#7b6fd8] rounded-3xl p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold mb-3">
              <Clock className="w-3.5 h-3.5" /> TODAY'S LEARNING GOAL
            </div>
            <h1 className="text-3xl font-extrabold">{activeTopic}</h1>
            <p className="text-sm text-white/80 mt-1">
              Complete today&apos;s 4 core learning activities to keep your study streak active.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 text-center border border-white/20 shrink-0">
            <span className="text-3xl font-black text-amber-300">{completedCount}/{subTasks.length}</span>
            <span className="block text-xs font-semibold text-white/80 uppercase tracking-wide mt-1">Completed</span>
          </div>
        </div>

        <div className="mt-6 bg-white/20 h-2.5 rounded-full overflow-hidden">
          <div
            className="bg-amber-300 h-full transition-all duration-500 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main Checklist Card */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 space-y-6">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#594fb6]" /> Learning Checklist
          </h2>
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
            {progressPercent}% Done
          </span>
        </div>

        <div className="space-y-4">
          {subTasks.map((task) => (
            <div
              key={task.id}
              className={`flex items-center justify-between p-5 rounded-2xl border transition-all ${
                task.completed
                  ? "bg-emerald-50/60 border-emerald-200"
                  : "bg-white border-gray-200 hover:border-[#594fb6]"
              }`}
            >
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => toggleSubTask(task.id, task.type)}
                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all ${
                    task.completed
                      ? "bg-emerald-600 text-white"
                      : "border-2 border-gray-300 hover:border-[#594fb6]"
                  }`}
                >
                  {task.completed && <Check className="w-4 h-4" />}
                </button>
                <div>
                  <h4
                    className={`font-bold text-base ${
                      task.completed ? "line-through text-gray-400" : "text-gray-900"
                    }`}
                  >
                    {task.label}
                  </h4>
                  <span className="text-xs text-gray-500 capitalize">Action: {task.type}</span>
                </div>
              </div>

              {task.type === "ai" ? (
                <button
                  onClick={() => setAiModalOpen(true)}
                  className="px-4 py-2 bg-[#594fb6]/10 hover:bg-[#594fb6] text-[#594fb6] hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  <Bot className="w-4 h-4" /> Ask AI Tutor
                </button>
              ) : (
                <Link
                  href={task.href || "/exams"}
                  className="px-4 py-2 bg-gray-100 hover:bg-[#594fb6] text-gray-700 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                >
                  Start <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>

      <AITutorModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        topicName={activeTopic}
      />
    </div>
  );
}
