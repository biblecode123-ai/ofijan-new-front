"use client";

import React from "react";
import Link from "next/link";
import {
  Lock,
  Crown,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
  Building2,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { usePremiumOpportunity } from "../hooks/usePremiumOpportunity";
import PaymentFlow from "./payment/PaymentFlow";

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
  const { opportunity, loading: oppLoading } = usePremiumOpportunity();

  const back = backHref || (isStudent || isLoggedIn ? "/student/exam" : "/exams");

  const deptName =
    opportunity?.department?.name ||
    user?.department?.name ||
    "your department";

  const isEligible = opportunity?.premium_available ?? true;
  const eligibilityMsg = opportunity?.eligibility_message;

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
              <PaymentFlow
                initialStep="plans"
                departmentName={deptName}
                showHistoryButton={isLoggedIn}
              />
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
