"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Lock,
  Crown,
  Check,
  Clock,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
  Building2,
  CreditCard,
  Loader2,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { usePremiumOpportunity } from "../hooks/usePremiumOpportunity";
import { paymentAPI } from "../lib/apiClient";
import { toast } from "sonner";

interface PlanItem {
  id: number;
  name: string;
  price: number | string;
  amount?: number;
  currency?: string;
  duration_days?: number;
  description?: string;
  benefits?: string[];
  is_active?: boolean;
}

interface PremiumExamGateProps {
  /** Exam name shown in the gate heading. */
  examName?: string;
  /** When true, user is in student section. */
  isStudent?: boolean;
  /** Where the "Back to Exams" link goes (defaults to the exams list). */
  backHref?: string;
}

/**
 * Full-page subscription selection interface shown when a non-premium student
 * accesses a Premium exam directly or is blocked by backend authorization.
 */
export default function PremiumExamGate({
  examName,
  isStudent = false,
  backHref,
}: PremiumExamGateProps) {
  const { isLoggedIn, user } = useAuth();
  const { opportunity, loading: oppLoading } = usePremiumOpportunity();
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [subscribingPlanId, setSubscribingPlanId] = useState<number | null>(null);

  const back = backHref || (isStudent || isLoggedIn ? "/student/exam" : "/exams");

  useEffect(() => {
    let mounted = true;
    setPlansLoading(true);

    paymentAPI
      .getPlans()
      .then((res: any) => {
        if (!mounted) return;
        const rawPlans: any[] = res?.plans || res?.data || [];
        const paidPlans = rawPlans.filter(
          (p: any) => Number(p.price || p.amount || 0) > 0 && p.is_active !== false
        );
        setPlans(paidPlans);
      })
      .catch((err) => {
        console.error("Failed to load plans:", err);
      })
      .finally(() => {
        if (mounted) setPlansLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const payment = opportunity?.payment;
  const isPending = Boolean(payment?.pending);
  const isExpired = Boolean(payment?.expired);

  const deptName =
    opportunity?.department?.name ||
    user?.department?.name ||
    "your department";

  const isEligible = opportunity?.premium_available ?? true;
  const eligibilityMsg = opportunity?.eligibility_message;

  const handleSubscribe = async (plan: PlanItem) => {
    if (!isLoggedIn) {
      toast.info("Please log in to purchase a Premium subscription.");
      return;
    }

    if (!user?.department_id) {
      toast.error("Please select your department before subscribing.");
      return;
    }

    try {
      setSubscribingPlanId(plan.id);
      const res = await paymentAPI.initiateChapa(plan.id);

      if (res?.success && res?.data?.checkout_url) {
        toast.success("Redirecting to secure Chapa checkout...");
        window.location.href = res.data.checkout_url;
      } else {
        toast.error(res?.message || "Failed to initiate payment. Please try again.");
        setSubscribingPlanId(null);
      }
    } catch (err: any) {
      console.error("Payment initiation error:", err);
      toast.error(err?.message || "Failed to initiate Chapa payment.");
      setSubscribingPlanId(null);
    }
  };

  const getPlanBenefits = (plan: PlanItem): string[] => {
    if (Array.isArray(plan.benefits) && plan.benefits.length > 0) {
      return plan.benefits;
    }
    const isTutorial = plan.name.toLowerCase().includes("tutorial");
    const list = [
      `Unlimited access to all Premium exams in ${deptName}`,
      "Complete step-by-step solutions and explanations",
      "All exam modes: Study, Test, Real Exam & Gaming Mode",
      "Detailed progress analytics and performance ranking",
      "100% ad-free, distraction-free study environment",
    ];
    if (isTutorial) {
      list.push("Exclusive Tutorial-only exams and study notes");
    }
    return list;
  };

  return (
    <div className="flex flex-col bg-gray-50 min-h-screen py-10 px-4 sm:px-6">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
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
              This Is a Premium Exam
            </h1>

            <p className="mt-2 text-white/90 text-sm sm:text-base max-w-lg mx-auto leading-relaxed">
              This exam requires an active Premium subscription. Subscribe to Premium to unlock
              this exam and access other Premium learning resources available in your department.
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
            {/* Status alerts */}
            {isPending && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 flex items-start gap-3.5 shadow-sm">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0 mt-0.5">
                  <Clock className="w-5 h-5 animate-spin" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-amber-900">Payment Under Review</h4>
                  <p className="text-xs sm:text-sm text-amber-800 mt-1 leading-relaxed">
                    Your payment is currently awaiting backend verification. Access will activate
                    automatically upon approval.
                  </p>
                </div>
              </div>
            )}

            {isExpired && (
              <div className="rounded-2xl border border-purple-200 bg-purple-50/90 p-4 flex items-start gap-3.5 shadow-sm">
                <div className="p-2 rounded-xl bg-purple-100 text-[#594fb6] shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-purple-900">Subscription Expired</h4>
                  <p className="text-xs sm:text-sm text-purple-800 mt-1 leading-relaxed">
                    Your Premium subscription has expired. Please select a plan below to renew.
                  </p>
                </div>
              </div>
            )}

            {!isEligible && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs sm:text-sm text-amber-900 leading-relaxed font-medium">
                  {eligibilityMsg ||
                    "Premium subscriptions are not yet open for this department. All questions remain accessible while we prepare new materials."}
                </p>
              </div>
            )}

            {/* Plan selection */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base sm:text-lg font-bold text-gray-900">
                  Choose Your Premium Plan
                </h3>
                <span className="text-xs text-gray-500 font-medium">
                  Instant activation via Chapa
                </span>
              </div>

              {plansLoading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
                  <p className="text-xs text-gray-500 font-medium">
                    Loading available subscription plans...
                  </p>
                </div>
              ) : plans.length === 0 ? (
                <div className="rounded-2xl bg-gray-50 border border-gray-200 p-6 text-center">
                  <p className="text-sm text-gray-600 font-medium">
                    No subscription plans are currently available for this department.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {plans.map((plan) => {
                    const price = Number(plan.price || plan.amount || 0);
                    const duration = Number(plan.duration_days || 365);
                    const durationText = duration >= 360 ? "1 Year" : `${duration} Days`;
                    const isBestValue = plan.name.toLowerCase().includes("premium");
                    const isSubscribing = subscribingPlanId === plan.id;
                    const planBenefits = getPlanBenefits(plan);

                    return (
                      <div
                        key={plan.id}
                        className={`relative rounded-2xl border transition-all duration-200 flex flex-col p-5 ${
                          isBestValue
                            ? "border-[#594fb6] bg-purple-50/20 shadow-md ring-1 ring-[#594fb6]/30"
                            : "border-gray-200 bg-white hover:border-gray-300 shadow-sm"
                        }`}
                      >
                        {isBestValue && (
                          <div className="absolute -top-3 right-4 bg-gradient-to-r from-[#594fb6] to-[#4d43a8] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm">
                            Recommended
                          </div>
                        )}

                        <div className="mb-3">
                          <h4 className="text-lg font-bold text-gray-900">{plan.name}</h4>
                          {plan.description && (
                            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                              {plan.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-baseline gap-1.5 mb-4">
                          <span className="text-2xl sm:text-3xl font-extrabold text-[#594fb6]">
                            {price}
                          </span>
                          <span className="text-sm font-semibold text-gray-600">ETB</span>
                          <span className="text-xs text-gray-400 ml-1">/ {durationText}</span>
                        </div>

                        <div className="space-y-2 mb-5 flex-1">
                          {planBenefits.map((b, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs text-gray-700">
                              <Check className="w-3.5 h-3.5 text-[#594fb6] shrink-0 mt-0.5" />
                              <span>{b}</span>
                            </div>
                          ))}
                        </div>

                        {isLoggedIn ? (
                          <button
                            type="button"
                            onClick={() => handleSubscribe(plan)}
                            disabled={subscribingPlanId !== null}
                            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:from-[#4d43a8] hover:to-[#3f3594] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] disabled:opacity-60"
                          >
                            {isSubscribing ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Connecting to Chapa...</span>
                              </>
                            ) : (
                              <>
                                <CreditCard className="w-4 h-4 text-amber-300" />
                                <span>Subscribe — {price} ETB</span>
                              </>
                            )}
                          </button>
                        ) : (
                          <Link
                            href="/login"
                            className="w-full py-2.5 px-4 rounded-xl bg-[#594fb6] hover:bg-[#463c9b] text-white font-semibold text-sm flex items-center justify-center gap-2 text-center shadow-sm transition-all"
                          >
                            <Lock className="w-4 h-4" />
                            <span>Log In to Subscribe</span>
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Back action */}
            <div className="pt-2 text-center">
              <Link
                href={back}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors"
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
