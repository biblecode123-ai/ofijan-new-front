"use client";

import { memo } from "react";
import { Clock, Lock, HelpCircle, Gamepad2, BarChart3, CalendarDays } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface Exam {
  id: string;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
  preferences?: string[];
  examPassword?: string;
  departmentName?: string;
  audience?: string;
  /** Ethiopian-calendar year label ("2012", "2013 E.C.") — hidden when absent. */
  academicYear?: string | null;
}

interface ExamCardProps {
  exam: Exam;
  showActions?: boolean;
  /** When set, the Start button opens the gate instead of navigating (e.g. premium quiz exams). */
  onLockedClick?: () => void;
}

function ExamCard({
  exam,
  showActions = true,
  onLockedClick,
}: ExamCardProps) {
  const pathname = usePathname();
  const isStudent = pathname.startsWith("/student");
  
  const categoryColors: Record<string, string> = {
    "Grade 6": "bg-blue-100 text-blue-700",
    "Grade 8": "bg-green-100 text-green-700",
    "Grade 12": "bg-purple-100 text-purple-700",
    "Model Exam": "bg-yellow-100 text-yellow-700",
    "Exit Exam": "bg-red-100 text-red-700",
    "Mock Exam": "bg-pink-100 text-pink-700",
  };

  const startExamUrl = isStudent 
    ? `/student/exam/${exam.id}/select-mode`
    : `/exam/${exam.id}/select-mode`;

  const categoryColor = categoryColors[exam.category] || "bg-gray-100 text-gray-700";
  const formattedDuration = exam.duration > 0 ? `${exam.duration} min` : '—';
  const formattedQuestions = exam.totalQuestions > 0 ? exam.totalQuestions : null;
  const academicYear =
    exam.academicYear && String(exam.academicYear).trim() !== ""
      ? String(exam.academicYear).trim()
      : null;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition-all duration-200 hover:border-primary group relative overflow-hidden">
      {/* Subtle gradient on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl" />

      <div className="relative">
        {/* Top row: category + premium */}
        <div className="flex items-center justify-between mb-3">
          <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${categoryColor}`}>
            {exam.category}
          </span>
          {exam.audience === 'tutorial' ? (
            <span className="flex items-center gap-1 text-purple-700 text-xs font-semibold bg-purple-100 px-2 py-1 rounded-lg border border-purple-200">
              <Lock className="w-3 h-3" />
              Tutorial
            </span>
          ) : exam.audience === 'premium' || exam.isPremium ? (
            <span className="flex items-center gap-1 text-amber-600 text-xs font-semibold bg-amber-50 px-2 py-1 rounded-lg border border-amber-200">
              <Lock className="w-3 h-3" />
              Premium
            </span>
          ) : null}
        </div>

        {/* Exam name */}
        <h3 className="text-base font-bold text-gray-900 group-hover:text-primary transition-colors mb-1 line-clamp-2">
          {exam.name}
        </h3>

        {/* Topic / department */}
        <p className="text-sm text-gray-500 mb-4 line-clamp-1">
          {exam.departmentName || exam.topic}
        </p>

        {/* Stats row */}
        <div className="flex items-center gap-4 text-xs text-gray-500 mb-4">
          <div className="flex items-center gap-1.5" title="Duration">
            <Clock className="w-3.5 h-3.5 text-gray-400" />
            <span>{formattedDuration}</span>
          </div>
          {formattedQuestions && (
            <div className="flex items-center gap-1.5" title="Questions">
              <HelpCircle className="w-3.5 h-3.5 text-gray-400" />
              <span>{formattedQuestions} Q</span>
            </div>
          )}
          {academicYear && (
            <div
              className="flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200 px-2 py-0.5 text-slate-600"
              title="Academic year"
            >
              <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-medium">{academicYear}</span>
            </div>
          )}
          {exam.hasGamingMode && (
            <div className="flex items-center gap-1.5" title="Has gaming mode">
              <Gamepad2 className="w-3.5 h-3.5 text-green-500" />
            </div>
          )}
          {exam.preferences && exam.preferences.length > 0 && (
            <div className="flex items-center gap-1.5" title="Has analytics">
              <BarChart3 className="w-3.5 h-3.5 text-gray-400" />
              <span>{exam.preferences.length}</span>
            </div>
          )}
        </div>

        {/* Action */}
        {showActions && (
          onLockedClick ? (
            <button
              onClick={onLockedClick}
              className="w-full py-2.5 bg-gray-900 hover:bg-primary text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" />
              Start Exam
            </button>
          ) : (
            <Link
              href={startExamUrl}
              className="block w-full py-2.5 bg-gray-900 hover:bg-primary text-white rounded-xl text-sm font-semibold transition-colors text-center"
            >
              Start Exam
            </Link>
          )
        )}
      </div>
    </div>
  );
}

// Memoized: rendered in .map() loops on 10+ pages; skips re-render when the
// parent's state changes but this exam's data hasn't.
export default memo(ExamCard);
