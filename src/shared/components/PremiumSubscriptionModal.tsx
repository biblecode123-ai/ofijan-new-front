"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  Crown,
  Lock,
  X,
  AlertTriangle,
  Sparkles,
  Building2,
  Loader2,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { usePremiumOpportunity } from "../hooks/usePremiumOpportunity";
import PaymentFlow from "./payment/PaymentFlow";

interface PremiumSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  examName?: string;
  examCategory?: string;
  departmentName?: string;
}

export default function PremiumSubscriptionModal({
  isOpen,
  onClose,
  examName,
  examCategory,
  departmentName: propDeptName,
}: PremiumSubscriptionModalProps) {
  const { isLoggedIn, user } = useAuth();
  const { opportunity, loading: oppLoading, error: oppError, retry } = usePremiumOpportunity();

  // Close modal on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const deptName =
    propDeptName ||
    opportunity?.department?.name ||
    user?.department?.name ||
    "your department";

  const isEligible = opportunity ? opportunity.premium_available : false;
  const eligibilityMsg = opportunity?.eligibility_message;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-[fadeIn_0.2s_ease-out]"
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl my-8 bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col border border-gray-100"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 bg-white/80 hover:bg-white text-gray-700 rounded-full shadow-md transition hover:scale-105"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="relative bg-gradient-to-br from-[#594fb6] via-[#4d43a8] to-[#3f3594] text-white p-6 sm:p-8 text-center shrink-0 overflow-hidden">
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 w-36 h-36 bg-purple-400/20 rounded-full blur-xl pointer-events-none" />

          <div className="relative inline-flex items-center justify-center mb-3">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center ring-2 ring-white/30 shadow-md">
              <Crown className="w-8 h-8 text-amber-300 drop-shadow-sm" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-400 text-[#3f3594] flex items-center justify-center font-bold shadow-sm">
              <Lock className="w-3.5 h-3.5" />
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-[11px] font-bold uppercase tracking-wider mb-2 border border-amber-300/30">
            <Sparkles className="w-3 h-3" />
            Unlock Premium Exam
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            {examName ? `Access "${examName}"` : "Choose Your Premium Plan"}
          </h2>

          <p className="mt-1 text-white/90 text-xs sm:text-sm max-w-md mx-auto">
            Select a plan below to choose between Manual Payment (Telebirr/CBE) or Chapa checkout.
          </p>

          <div className="mt-3 inline-flex items-center gap-1.5 bg-black/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs text-white/90 font-medium">
            <Building2 className="w-3.5 h-3.5 text-amber-300" />
            <span>
              Department: <strong className="text-white font-semibold">{deptName}</strong>
            </span>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-8 overflow-y-auto flex-1 space-y-6">
          {oppLoading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
              <p className="text-xs text-gray-500 font-medium">Loading subscription options...</p>
            </div>
          ) : oppError ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
              <AlertTriangle className="w-8 h-8 text-red-600 mx-auto" />
              <h3 className="font-bold text-red-900 text-base">Failed to load subscription options</h3>
              <p className="text-xs sm:text-sm text-red-700 max-w-md mx-auto">
                {oppError.message || "An error occurred while loading premium status. Please try again."}
              </p>
              <button
                type="button"
                onClick={() => retry()}
                className="px-5 py-2 bg-[#594fb6] text-white text-xs font-bold rounded-xl hover:bg-[#463c9b] transition shadow-sm"
              >
                Try Again
              </button>
            </div>
          ) : !isEligible ? (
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
                onClick={onClose}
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
        </div>
      </div>
    </div>
  );
}
