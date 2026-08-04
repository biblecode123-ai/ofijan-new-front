"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Target,
  Trophy,
  BookOpen,
  GraduationCap,
  Sparkles,
  ArrowRight,
  LayoutGrid,
} from "lucide-react";

interface StudyDay {
  day: string;
  focus: string;
  tasks: { time: string; title: string; category: string }[];
}

const WEEK_PLAN: StudyDay[] = [
  {
    day: "Monday",
    focus: "Core Theory",
    tasks: [
      { time: "07:00 – 08:00", title: "Review week's blueprint themes", category: "Theory" },
      { time: "14:00 – 15:30", title: "Study Mode: 20 practice questions", category: "Practice" },
      { time: "20:00 – 20:45", title: "Flashcard revision of missed topics", category: "Revision" },
    ],
  },
  {
    day: "Tuesday",
    focus: "Practice Day",
    tasks: [
      { time: "07:00 – 08:00", title: "Timed mini-test (10 questions)", category: "Test" },
      { time: "15:00 – 16:00", title: "Gaming Mode: streak & points", category: "Gaming" },
      { time: "20:00 – 20:30", title: "Review wrong answers + notes", category: "Revision" },
    ],
  },
  {
    day: "Wednesday",
    focus: "Weak Areas",
    tasks: [
      { time: "07:00 – 08:00", title: "Re-study hardest department topics", category: "Theory" },
      { time: "14:00 – 15:00", title: "Exit-exam style question set", category: "Practice" },
      { time: "19:30 – 20:30", title: "AI explanation for tricky questions", category: "AI Study" },
    ],
  },
  {
    day: "Thursday",
    focus: "Test Simulation",
    tasks: [
      { time: "07:00 – 08:00", title: "Full timed mock exam", category: "Test" },
      { time: "15:00 – 16:00", title: "Blueprint coverage check", category: "Theory" },
      { time: "20:00 – 20:30", title: "Note summarization of new topics", category: "Revision" },
    ],
  },
  {
    day: "Friday",
    focus: "Gaming & Light Review",
    tasks: [
      { time: "07:00 – 08:00", title: "Gaming Mode: daily challenges", category: "Gaming" },
      { time: "14:00 – 15:00", title: "Practice: 15 mixed questions", category: "Practice" },
      { time: "19:30 – 20:15", title: "Week recap + short notes", category: "Revision" },
    ],
  },
  {
    day: "Saturday",
    focus: "Deep Study Block",
    tasks: [
      { time: "09:00 – 11:00", title: "Deep-dive: 2 blueprint courses", category: "Theory" },
      { time: "14:00 – 15:30", title: "Mock exam in test conditions", category: "Test" },
      { time: "19:00 – 20:00", title: "Question feedback review", category: "Revision" },
    ],
  },
  {
    day: "Sunday",
    focus: "Rest & Reset",
    tasks: [
      { time: "10:00 – 11:00", title: "Light quiz + review notes", category: "Revision" },
      { time: "16:00 – 17:00", title: "Plan next week's targets", category: "Planning" },
    ],
  },
];

const EXTRAS = [
  {
    icon: LayoutGrid,
    title: "Blueprint-aligned",
    description: "Every session maps to official exam blueprint themes so you never study off-target.",
  },
  {
    icon: Trophy,
    title: "Track your streaks",
    description: "Consistent daily practice builds gaming-mode streaks and leaderboard points.",
  },
  {
    icon: Sparkles,
    title: "AI explanations",
    description: "Use AI explanations on tough questions to close gaps faster than re-reading notes.",
  },
];

export default function StudyPlanPage() {
  const [activeDay, setActiveDay] = useState(0);
  const day = WEEK_PLAN[activeDay];

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Hero */}
      <div className="bg-gradient-to-br from-primary via-[#594fb6] to-indigo-700 text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-white/70 mb-3">
            <CalendarDays className="w-4 h-4" />
            Your Weekly Roadmap
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Study Plan</h1>
          <p className="text-lg text-white/80 max-w-2xl">
            A balanced, exam-focused weekly schedule that blends theory, timed practice, gaming
            mode, and revision — built around your department&apos;s blueprint.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {[
            { icon: Clock, label: "Sessions / week", value: "18+" },
            { icon: Target, label: "Mock exams", value: "3" },
            { icon: Flame, label: "Daily streak goal", value: "7 days" },
            { icon: BookOpen, label: "Blueprint themes", value: "All covered" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <stat.icon className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-gray-900">{stat.value}</p>
                <p className="text-xs text-gray-500 font-medium">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Week selector */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-8 no-scrollbar">
          {WEEK_PLAN.map((d, i) => (
            <button
              key={d.day}
              onClick={() => setActiveDay(i)}
              className={`px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${
                activeDay === i
                  ? "bg-primary text-white shadow-lg shadow-primary/25"
                  : "bg-white text-gray-600 border border-gray-200 hover:border-primary/40"
              }`}
            >
              {d.day}
              <span
                className={`block text-[10px] font-semibold uppercase tracking-wide ${
                  activeDay === i ? "text-white/80" : "text-gray-400"
                }`}
              >
                {d.focus}
              </span>
            </button>
          ))}
        </div>

        {/* Active day detail */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
          <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-extrabold text-gray-900">{day.day}</h2>
                <p className="text-sm text-gray-500 font-medium">{day.focus}</p>
              </div>
              <span className="px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                {day.tasks.length} sessions
              </span>
            </div>
            <div className="divide-y divide-gray-50">
              {day.tasks.map((task, idx) => (
                <div key={idx} className="flex items-center gap-5 px-8 py-5 hover:bg-gray-50/60 transition-colors group">
                  <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 truncate">{task.title}</p>
                    <p className="text-xs text-gray-500">{task.time}</p>
                  </div>
                  <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">
                    {task.category}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                </div>
              ))}
            </div>
            <div className="px-8 py-5 bg-gradient-to-r from-primary/5 to-transparent flex items-center justify-between">
              <p className="text-sm text-gray-600 font-medium flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                Complete {day.tasks.length} sessions to keep your streak alive
              </p>
              <Link
                href="/exams"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
              >
                Browse exams <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-7">
              <h3 className="font-extrabold text-gray-900 mb-4 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" />
                Start with your department
              </h3>
              <p className="text-sm text-gray-600 mb-5">
                Pick your department to see its exit-exam blueprint and tailor this plan to the
                exact courses and themes you will be tested on.
              </p>
              <Link
                href="/blueprint"
                className="w-full py-3 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:scale-[1.02]"
              >
                Open Blueprint <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-7">
              <h3 className="font-extrabold text-gray-900 mb-4">Why this plan works</h3>
              <div className="space-y-4">
                {EXTRAS.map((extra) => (
                  <div key={extra.title} className="flex gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <extra.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{extra.title}</p>
                      <p className="text-xs text-gray-500 leading-relaxed">{extra.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Call to action */}
        <div className="bg-gradient-to-br from-primary to-indigo-700 rounded-3xl p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-extrabold mb-2">Ready to start today&apos;s session?</h2>
            <p className="text-white/80">
              Jump straight into study mode or test mode with your department&apos;s exam.
            </p>
          </div>
          <div className="flex gap-3 flex-shrink-0">
            <Link
              href="/study-materials"
              className="px-6 py-3 bg-white text-primary rounded-xl font-bold hover:scale-105 transition"
            >
              Study Materials
            </Link>
            <Link
              href="/exams"
              className="px-6 py-3 bg-black/20 hover:bg-black/30 text-white rounded-xl font-bold transition"
            >
              Take an Exam
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
