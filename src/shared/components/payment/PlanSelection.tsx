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
}

export default function PlanSelection({
  onPlanSelect,
  selectedPlanId,
  disabled = false,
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
        setPlans(paidPlans);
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const isSelected = selectedPlanId === plan.id;
          const isRecommended = plan.name.toLowerCase().includes("premium");
          const duration = Number(plan.duration_days || 365);
          const durationLabel =
            duration >= 360 ? "1 Year" : duration >= 85 && duration <= 95 ? "3 Months" : `${duration} Days`;

          return (
            <div
              key={plan.id}
              onClick={() => !disabled && onPlanSelect(plan)}
              className={`relative p-5 sm:p-6 rounded-2xl border-2 cursor-pointer transition-all duration-200 flex flex-col justify-between ${
                isSelected
                  ? "border-[#594fb6] bg-purple-50/30 shadow-md ring-2 ring-[#594fb6]/20"
                  : "border-gray-200 hover:border-[#594fb6]/50 bg-white hover:shadow-sm"
              } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
            >
              {isRecommended && (
                <div className="absolute -top-3 left-4 bg-gradient-to-r from-[#594fb6] to-[#4d43a8] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>Popular</span>
                </div>
              )}

              {isSelected && (
                <div className="absolute -top-2.5 right-4 w-6 h-6 bg-[#594fb6] text-white rounded-full flex items-center justify-center shadow-sm">
                  <Check className="w-3.5 h-3.5" />
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="w-4 h-4 text-[#594fb6]" />
                  <h3 className="text-base font-extrabold text-gray-900">{plan.name}</h3>
                </div>

                <div className="flex items-baseline gap-1 my-3">
                  <span className="text-2xl sm:text-3xl font-black text-gray-900">
                    {plan.price}
                  </span>
                  <span className="text-sm font-bold text-gray-600">ETB</span>
                  <span className="text-xs text-gray-400 ml-1">/ {durationLabel}</span>
                </div>

                {plan.description && (
                  <p className="text-xs text-gray-600 mb-4 line-clamp-3 leading-relaxed">
                    {plan.description}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>Duration: <strong>{plan.duration_days} days</strong></span>
                <span className="text-[#594fb6] font-bold">
                  {isSelected ? "Selected" : "Select"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
