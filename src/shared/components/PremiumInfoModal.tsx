"use client";

import Link from "next/link";
import {
  X,
  Lock,
  Crown,
  Sparkles,
  CheckCircle2,
  FileCheck2,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { usePremiumOpportunity } from "../hooks/usePremiumOpportunity";

interface PremiumInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  departmentName?: string;
}

export default function PremiumInfoModal({
  isOpen,
  onClose,
  departmentName: propDeptName,
}: PremiumInfoModalProps) {
  const { isLoggedIn, user } = useAuth();
  const { opportunity, loading } = usePremiumOpportunity();

  if (!isOpen) return null;

  // While fetching the real price from the backend, show a loading state
  // instead of a placeholder price.
  if (loading) {
    return (
      <div
        className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 pointer-events-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="premium-info-modal-title"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden my-8 sm:my-12 border border-purple-100 pointer-events-auto flex flex-col max-h-[85vh]"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 z-20 w-9 h-9 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="relative bg-gradient-to-br from-[#594fb6] via-[#4d43a8] to-[#3f3594] text-white p-6 sm:p-8 text-center overflow-hidden">
            <div className="relative inline-flex items-center justify-center mb-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center ring-2 ring-white/30 shadow-lg">
                <Crown className="w-9 h-9 sm:w-11 sm:h-11 text-amber-300 drop-shadow-md" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-amber-400 text-[#3f3594] flex items-center justify-center font-bold shadow-md">
                <Lock className="w-4 h-4" />
              </div>
            </div>
            <h2 id="premium-info-modal-title" className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Upgrade to Premium
            </h2>
            <p className="mt-2 text-white/85 text-sm sm:text-base leading-relaxed">
              Loading your plan price…
            </p>
          </div>
          <div className="p-6 sm:p-8 flex-1 items-center justify-center text-gray-500 text-sm">
            Fetching subscription details…
          </div>
        </div>
      </div>
    );
  }

  const deptName =
    propDeptName ||
    opportunity?.department?.name ||
    user?.department?.name ||
    null;

  const priceAmount = opportunity?.price?.amount;
  const priceCurrency = opportunity?.price?.currency || "ETB";
  const durationDays = opportunity?.price?.duration_days;
  const durationLabel = durationDays
    ? durationDays >= 360
      ? "year"
      : `${durationDays} days`
    : null;
  const formattedPrice = priceAmount != null
    ? `${priceAmount} ${priceCurrency}${durationLabel ? `/${durationLabel}` : ""}`
    : "Flexible Plans";

  const examsCount = opportunity?.exams_count ?? 0;

  const benefits = [
    "Unlimited access to all Premium exams in your department",
    "Complete step-by-step explanations for every question",
    "All modes: Study Mode, Test Mode, Real Exam, and Gaming Mode",
    "Comprehensive performance analytics and national rankings",
    "100% ad-free, distraction-free studying experience",
  ];

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto pointer-events-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="premium-info-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden my-8 sm:my-12 border border-purple-100 pointer-events-auto flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-20 w-9 h-9 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="relative bg-gradient-to-br from-[#594fb6] via-[#4d43a8] to-[#3f3594] text-white p-6 sm:p-8 text-center overflow-hidden">
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-purple-400/20 rounded-full blur-xl pointer-events-none" />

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
            Premium Access
          </div>

          <h2 id="premium-info-modal-title" className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Upgrade to Premium
          </h2>

          <p className="mt-2 text-white/85 text-sm sm:text-base max-w-md mx-auto leading-relaxed">
            Unlock all Premium exams and step-by-step explanations for your
            department.
          </p>

          {deptName && (
            <p className="mt-1 text-xs text-white/70">
              Department: <span className="font-semibold text-white">{deptName}</span>
            </p>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1">
          {/* Value Stats Highlight Card */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-purple-50/60 rounded-2xl p-3.5 border border-purple-100 text-center">
              <p className="text-xs text-gray-500 font-medium">Price</p>
              <p className="text-base sm:text-lg font-extrabold text-[#594fb6] mt-0.5">
                {formattedPrice}
              </p>
            </div>

            <div className="bg-purple-50/60 rounded-2xl p-3.5 border border-purple-100 text-center">
              <p className="text-xs text-gray-500 font-medium">Department Access</p>
              <p className="text-base sm:text-lg font-extrabold text-gray-900 mt-0.5">
                {examsCount > 0 ? `${examsCount} Premium Exams` : "All Exams"}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-purple-50/60 rounded-2xl p-3.5 border border-purple-100 text-center">
              <p className="text-xs text-gray-500 font-medium">Full Solution</p>
              <p className="text-base sm:text-lg font-extrabold text-emerald-600 mt-0.5">
                100% Explanations
              </p>
            </div>
          </div>

          {/* Premium Benefits List */}
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
              What Premium Includes
            </h4>
            <div className="space-y-2.5">
              {benefits.map((benefit, i) => (
                <div key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-700">
                  <CheckCircle2 className="w-4 h-4 text-[#594fb6] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick 3-Step Instructions */}
          <div className="rounded-2xl bg-gray-50 p-4 border border-gray-200/80">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5 text-[#594fb6]" />
              Simple 3-Step Activation
            </h4>
            <div className="grid grid-cols-3 gap-2 text-center text-xs text-gray-600 mt-2">
              <div className="p-2 rounded-xl bg-white border border-gray-200/60">
                <span className="w-5 h-5 rounded-full bg-[#594fb6] text-white text-[11px] font-bold inline-flex items-center justify-center mb-1">
                  1
                </span>
                <p className="text-[11px] font-medium leading-tight">Choose Plan</p>
              </div>
              <div className="p-2 rounded-xl bg-white border border-gray-200/60">
                <span className="w-5 h-5 rounded-full bg-[#594fb6] text-white text-[11px] font-bold inline-flex items-center justify-center mb-1">
                  2
                </span>
                <p className="text-[11px] font-medium leading-tight">Pay CBE/Telebirr</p>
              </div>
              <div className="p-2 rounded-xl bg-white border border-gray-200/60">
                <span className="w-5 h-5 rounded-full bg-[#594fb6] text-white text-[11px] font-bold inline-flex items-center justify-center mb-1">
                  3
                </span>
                <p className="text-[11px] font-medium leading-tight">Upload Receipt</p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pt-2 pb-4 border-t border-gray-100">
          {isLoggedIn ? (
            <Link
              href="/student/premium"
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:from-[#4d43a8] hover:to-[#3a317a] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-[#594fb6]/25 transition-all duration-200 active:scale-[0.99]"
            >
              <Crown className="w-5 h-5 text-amber-300" />
              Subscribe to Premium — {formattedPrice}
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Link
                href="/login"
                className="flex-1 py-3 px-5 rounded-2xl bg-[#594fb6] hover:bg-[#463c9b] text-white font-bold text-sm text-center flex items-center justify-center gap-2 shadow-md shadow-[#594fb6]/20 transition-all"
              >
                <Lock className="w-4 h-4" />
                Log In to Subscribe
              </Link>
              <Link
                href="/register"
                className="flex-1 py-3 px-5 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-sm text-center flex items-center justify-center transition-all"
              >
                Create Free Account
              </Link>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full py-2.5 text-center text-xs sm:text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors"
          >
            Back to Browse Exams
          </button>
        </div>
      </div>
    </div>
  );
}
