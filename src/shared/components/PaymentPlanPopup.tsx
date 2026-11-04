"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { Crown, X, Check, CreditCard, ShieldCheck, Loader2 } from "lucide-react";
import { paymentApi } from "@shared/lib/apiClient";
import { isPaidPlan } from "@shared/lib/plans";
import type { Plan } from "@shared/lib/apiTypes";

const PaymentFlow = dynamic(() => import("./payment/PaymentFlow"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center p-8">
      <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
    </div>
  ),
});

interface PaymentPlanPopupProps {
  onClose: () => void;
}

/** When set in localStorage, the popup stays hidden (user chose "Don't show again"). */
const HIDE_POPUP_KEY = "ofijan_hide_payment_popup";
const HIDE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

export default function PaymentPlanPopup({ onClose }: PaymentPlanPopupProps) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPaymentFlow, setShowPaymentFlow] = useState(false);
  const [selectedPlanForFlow, setSelectedPlanForFlow] = useState<Plan | null>(null);

  // Close on Escape key press.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    async function fetchPlans() {
      try {
        setLoading(true);
        const data = await paymentApi.getPlans();
        // Only purchasable (paid) plans belong in a payment popup — the free
        // tier is the default account state, not something users pay for.
        setPlans((data.plans || []).filter(isPaidPlan));
      } catch (err) {
        setError("Failed to load plans. Please try again.");
      } finally {
        setLoading(false);
      }
    }
    fetchPlans();
  }, []);

  const handlePlanClick = (plan?: Plan) => {
    setSelectedPlanForFlow(plan || null);
    setShowPaymentFlow(true);
  };

  // "Don't show again" — remember the choice for 7 days, then close.
  const handleDontShowAgain = useCallback(() => {
    try {
      localStorage.setItem(HIDE_POPUP_KEY, String(Date.now() + HIDE_DURATION));
    } catch {
      /* storage unavailable */
    }
    onClose();
  }, [onClose]);

  if (showPaymentFlow) {
    return (
      <div
        onClick={onClose}
        className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative max-w-4xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
        >
          {/* Close the whole popup from the payment flow too. */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
          <div className="p-6">
            <PaymentFlow
              initialStep="method"
              initialPlan={selectedPlanForFlow}
              onComplete={() => {
                setShowPaymentFlow(false);
                onClose();
              }}
              onCancel={() => setShowPaymentFlow(false)}
              showHistoryButton={false}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg max-h-[90vh] bg-white rounded-3xl shadow-2xl overflow-hidden animate-[fadeIn_0.3s_ease-out,scaleIn_0.3s_ease-out] flex flex-col"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-9 h-9 bg-white hover:bg-gray-100 rounded-full flex items-center justify-center transition-all hover:scale-105 shadow-md"
          aria-label="Close"
        >
          <X className="w-5 h-5 text-gray-600" />
        </button>

        {/* Header with gradient */}
        <div className="relative bg-gradient-to-br from-[#594fb6] via-[#463c9b] to-[#3a317a] px-6 py-8 text-center overflow-hidden shrink-0">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-0 w-40 h-40 bg-white rounded-full -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 right-0 w-60 h-60 bg-white rounded-full translate-x-1/3 translate-y-1/3" />
          </div>

          <div className="relative z-10">
            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
              <Crown className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-xl font-bold text-white mb-1.5">Unlock Premium Access</h3>
            <p className="text-white/80 text-sm max-w-xs mx-auto">
              Get unlimited access to all exams, gaming modes, and AI-powered insights
            </p>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="p-5 overflow-y-auto flex-1 min-h-0">
          {/* Features */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {[
              "Unlimited exam access",
              "Gaming mode for all exams",
              "Detailed answer explanations",
              "Advanced analytics",
              "Ad-free experience",
              "Priority support",
            ].map((feature, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-[#594fb6]/10 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-[#594fb6]" />
                </div>
                <span className="text-sm text-gray-700">{feature}</span>
              </div>
            ))}
          </div>

          {/* Plans */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10">
              <Loader2 className="w-8 h-8 animate-spin text-[#594fb6] mb-3" />
              <p className="text-sm text-gray-500">Loading plans...</p>
            </div>
          ) : error ? (
            <div className="text-center py-10">
              <p className="text-sm text-red-500 mb-3">{error}</p>
              <button
                onClick={onClose}
                className="text-sm font-semibold text-[#594fb6] hover:underline"
              >
                Dismiss
              </button>
            </div>
          ) : plans.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm text-gray-500">No payment plans are currently available.</p>
            </div>
          ) : (
            <div className="space-y-3 mb-6">
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  onClick={() => handlePlanClick(plan)}
                  className="w-full p-4 rounded-xl border-2 border-gray-200 hover:border-[#594fb6] hover:bg-[#594fb6]/5 transition-all text-left group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#594fb6]/10 rounded-xl flex items-center justify-center group-hover:bg-[#594fb6]/20 transition-colors">
                        <CreditCard className="w-5 h-5 text-[#594fb6]" />
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900">{plan.name}</h4>
                        <p className="text-xs text-gray-500">
                          {plan.duration_days} days access
                          {plan.description ? ` • ${plan.description}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold text-[#594fb6]">{plan.price}</div>
                      <div className="text-xs text-gray-500">ETB</div>
                    </div>
                  </div>
                  {plan.features && plan.features.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <div className="flex flex-wrap gap-2">
                        {plan.features.slice(0, 3).map((feature, idx) => (
                          <span
                            key={idx}
                            className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full"
                          >
                            {feature}
                          </span>
                        ))}
                        {plan.features.length > 3 && (
                          <span className="text-xs text-[#594fb6] px-2 py-1">
                            +{plan.features.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-center gap-2 text-xs text-gray-400 mt-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Secure payment • 24-48 hour verification</span>
          </div>

          <div className="mt-3 flex items-center justify-center gap-5">
            <button
              onClick={handleDontShowAgain}
              className="py-2 text-xs text-gray-400 hover:text-[#594fb6] transition font-medium underline-offset-2 hover:underline"
            >
              Don&apos;t show again
            </button>
            <span className="w-px h-4 bg-gray-200" />
            <button
              onClick={onClose}
              className="py-2 text-sm text-gray-500 hover:text-gray-700 transition font-medium"
            >
              Maybe later
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { transform: scale(0.95); }
          to { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
