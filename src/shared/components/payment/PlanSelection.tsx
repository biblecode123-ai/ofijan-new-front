"use client";

import { useState, useEffect } from "react";
import { Check, Crown, Loader2 } from "lucide-react";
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
    async function loadPlans() {
      try {
        setLoading(true);
        const data = await paymentApi.getPlans();
        // Payment selection only lists paid plans — the free tier is the
        // default account state and has nothing to pay for.
        setPlans((data.plans || []).filter(isPaidPlan));
        setError(null);
      } catch (err) {
        setError("Failed to load plans. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadPlans();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-600 text-sm">{error}</p>
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
        <p className="text-gray-600 text-sm">No plans available at the moment.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-900">Choose Your Plan</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((plan) => (
          <div
            key={plan.id}
            onClick={() => !disabled && onPlanSelect(plan)}
            className={`relative p-6 rounded-xl border-2 cursor-pointer transition-all ${
              selectedPlanId === plan.id
                ? "border-primary bg-primary/5"
                : "border-gray-200 hover:border-primary/50 bg-white"
            } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
          >
            {selectedPlanId === plan.id && (
              <div className="absolute -top-3 -right-3 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </div>
            )}

            <div className="flex items-center gap-2 mb-3">
              <Crown className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-gray-900">{plan.name}</h3>
            </div>

            <div className="mb-4">
              <span className="text-3xl font-bold text-gray-900">
                {plan.price}
              </span>
              <span className="text-gray-600 ml-1">ETB</span>
            </div>

            <p className="text-sm text-gray-600 mb-4">{plan.description}</p>

            <div className="text-sm text-gray-500">
              <span className="font-medium">Duration:</span> {plan.duration_days} days
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
