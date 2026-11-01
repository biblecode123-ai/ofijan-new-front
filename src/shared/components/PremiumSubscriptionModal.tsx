"use client";

import React from "react";
import Link from "next/link";
import {
  Crown,
  Lock,
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  BookOpen,
  GraduationCap,
  CreditCard,
  Building2,
  FileCheck2,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { usePremiumOpportunity } from "../hooks/usePremiumOpportunity";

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
  const { opportunity, loading } = usePremiumOpportunity();

  if (!isOpen) return null;

  const payment = opportunity?.payment;
  const isPending = Boolean(payment?.pending);
  const isRejected = Boolean(payment?.rejected);
  const isExpired = Boolean(payment?.expired);

  const deptName =
    propDeptName ||
    opportunity?.department?.name ||
    user?.department?.name ||
    null;

  const priceAmount = opportunity?.price?.amount ?? 200;
  const priceCurrency = opportunity?.price?.currency ?? "ETB";
  const durationLabel =
    (opportunity?.price?.duration_days ?? 365) >= 360
      ? "year"
      : `${opportunity?.price?.duration_days ?? 365} days`;
  const formattedPrice = `${priceAmount} ${priceCurrency}/${durationLabel}`;

  const examsCount = opportunity?.exams_count ?? 0;
  const additionalQuestions = opportunity?.additional_questions ?? 0;
  const isEligible = opportunity?.premium_available ?? true;
  const eligibilityMsg = opportunity?.eligibility_message;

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
      aria-labelledby="premium-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden my-8 sm:my-12 border border-purple-100 max-h-[85vh] overflow-y-auto flex flex-col pointer-events-auto"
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

        {/* Modal Header — Ofijan Royal Purple with Crown and Lock */}
        <div className="relative bg-gradient-to-br from-[#594fb6] via-[#4d43a8] to-[#3f3594] text-white p-6 sm:p-8 text-center overflow-hidden">
          {/* Subtle background decoration */}
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-purple-400/20 rounded-full blur-xl pointer-events-none" />

          {/* Crown & Lock Icon Badge */}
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

          <h2
            id="premium-modal-title"
            className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight"
          >
            Unlock This Premium Exam!
          </h2>

          <p className="mt-2 text-white/85 text-sm sm:text-base max-w-md mx-auto leading-relaxed">
            {examName ? (
              <span>
                <strong className="text-white underline decoration-amber-300 decoration-2">
                  {examName}
                </strong>{" "}
                is exclusively available to Ofijan Premium subscribers.
              </span>
            ) : (
              "This exam is exclusively available to Ofijan Premium subscribers."
            )}
          </p>

          {deptName && (
            <p className="mt-1 text-xs text-white/70">
              Department: <span className="font-semibold text-white">{deptName}</span>
            </p>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Payment Status Banners (Pending / Rejected / Expired) */}
          {isPending && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:p-5 flex items-start gap-3.5 shadow-sm">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0 mt-0.5">
                <Clock className="w-5 h-5 animate-spin" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-amber-900">
                  Payment Under Review
                </h4>
                <p className="text-xs sm:text-sm text-amber-800 mt-1 leading-relaxed">
                  Your payment receipt has been submitted and is currently being verified by an administrator. Once approved, your Premium access activates immediately without logging out.
                </p>
                <div className="mt-3">
                  <Link
                    href="/student/premium"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#594fb6] hover:text-[#463c9b] transition-colors"
                  >
                    Check verification status
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {isRejected && (
            <div className="rounded-2xl border border-red-200 bg-red-50/90 p-4 sm:p-5 flex items-start gap-3.5 shadow-sm">
              <div className="p-2 rounded-xl bg-red-100 text-red-700 shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-red-900">
                  Payment Rejected / Re-upload Required
                </h4>
                <p className="text-xs sm:text-sm text-red-800 mt-1 leading-relaxed">
                  Your previous payment receipt could not be approved. Please review the note and resubmit a clear photo or screenshot of your transaction.
                </p>
                <div className="mt-3">
                  <Link
                    href="/student/premium"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-red-700 hover:text-red-900 transition-colors"
                  >
                    Resubmit payment proof
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {isExpired && (
            <div className="rounded-2xl border border-purple-200 bg-purple-50/90 p-4 sm:p-5 flex items-start gap-3.5 shadow-sm">
              <div className="p-2 rounded-xl bg-purple-100 text-[#594fb6] shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-purple-900">
                  Subscription Expired
                </h4>
                <p className="text-xs sm:text-sm text-purple-800 mt-1 leading-relaxed">
                  Your Premium subscription has lapsed. Renew your subscription now to restore full access to all Premium exams and answers.
                </p>
              </div>
            </div>
          )}

          {/* Department Eligibility Status */}
          {!isEligible && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5">
              <p className="text-xs sm:text-sm text-amber-900 leading-relaxed font-medium">
                {eligibilityMsg ||
                  "Premium is not yet available for this department. All existing questions remain free while we add more study materials!"}
              </p>
            </div>
          )}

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
                <div
                  key={i}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-700"
                >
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

          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            {isLoggedIn ? (
              <Link
                href="/student/premium"
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:from-[#4d43a8] hover:to-[#3a317a] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-[#594fb6]/25 transition-all duration-200 active:scale-[0.99]"
              >
                <Crown className="w-5 h-5 text-amber-300" />
                {isExpired
                  ? `Renew Subscription — ${formattedPrice}`
                  : isPending
                  ? "View Payment Status & Receipts"
                  : isRejected
                  ? "Resubmit Payment Receipt"
                  : `Subscribe to Premium — ${formattedPrice}`}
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
    </div>
  );
}

