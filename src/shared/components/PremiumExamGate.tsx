"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Lock,
  Crown,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
  Building2,
  Loader2,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { usePremiumOpportunity } from "../hooks/usePremiumOpportunity";
import PremiumUpgradeModal from '@/shared/components/premium/PremiumUpgradeModal';
import { useRouter } from 'next/navigation';

interface PremiumExamGateProps {
  /** Exam name shown in the gate heading. */
  examName?: string;
  /** When true, user is in student section. */
  isStudent?: boolean;
  /** Where the "Back to Exams" link goes (defaults to the exams list). */
  backHref?: string;
}

/**
 * Subscription access interface shown when a non-premium student
 * accesses a Premium exam directly or is blocked by backend authorization.
 * Provides both Manual Payment and Chapa Payment options.
 */
export default function PremiumExamGate({
  examName,
  isStudent = false,
  backHref,
}: PremiumExamGateProps) {
  const { isLoggedIn, user } = useAuth();
  const { opportunity, loading: oppLoading, error: oppError, retry } = usePremiumOpportunity();
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  const back = backHref || (isStudent || isLoggedIn ? "/student/exam" : "/exams");

  const deptName =
    opportunity?.department?.name ||
    user?.department?.name ||
    "your department";

  const isEligible = opportunity ? opportunity.premium_available : false;
  const eligibilityMsg = opportunity?.eligibility_message;

  if (oppLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-8 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
        <p className="text-xs text-gray-500 font-medium">Checking subscription eligibility...</p>
      </div>
    );
  }

  if (oppError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center space-y-4 bg-white rounded-3xl border border-red-100 max-w-lg mx-auto my-12 shadow-sm">
        <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-gray-900">Failed to load subscription status</h3>
        <p className="text-sm text-gray-600 max-w-md">
          {oppError.message || "An error occurred while fetching your premium status. Please try again."}
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="px-6 py-2.5 bg-[#594fb6] text-white text-sm font-bold rounded-xl hover:bg-[#463c9b] transition shadow-md"
          >
            Try Again
          </button>
          <Link
            href={back}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Exams</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-gray-50 min-h-screen py-10 px-4 sm:px-6">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-3xl bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
          {/* Header Banner */}
          <div className="relative bg-gradient-to-br from-[#594fb6] via-[#4d43a8] to-[#3f3594] text-white p-8 sm:p-10 text-center overflow-hidden">
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-purple-400/20 rounded-full blur-xl pointer-events-none" />

            <div className="relative inline-flex items-center justify-center mb-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center ring-2 ring-white/30 shadow-lg">
                <Crown className="w-9 h-9 sm:w-11 sm:h-11 text-amber-300 drop-shadow-md" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-amber-400 text-[#3f3594] flex items-center justify-center font-bold shadow-md">
                <Lock className="w-4 h-4" />
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-200 text-xs font-bold uppercase tracking-wider mb-2 border border-amber-300/30">
              <Sparkles className="w-3.5 h-3.5" />
              Premium Access Required
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {examName ? `Unlock "${examName}"` : "This Is a Premium Exam"}
            </h1>

            <p className="mt-2 text-white/90 text-sm sm:text-base max-w-lg mx-auto leading-relaxed">
              This exam requires an active Premium subscription. Choose your preferred payment method below to unlock this exam and access all Premium features.
            </p>

            <div className="mt-3 inline-flex items-center gap-1.5 bg-black/20 backdrop-blur-sm px-3.5 py-1.5 rounded-full text-xs text-white/90 font-medium">
              <Building2 className="w-3.5 h-3.5 text-amber-300" />
              <span>
                Department: <strong className="text-white font-semibold">{deptName}</strong> (Subscriptions are department-specific)
              </span>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 sm:p-8 space-y-6">
            {!isEligible ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center space-y-2">
                <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
                <h3 className="font-bold text-amber-900 text-base">Premium Temporarily Unavailable</h3>
                <p className="text-xs sm:text-sm text-amber-800 leading-relaxed font-medium max-w-md mx-auto">
                  {eligibilityMsg ||
                    "Premium subscriptions are not yet open for this department. All questions remain accessible while we prepare new materials."}
                </p>
              </div>
            ) : isLoggedIn && !user?.department_id ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
                <Building2 className="w-8 h-8 text-amber-600 mx-auto" />
                <h3 className="font-bold text-amber-900 text-base">Department Selection Required</h3>
                <p className="text-xs sm:text-sm text-amber-800 max-w-md mx-auto">
                  Please select your department in your profile before subscribing to Premium, as subscriptions are department-specific.
                </p>
                <Link
                  href="/student/profile"
                  className="inline-block py-2.5 px-5 bg-[#594fb6] text-white font-bold text-xs rounded-xl shadow-sm hover:bg-[#463c9b] transition"
                >
                  Go to Profile
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-purple-50/60 border border-purple-200/80 rounded-2xl p-6 sm:p-8 text-center space-y-4">
                  <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto text-[#594fb6]">
                    <Crown className="w-7 h-7 text-amber-500" />
                  </div>
                  <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">
                    Upgrade to Premium Access
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
                    Select a subscription plan to unlock this exam and get unlimited access to all practice questions, detailed solutions, and progress tracking in <strong>{deptName}</strong>.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setIsUpgradeModalOpen(true)}
                      className="inline-flex items-center gap-2 py-3.5 px-6 bg-[#594fb6] hover:bg-[#463c9b] text-white rounded-xl font-bold text-sm shadow-md transition"
                    >
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>Choose Subscription Plan & Upgrade</span>
                    </button>
                  </div>
                </div>

                <PremiumUpgradeModal
                  isOpen={isUpgradeModalOpen}
                  onClose={() => setIsUpgradeModalOpen(false)}
                  examName={examName}
                  departmentName={deptName}
                />
              </div>
            )}

            {/* Back action */}
            <div className="pt-4 text-center border-t border-gray-100">
              <Link
                href={back}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-500 hover:text-gray-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Browse Exams</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
