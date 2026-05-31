"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, BookOpen, GraduationCap, Award, Building2, Target, Briefcase, Gamepad2, Star } from "lucide-react";

const CATS_PER_PAGE = 9;

const iconMap: Record<string, any> = {
  'exit-exam': GraduationCap, 'grade-6': BookOpen, 'grade-8': BookOpen,
  'grade-12': Award, 'grade-12-natural': Award, 'grade-12-social': Award,
  'coc': Building2, 'gat': Target, 'job-exam': Briefcase, 'quiz': Gamepad2, 'real-exam': Star,
};

interface StudentDashboardCategoriesProps {
  categories: any[];
}

export default function StudentDashboardCategories({ categories }: StudentDashboardCategoriesProps) {
  const [catPage, setCatPage] = useState(1);

  if (categories.length === 0) return null;

  const filteredCategories = categories.filter((c: any) => {
    const slug = (c.slug || c.name?.toLowerCase().replace(/\s+/g, '-')).toLowerCase();
    const hasExams = (c.exam_count || c.exams_count || 0) > 0;
    return !['real-exam', 'daily-quiz', 'weekly-quiz', 'monthly-quiz'].includes(slug) && hasExams;
  });

  const totalCatPages = Math.ceil(filteredCategories.length / CATS_PER_PAGE);
  const paginatedCats = filteredCategories.slice((catPage - 1) * CATS_PER_PAGE, catPage * CATS_PER_PAGE);

  return (
    <div className="mb-20">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent mb-2">Exam Categories</h2>
        <p className="text-gray-600 text-lg">
          {filteredCategories.reduce((s: number, c: any) => s + Number(c.exam_count || c.exams_count || 0), 0)} exams with{' '}
          {filteredCategories.reduce((s: number, c: any) => s + Number(c.total_questions || c.questions_count || 0), 0).toLocaleString()} questions across{' '}
          {filteredCategories.length} categories
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {paginatedCats.map((cat: any) => {
          const slug = String(cat.slug || cat.name || '').toLowerCase().replace(/\s+/g, '-');
          const Icon = iconMap[slug] || BookOpen;
          return (
            <Link
              key={cat.id || cat.name}
              href={`/student/exams/${slug}`}
              className="bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] group"
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform text-[#594fb6]">
                  <Icon className="w-7 h-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-[#594fb6] capitalize">{cat.name}</h3>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{cat.description || `${cat.name} category`}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-gray-100">
                <div className="text-center bg-gray-50 rounded-xl py-3">
                  <div className="text-xl font-bold text-[#594fb6]">{cat.exam_count || cat.exams_count || 0}</div>
                  <div className="text-xs text-gray-500 font-medium">Exams</div>
                </div>
                <div className="text-center bg-gray-50 rounded-xl py-3">
                  <div className="text-xl font-bold text-[#594fb6]">{cat.total_questions || cat.questions_count || 0}</div>
                  <div className="text-xs text-gray-500 font-medium">Questions</div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      {totalCatPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button onClick={() => setCatPage(p => Math.max(1, p - 1))} disabled={catPage === 1}
            className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm">
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          {Array.from({ length: totalCatPages }, (_, i) => i + 1).map(p => (
            <button key={p} onClick={() => setCatPage(p)}
              className={`w-9 h-9 rounded-lg border text-sm font-medium transition-all ${p === catPage ? 'bg-[#594fb6] text-white border-[#594fb6]' : 'border-gray-200 text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6]'}`}>
              {p}
            </button>
          ))}
          <button onClick={() => setCatPage(p => Math.min(totalCatPages, p + 1))} disabled={catPage === totalCatPages}
            className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm">
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
