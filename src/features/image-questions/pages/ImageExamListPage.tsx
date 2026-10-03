"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileQuestion,
  Search,
  Building2,
  Calendar,
  Layers,
  ArrowRight,
  Loader2,
  GraduationCap,
} from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import { useDepartments } from "@shared/hooks/useDepartments";
import {
  imageQuestionApi,
  ImageQuestionExam,
} from "../imageQuestionApi";

export default function ImageExamListPage() {
  const { departments, isLoading: deptsLoading } = useDepartments();
  const [exams, setExams] = useState<ImageQuestionExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDeptId, setSelectedDeptId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const loadExams = async () => {
    setLoading(true);
    try {
      const res = await imageQuestionApi.getPublishedExams({
        department_id: selectedDeptId !== "all" ? selectedDeptId : undefined,
        search: searchQuery || undefined,
        per_page: 30,
      });
      setExams(res.data);
    } catch (err) {
      console.error("Failed to load exams:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, [selectedDeptId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadExams();
  };

  return (
    <StudentLayout>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-16">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#594fb6] to-[#43399b] text-white pt-12 pb-20 px-4 sm:px-6 lg:px-8">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent pointer-events-none" />

          <div className="max-w-5xl mx-auto text-center space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-medium tracking-wide">
              <FileQuestion className="w-3.5 h-3.5 text-amber-300" />
              <span>Screenshot Exam Archive</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight">
              Image Question Archive
            </h1>

            <p className="text-sm sm:text-base text-indigo-100 max-w-2xl mx-auto leading-relaxed">
              Explore authentic exit exams, past national assessments, and faculty screenshots with high-definition zoom and peer discussions.
            </p>

            {/* Search Box */}
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-xl mx-auto pt-4 flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search exam name, year, or topic..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm shadow-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 text-sm font-bold shadow-lg transition"
              >
                Search
              </button>
            </form>
          </div>
        </section>

        {/* Department Filter Pills */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-20">
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-md flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setSelectedDeptId("all")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                selectedDeptId === "all"
                  ? "bg-[#594fb6] text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              All Departments
            </button>

            {departments.map((dept) => (
              <button
                key={dept.id}
                onClick={() => setSelectedDeptId(String(dept.id))}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  selectedDeptId === String(dept.id)
                    ? "bg-[#594fb6] text-white shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                }`}
              >
                {dept.name}
              </button>
            ))}
          </div>
        </div>

        {/* Exams Grid */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 animate-pulse space-y-4"
                >
                  <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-6 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-10 w-full bg-slate-100 dark:bg-slate-850 rounded" />
                </div>
              ))}
            </div>
          ) : exams.length === 0 ? (
            <div className="p-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mx-auto">
                <FileQuestion className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                No image question exams available
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No screenshot exams matched the selected criteria. Try switching department or clearing your search.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {exams.map((exam) => (
                <div
                  key={exam.id}
                  className="group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800/90 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden hover:-translate-y-1"
                >
                  <div className="p-6 space-y-3">
                    {/* Header badge */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/70 px-2.5 py-1 rounded-full">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {exam.department?.name || "Academic Exam"}
                      </span>
                      {exam.year && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                          <Calendar className="w-3 h-3" />
                          {exam.year}
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
                      {exam.name}
                    </h2>

                    {/* Description */}
                    {exam.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {exam.description}
                      </p>
                    )}
                  </div>

                  {/* Card Bottom CTA */}
                  <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-850/50 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <Layers className="w-4 h-4 text-indigo-500" />
                      {exam.question_count} Questions
                    </span>

                    <Link
                      href={`/image-questions/${exam.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 group-hover:translate-x-0.5 transition-transform"
                    >
                      <span>Open Archive</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </StudentLayout>
  );
}
