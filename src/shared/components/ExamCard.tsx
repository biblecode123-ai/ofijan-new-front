"use client";

import { Clock, FileText, Lock } from "lucide-react";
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
}

interface ExamCardProps {
  exam: Exam;
  showActions?: boolean;
  /** When set, the Start button opens the gate instead of navigating (e.g. premium quiz exams). */
  onLockedClick?: () => void;
}

export default function ExamCard({
  exam,
  showActions = true,
  onLockedClick,
}: ExamCardProps) {
  const pathname = usePathname();
  const isStudent = pathname.startsWith("/student");
  
  const categoryColors: Record<string, string> = {
    "Grade 6": "bg-blue-100 text-primary",
    "Grade 8": "bg-green-100 text-green-800",
    "Grade 12": "bg-primary/10 text-primary",
    "Model Exam": "bg-yellow-100 text-yellow-800",
    "Exit Exam": "bg-red-100 text-red-800",
    "Mock Exam": "bg-pink-100 text-pink-800",
  };

  const startExamUrl = isStudent 
    ? `/student/exam/${exam.id}/select-mode`
    : `/exam/${exam.id}/select-mode`;

  return (
    <div className="bg-card-bg border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all hover:border-primary">
      {/* Category Badge */}
      <div className="flex items-center justify-between mb-4">
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium ${categoryColors[exam.category] || "bg-gray-100 text-gray-800"}`}
        >
          {exam.category}
        </span>
      </div>

      {/* Exam Info */}
      <h3 className="text-lg font-semibold mb-2 text-black">
        {exam.name}
      </h3>
      <p className="text-sm text-gray-600 mb-4">{exam.topic}</p>

      {/* Stats */}
      <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
        <div className="flex items-center gap-1">
          <FileText className="w-4 h-4" />
          {exam.totalQuestions > 0 ? (
            <span>{exam.totalQuestions} Questions</span>
          ) : (
            <span className="text-gray-400">General</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          <span>{exam.duration > 0 ? `${exam.duration} min` : '—'}</span>
        </div>
      </div>

      {/* Premium Badge */}
      {exam.isPremium && (
        <div className="flex items-center gap-1 text-yellow-600 text-sm mb-4">
          <Lock className="w-4 h-4" />
          <span>Premium Required</span>
        </div>
      )}

      {/* Actions */}
      {showActions &&
        (onLockedClick ? (
          <button
            onClick={onLockedClick}
            className="block w-full px-4 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg text-center font-semibold transition flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            Start Exam
          </button>
        ) : (
          <Link
            href={startExamUrl}
            className="block w-full px-4 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg text-center font-semibold transition"
          >
            Start Exam
          </Link>
        ))}
    </div>
  );
}
