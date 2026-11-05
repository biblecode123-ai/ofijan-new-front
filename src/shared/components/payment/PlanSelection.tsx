"use client";

import { useState, useEffect } from "react";
import { Check, Crown, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { Plan } from "@/shared/lib/apiTypes";
import { paymentApi } from "@shared/lib/apiClient";
import { isPaidPlan } from "@/shared/lib/plans";

interface PlanSelectionProps {
  onPlanSelect: (plan: Plan) => void;
  selectedPlanId?: number;
  disabled?: boolean;
  departmentName?: string;
  selectedMethod?: "manual" | "chapa" | null;
}

export default function PlanSelection({
  onPlanSelect,
  selectedPlanId,
  disabled = false,
  departmentName,
  selectedMethod,
}: PlanSelectionProps) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadPlans() {
      try {
        setLoading(true);
        const data = await paymentApi.getPlans();
        if (!mounted) return;
        const paidPlans = (data.plans || []).filter(isPaidPlan);
        const nonTutorialPlans = paidPlans.filter(p => !p.name.toLowerCase().includes("tutorial"));
        setPlans(nonTutorialPlans);
        setError(null);
      } catch {
        if (!mounted) return;
        setError("Failed to load payment plans. Please try again.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadPlans();

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
        <p className="text-xs text-gray-500 font-medium">Loading available subscription plans...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
        <p className="text-red-700 text-sm font-medium">{error}</p>
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className="p-8 bg-gray-50 border border-gray-200 rounded-2xl text-center">
        <p className="text-sm font-semibold text-gray-700">
          No payment plans are currently available.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
          Select a Subscription Plan
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Choose a plan that fits your study needs. All prices and durations are dynamic from the platform.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const isSelected = selectedPlanId === plan.id;
          const isRecommended = plan.name.toLowerCase().includes("premium");
          const duration = Number(plan.duration_days || 365);
          const durationLabel =
            duration >= 360 ? "1 Year" : duration >= 85 && duration <= 95 ? "90 Days" : `${duration} Days`;

          const dept = departmentName || "your department";
          const isTutorial = plan.name.toLowerCase().includes("tutorial");
          const benefits = [
            `Unlimited access to all Premium exams in ${dept}`,
            "Complete step-by-step solutions and explanations",
            "All exam modes: Study, Test, Real Exam & Gaming Mode",
            "Detailed progress analytics and performance ranking",
            "100% ad-free, distraction-free study environment",
            ...(isTutorial ? ["Exclusive Tutorial-only exams and study notes"] : []),
          ];

          const buttonText =
            selectedMethod === "manual"
              ? `Pay via Manual Transfer — ${plan.price} ETB`
              : selectedMethod === "chapa"
                ? `Pay with Chapa — ${plan.price} ETB`
                : `Subscribe — ${plan.price} ETB`;

          return (
            <div
              key={plan.id}
              onClick={() => !disabled && onPlanSelect(plan)}
              className={`relative p-5 sm:p-6 rounded-2xl border-2 transition-all duration-200 flex flex-col justify-between ${
                isRecommended
                  ? "border-[#594fb6] bg-purple-50/20 shadow-md ring-1 ring-[#594fb6]/20"
                  : "border-gray-200 hover:border-[#594fb6]/50 bg-white hover:shadow-sm"
              } ${isSelected ? "ring-2 ring-[#594fb6]" : ""} ${
                disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              }`}
            >
              {isRecommended && (
                <div className="absolute -top-3 right-4 bg-gradient-to-r from-[#594fb6] to-[#4d43a8] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>Recommended</span>
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="w-4 h-4 text-[#594fb6]" />
                  <h3 className="text-lg font-extrabold text-gray-900">{plan.name}</h3>
                </div>

                {plan.description && (
                  <p className="text-xs text-gray-600 mb-3 line-clamp-2 leading-relaxed">
                    {plan.description}
                  </p>
                )}

                <div className="flex items-baseline gap-1 my-3">
                  <span className="text-3xl font-black text-[#594fb6]">
                    {plan.price}
                  </span>
                  <span className="text-sm font-bold text-gray-700">ETB</span>
                  <span className="text-xs text-gray-400 ml-1">/ {durationLabel}</span>
                </div>

                <div className="space-y-2 my-4 pt-3 border-t border-gray-100">
                  {benefits.map((b, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-gray-700">
                      <Check className="w-3.5 h-3.5 text-[#594fb6] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!disabled) onPlanSelect(plan);
                  }}
                  disabled={disabled}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:from-[#4d43a8] hover:to-[#3f3594] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] disabled:opacity-60"
                >
                  <span>{buttonText}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
