"use client";

import { memo, useState } from "react";
import {
  Clock,
  Lock,
  Crown,
  HelpCircle,
  BarChart3,
  CalendarDays,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "../contexts/AuthContext";
import PremiumSubscriptionModal from "./PremiumSubscriptionModal";
import { toast } from "sonner";

interface Exam {
  id: string;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  isPremium: boolean;
  preferences?: string[];
  departmentName?: string;
  departmentId?: string | number;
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

/** Semantic category colors with a subtle ring for depth. */
const categoryColors: Record<string, string> = {
  "Grade 6": "bg-blue-50 text-blue-700 ring-1 ring-blue-200/60",
  "Grade 8": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60",
  "Grade 12": "bg-purple-50 text-purple-700 ring-1 ring-purple-200/60",
  "Model Exam": "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-200/60",
  "Exit Exam": "bg-red-50 text-red-700 ring-1 ring-red-200/60",
  "Mock Exam": "bg-pink-50 text-pink-700 ring-1 ring-pink-200/60",
};

function ExamCard({
  exam,
  showActions = true,
  onLockedClick,
}: ExamCardProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoggedIn } = useAuth();
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);

  const isStudent = pathname.startsWith("/student");
  const rawDeptId = exam.departmentId ?? (exam as any).department_id;
  const safeDeptId: string | number | null = rawDeptId != null ? rawDeptId : null;
  const isWrongDept = isStudent && user?.department_id && safeDeptId && String(safeDeptId) !== String(user.department_id);

  const isPremiumExam = Boolean(exam.isPremium || (exam as any).is_premium || exam.audience === "premium");
  const hasPremiumAccess = isLoggedIn && Boolean(user?.is_premium) && (!safeDeptId || !user?.department_id || String(safeDeptId) === String(user.department_id));
  const isLockedForUser = isPremiumExam && !hasPremiumAccess;
   
  // Normalize potentially-nested category/department to scalar strings so the
  // UI never renders [object Object].
  const rawCategory = exam.category;
  const safeCategory: string =
    typeof rawCategory === "string"
      ? rawCategory
      : rawCategory && typeof rawCategory === "object"
        ? String(rawCategory.name || rawCategory.category_name || rawCategory.title || "")
        : String(rawCategory || "");

  const rawDeptName = exam.departmentName;
  const safeDeptName: string =
    typeof rawDeptName === "string"
      ? rawDeptName
      : rawDeptName && typeof rawDeptName === "object"
        ? String(rawDeptName.name || rawDeptName.department_name || "")
        : String(rawDeptName || "");

  const rawDeptId = exam.departmentId;
  const safeDeptId: string | number | null =
    rawDeptId != null ? rawDeptId : null;

  // Debugging the department check
  console.log("ExamCard Debug:", { 
    examId: exam.id, 
    examDeptId: safeDeptId, 
    userDeptId: user?.department_id,
    isStudent 
  });

  // New check for department
  const isWrongDept = isStudent && user?.department_id && safeDeptId && String(safeDeptId) !== String(user.department_id);

  const startExamUrl = isStudent
    ? `/student/exam/${exam.id}/select-mode`
    : `/exam/${exam.id}/select-mode`;

  const categoryColor =
    categoryColors[safeCategory] || "bg-gray-50 text-gray-700 ring-1 ring-gray-200/60";
  const formattedDuration = exam.duration > 0 ? `${exam.duration} min` : "—";
  const formattedQuestions = exam.totalQuestions > 0 ? exam.totalQuestions : null;
  const academicYear =
    exam.academicYear && String(exam.academicYear).trim() !== ""
      ? String(exam.academicYear).trim()
      : null;

  const handleCardClick = (e: React.MouseEvent) => {
    // If the click happened on an interactive element (link/button), let that handle it
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("a")) {
      return;
    }

    if (isWrongDept) {
      toast.error("This is not your department exam");
      return;
    }

    if (isLockedForUser) {
      if (onLockedClick) {
        onLockedClick();
      } else {
        setShowSubscriptionModal(true);
      }
    } else {
      router.push(startExamUrl);
    }
  };

  const handleActionClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isWrongDept) {
      toast.error("This is not your department exam");
      return;
    }
    if (isLockedForUser) {
      if (onLockedClick) {
        onLockedClick();
      } else {
        setShowSubscriptionModal(true);
      }
    } else {
      router.push(startExamUrl);
    }
  };


  return (
    <>
      <div
        onClick={handleCardClick}
        className={`group relative bg-white border border-gray-200 rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10 hover:border-primary/30 ${isWrongDept ? 'opacity-60 grayscale cursor-not-allowed' : isLockedForUser ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      >
        {/* Top accent gradient line — brightens on hover */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary/0 via-primary/40 to-primary/0 opacity-40 group-hover:opacity-100 group-hover:via-primary transition-all duration-300" />

        {/* Subtle corner glow on hover */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.04] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

        <div className="relative p-6">
          {/* Top row: category + access badge */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${categoryColor}`}>
              {safeCategory}
            </span>
            {exam.audience === "tutorial" ? (
              <span className="flex items-center gap-1 text-purple-700 text-xs font-semibold bg-purple-50 px-2 py-1 rounded-lg ring-1 ring-purple-200/60">
                <Lock className="w-3 h-3" />
                Tutorial
              </span>
            ) : isPremiumExam ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 text-xs font-bold bg-amber-50 px-2.5 py-1 rounded-lg ring-1 ring-amber-300/80 shadow-xs">
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                <Lock className="w-3 h-3 text-amber-600" />
                Premium
              </span>
            ) : null}
          </div>

          {/* Exam name */}
          <h3 className="text-base font-bold text-gray-900 group-hover:text-primary transition-colors duration-200 mb-1 line-clamp-2 leading-snug">
            {exam.name}
          </h3>

          {/* Topic / department */}
          <p className="text-sm text-gray-500 mb-4 line-clamp-1">
            {safeDeptName || exam.topic}
          </p>

          {/* Stat chips */}
          <div className="flex flex-wrap items-center gap-1.5 mb-5">
            <span
              className="inline-flex items-center gap-1.5 rounded-lg bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600"
              title="Duration"
            >
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              {formattedDuration}
            </span>
            {formattedQuestions && (
              <span
                className="inline-flex items-center gap-1.5 rounded-lg bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600"
                title="Questions"
              >
                <HelpCircle className="w-3.5 h-3.5 text-primary/60" />
                {formattedQuestions} Q
              </span>
            )}
            {academicYear && (
              <span
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 ring-1 ring-slate-200/60 px-2 py-1 text-xs font-semibold text-slate-600"
                title="Academic year"
              >
                <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                {academicYear}
              </span>
            )}
            {exam.preferences && exam.preferences.length > 0 && (
              <span
                className="inline-flex items-center gap-1.5 rounded-lg bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600"
                title="Has analytics"
              >
                <BarChart3 className="w-3.5 h-3.5 text-gray-400" />
                {exam.preferences.length}
              </span>
            )}
          </div>

          {/* Action */}
          {showActions &&
            (isLockedForUser ? (
              <button
                type="button"
                onClick={handleActionClick}
                className="group/btn w-full py-2.5 bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:shadow-lg hover:shadow-[#594fb6]/30 text-white rounded-xl text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Unlock Premium Exam</span>
                <Crown className="w-3.5 h-3.5 text-amber-300" />
              </button>
            ) : onLockedClick ? (
              <button
                type="button"
                onClick={onLockedClick}
                className="group/btn w-full py-2.5 bg-gradient-to-r from-primary to-primary-dark hover:shadow-lg hover:shadow-primary/30 text-white rounded-xl text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <Lock className="w-3.5 h-3.5" />
                Start Exam
                <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
              </button>
            ) : (
              <Link
                href={startExamUrl}
                onClick={(e) => e.stopPropagation()}
                className="group/btn flex w-full py-2.5 bg-gradient-to-r from-primary to-primary-dark hover:shadow-lg hover:shadow-primary/30 text-white rounded-xl text-sm font-semibold transition-all duration-300 items-center justify-center gap-2 active:scale-[0.98]"
              >
                Start Exam
                <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
              </Link>
            ))}
        </div>
      </div>

      {/* Subscription Modal when locked exam is clicked */}
      {showSubscriptionModal && (
        <PremiumSubscriptionModal
          isOpen={showSubscriptionModal}
          onClose={() => setShowSubscriptionModal(false)}
          examName={exam.name}
          examCategory={safeCategory}
          departmentName={safeDeptName}
        />
      )}
    </>
  );
}

// Memoized: rendered in .map() loops on 10+ pages; skips re-render when the
// parent's state changes but this exam's data hasn't.
export default memo(ExamCard);

