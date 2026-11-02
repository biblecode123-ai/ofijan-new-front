"use client";

import Link from "next/link";
import {
  Lock,
  Crown,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  FileCheck2,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";
import { usePremiumOpportunity } from "../hooks/usePremiumOpportunity";

interface PremiumExamGateProps {
  /** Exam name shown in the gate heading. */
  examName?: string;
  /** When true, upgrade CTA points to /student/premium instead of /pricing. */
  isStudent?: boolean;
  /** Where the "Back to Exams" link goes (defaults to the exams list). */
  backHref?: string;
}

/**
 * Full-screen subscription screen shown when a backend-flagged premium exam is
 * opened by a non-premium user.
 */
export default function PremiumExamGate({
  examName,
  isStudent = false,
  backHref,
}: PremiumExamGateProps) {
  const { isLoggedIn, user } = useAuth();
  const { opportunity, loading } = usePremiumOpportunity();

  const upgradeHref = isLoggedIn ? "/student/premium" : "/login";
  const back = backHref || (isStudent || isLoggedIn ? "/student/exam" : "/exams");

  const payment = opportunity?.payment;
  const isPending = Boolean(payment?.pending);
  const isRejected = Boolean(payment?.rejected);
  const isExpired = Boolean(payment?.expired);

  const priceAmount = opportunity?.price?.amount ?? 500;
  const priceCurrency = opportunity?.price?.currency ?? "ETB";
  const durationLabel =
    (opportunity?.price?.duration_days ?? 365) >= 360
      ? "year"
      : `${opportunity?.price?.duration_days ?? 365} days`;
  const formattedPrice = loading && !opportunity?.price
    ? "500 ETB/year"
    : `${priceAmount} ${priceCurrency}/${durationLabel}`;

  const examsCount = opportunity?.exams_count ?? 0;
  const isEligible = opportunity?.premium_available ?? true;
  const eligibilityMsg = opportunity?.eligibility_message;
  const deptName = opportunity?.department?.name || user?.department?.name;

  const benefits = [
    "Unlimited access to all Premium exams in your department",
    "Complete step-by-step explanations for every question",
    "All modes: Study Mode, Test Mode, Real Exam, and Gaming Mode",
    "Detailed performance analytics and national rankings",
    "Ad-free learning experience",
  ];

  return (
    <div className="flex flex-col bg-gray-50 min-h-screen py-10 px-4 sm:px-6">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl overflow-hidden border border-purple-100">
          {/* Header Banner */}
          <div className="relative bg-gradient-to-br from-[#594fb6] via-[#4d43a8] to-[#3f3594] text-white p-8 sm:p-10 text-center overflow-hidden">
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-purple-400/20 rounded-full blur-xl pointer-events-none" />

            <div className="relative inline-flex items-center justify-center mb-4">
              <div className="w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center ring-2 ring-white/30 shadow-lg">
                <Crown className="w-11 h-11 text-amber-300 drop-shadow-md" />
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
              Unlock This Premium Exam!
            </h1>

            <p className="mt-2 text-white/85 text-sm sm:text-base max-w-lg mx-auto leading-relaxed">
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

          {/* Content Body */}
          <div className="p-6 sm:p-8 space-y-6">
            {/* Status banners */}
            {isPending && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5 flex items-start gap-3.5 shadow-sm">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0 mt-0.5">
                  <Clock className="w-5 h-5 animate-spin" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-amber-900">
                    Payment Under Review
                  </h4>
                  <p className="text-xs sm:text-sm text-amber-800 mt-1 leading-relaxed">
                    Your payment receipt has been submitted and is awaiting administrator verification. Once approved, your Premium subscription will activate immediately.
                  </p>
                </div>
              </div>
            )}

            {isRejected && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5 flex items-start gap-3.5 shadow-sm">
                <div className="p-2 rounded-xl bg-red-100 text-red-700 shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-red-900">
                    Payment Rejected / Action Required
                  </h4>
                  <p className="text-xs sm:text-sm text-red-800 mt-1 leading-relaxed">
                    Your payment submission was rejected. Please review the admin notes and resubmit your payment proof.
                  </p>
                </div>
              </div>
            )}

            {isExpired && (
              <div className="rounded-2xl border border-purple-200 bg-purple-50 p-4 sm:p-5 flex items-start gap-3.5 shadow-sm">
                <div className="p-2 rounded-xl bg-purple-100 text-[#594fb6] shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-purple-900">
                    Subscription Expired
                  </h4>
                  <p className="text-xs sm:text-sm text-purple-800 mt-1 leading-relaxed">
                    Your subscription has expired. Renew your plan to continue practicing with full explanations and unlimited attempts.
                  </p>
                </div>
              </div>
            )}

            {!isEligible && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5 text-sm text-amber-900 leading-relaxed">
                {eligibilityMsg ||
                  "Premium is not available for this department yet. All existing questions stay free!"}
              </div>
            )}

            {/* Department & Pricing summary */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="bg-purple-50/60 rounded-2xl p-4 border border-purple-100 text-center">
                <p className="text-xs text-gray-500 font-medium">Subscription Price</p>
                <p className="text-lg font-extrabold text-[#594fb6] mt-0.5">
                  {formattedPrice}
                </p>
              </div>

              <div className="bg-purple-50/60 rounded-2xl p-4 border border-purple-100 text-center">
                <p className="text-xs text-gray-500 font-medium">Department Access</p>
                <p className="text-lg font-extrabold text-gray-900 mt-0.5">
                  {examsCount > 0 ? `${examsCount} Premium Exams` : "All Department Exams"}
                </p>
              </div>

              <div className="col-span-2 sm:col-span-1 bg-purple-50/60 rounded-2xl p-4 border border-purple-100 text-center">
                <p className="text-xs text-gray-500 font-medium">All Modes</p>
                <p className="text-lg font-extrabold text-emerald-600 mt-0.5">
                  Study & Real Exam
                </p>
              </div>
            </div>

            {/* Key Benefits */}
            <div>
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                Key Premium Benefits
              </h3>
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

            {/* 3-Step Instructions */}
            <div className="rounded-2xl bg-gray-50 p-4 border border-gray-200/80">
              <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-[#594fb6]" />
                How to Subscribe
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
                  <p className="text-[11px] font-medium leading-tight">Pay Telebirr/CBE</p>
                </div>
                <div className="p-2 rounded-xl bg-white border border-gray-200/60">
                  <span className="w-5 h-5 rounded-full bg-[#594fb6] text-white text-[11px] font-bold inline-flex items-center justify-center mb-1">
                    3
                  </span>
                  <p className="text-[11px] font-medium leading-tight">Upload Receipt</p>
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href={upgradeHref}
                className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:from-[#4d43a8] hover:to-[#3a317a] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-[#594fb6]/25 transition-all duration-200 active:scale-[0.99]"
              >
                <Crown className="w-5 h-5 text-amber-300" />
                {isLoggedIn
                  ? isExpired
                    ? `Renew Subscription — ${formattedPrice}`
                    : isPending
                    ? "View Payment Status"
                    : isRejected
                    ? "Resubmit Receipt"
                    : `Subscribe to Premium — ${formattedPrice}`
                  : "Log In to Subscribe"}
                <ArrowRight className="w-4 h-4 ml-1" />
              </Link>

              <Link
                href={back}
                className="py-3.5 px-6 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-sm sm:text-base text-center transition-colors"
              >
                Back to Exams
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
