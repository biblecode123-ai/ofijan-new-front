"use client";

import { Crown, Lock, X } from "lucide-react";
import Link from "next/link";

import { premiumUnavailableMessage } from "@shared/lib/accessRules";
import { usePremiumAvailability } from "@shared/hooks/usePremiumAvailability";

interface QuizPremiumModalProps {
  onClose: () => void;
  isLoggedIn: boolean;
  examId?: string | number;
}

/**
 * Popup shown when a non-premium user tries to open a quiz exam.
 * Quiz content is premium-only: browsing is free, starting is not.
 */
export default function QuizPremiumModal({ onClose, isLoggedIn, examId }: QuizPremiumModalProps) {
  // Below the department's question threshold there is no upgrade to sell —
  // show the exact backend message instead of the upgrade CTA.
  const { availability, ineligible } = usePremiumAvailability();

  const handleUpgradeClick = () => {
    if (examId) {
      sessionStorage.setItem('ofijan:premium:return_exam', String(examId));
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-premium-title"
      onClick={onClose}
    >
      <div
        className="relative max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          aria-label="Close premium notice"
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header with gradient background */}
        <div className="bg-gradient-to-br from-[#594fb6] to-[#463c9b] p-8 text-center">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Crown className="w-8 h-8 text-white" />
          </div>
          <h3 id="quiz-premium-title" className="text-2xl font-bold text-white mb-2">
            Premium Content
          </h3>
          <p className="text-white/80 text-sm leading-relaxed">
            {ineligible
              ? availability?.message ||
                premiumUnavailableMessage(availability?.min_questions)
              : "Quiz exams are available exclusively for premium members. Upgrade to access quiz mode and challenge yourself."}
          </p>
        </div>

        {/* Content */}
        <div className="p-6">
          {ineligible && isLoggedIn ? (
            <p className="text-center text-sm text-slate-500 leading-relaxed">
              All current questions stay free — keep practicing while we add more questions
              and study materials for your department.
            </p>
          ) : (
            <Link
              href={isLoggedIn ? "/student/premium" : "/register"}
              onClick={handleUpgradeClick}
              className="block w-full py-3 bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:from-[#463c9b] hover:to-[#3a317a] text-white rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-[#594fb6]/20"
            >
              <Crown className="w-4 h-4" />
              {isLoggedIn ? "Upgrade to Premium" : "Create Free Account"}
            </Link>
          )}

          <div className="flex items-center justify-center gap-6 text-sm text-slate-500 mt-5">
            <span className="flex items-center gap-1">
              <Lock className="w-4 h-4" /> Quiz Mode
            </span>
            <span className="flex items-center gap-1">
              <Lock className="w-4 h-4" /> Gaming Mode
            </span>
            <span className="flex items-center gap-1">
              <Lock className="w-4 h-4" /> Leaderboard
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
