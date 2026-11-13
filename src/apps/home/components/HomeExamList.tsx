"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, FileCheck as TestIcon, Search, CalendarDays } from "lucide-react";
import type { HomeExam } from "../lib/homeTypes";
import HomeExamModeModal from "./HomeExamModeModal";

export default function HomeExamList({
  categoryName,
  exams,
  onBack,
}: {
  categoryName: string;
  exams: HomeExam[];
  onBack: () => void;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedExam, setSelectedExam] = useState<HomeExam | null>(null);

  const filtered = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return exams.filter(
      (exam) =>
        exam.category.toLowerCase() === categoryName.toLowerCase() &&
        (!term ||
          exam.name?.toLowerCase().includes(term) ||
          exam.topic?.toLowerCase().includes(term)),
    );
  }, [exams, categoryName, searchTerm]);

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 text-[#594fb6] hover:text-[#4a409d] mb-6 font-medium transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Categories
      </button>
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">{categoryName} Exams</h2>
        <p className="text-gray-600">Choose an exam to start practicing</p>
      </div>
      <div className="max-w-2xl mx-auto mb-8">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="search"
            placeholder="Search exams..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((exam) => {
          const isExpired = exam.status === 'expired';
          
          return (
            <button
              key={exam.id}
              type="button"
              onClick={() => !isExpired && setSelectedExam(exam)}
              disabled={isExpired}
              className={`bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all text-left border ${
                isExpired ? 'border-gray-200 opacity-75 cursor-not-allowed' : 'border-gray-100 hover:border-[#594fb6]'
              } group`}
            >
              <TestIcon className={`w-6 h-6 mb-4 ${isExpired ? 'text-gray-400' : 'text-[#594fb6]'}`} />
              <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-1">{exam.name}</h3>
              <div className="flex items-center gap-2 mb-2 text-sm text-gray-500">
                <span>{(exam.duration ?? 0) > 0 ? `${exam.duration ?? 0} min` : '—'}</span>
                {exam.academicYear && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-slate-50 border border-gray-200 px-2 py-0.5 text-xs text-slate-600 font-medium"
                    title="Academic year"
                  >
                    <CalendarDays className="w-3 h-3 text-gray-400" />
                    {exam.academicYear}
                  </span>
                )}
              </div>
              {exam.status && (
                <div className={`text-xs font-bold mb-4 uppercase ${isExpired ? 'text-red-500' : 'text-green-600'}`}>
                  {exam.status.replace('_', ' ')}
                </div>
              )}
              <span className={`${isExpired ? 'text-gray-400' : 'text-[#594fb6]'} font-bold text-sm inline-flex items-center gap-1`}>
                {isExpired ? 'Quiz Expired' : 'Start Practice'} <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          );
        })}
      </div>
      {filtered.length === 0 && (
        <div className="text-center py-12 text-gray-600">No exams found for this category.</div>
      )}
      {selectedExam && (
        <HomeExamModeModal exam={selectedExam} onClose={() => setSelectedExam(null)} />
      )}
    </div>
  );
}
