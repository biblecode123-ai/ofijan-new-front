"use client";

import React from "react";
import { Building2, CreditCard, ShieldCheck, Clock, Check, ArrowRight, Zap, Sparkles, ArrowLeft } from "lucide-react";
import { Plan } from "@/shared/lib/apiTypes";

export type PaymentMethodType = "manual" | "chapa";

// Global feature flag. Chapa checkout is live by default; set
// NEXT_PUBLIC_CHAPA_PAYMENT_ENABLED=false to fall back to manual payment only
// (e.g. while the gateway is under maintenance).
export const CHAPA_PAYMENT_ENABLED =
  process.env.NEXT_PUBLIC_CHAPA_PAYMENT_ENABLED !== "false";

interface PaymentMethodSelectorProps {
  onSelectMethod: (method: PaymentMethodType) => void;
  selectedMethod?: PaymentMethodType | null;
  selectedPlan?: Plan | null;
  onBackToPlans?: () => void;
  disabled?: boolean;
}

export default function PaymentMethodSelector({
  onSelectMethod,
  selectedMethod,
  selectedPlan,
  onBackToPlans,
  disabled = false,
}: PaymentMethodSelectorProps) {
  return (
    <div className="w-full space-y-6">
      {/* Selected Plan Summary Banner (if plan was already chosen) */}
      {selectedPlan && (
        <div className="p-4 bg-purple-50/60 border border-purple-200/80 rounded-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#594fb6] text-white flex items-center justify-center font-bold text-sm shadow-sm">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Selected Plan</p>
              <h4 className="text-sm font-extrabold text-gray-900">
                {selectedPlan.name} —{" "}
                <span className="text-[#594fb6]">{selectedPlan.price} ETB</span>
              </h4>
            </div>
          </div>
          {onBackToPlans && (
            <button
              type="button"
              onClick={onBackToPlans}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#594fb6] hover:text-[#463c9b] hover:underline px-3 py-1.5 rounded-lg border border-purple-200 bg-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Change Plan</span>
            </button>
          )}
        </div>
      )}

      <div className="text-center sm:text-left">
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
          Choose Your Payment Method
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-gray-500">
          {selectedPlan
            ? `Select how you would like to pay for the ${selectedPlan.name} plan:`
            : "Select how you would like to complete your Premium subscription purchase:"}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Manual Payment Option */}
        <div
          onClick={() => !disabled && onSelectMethod("manual")}
          className={`relative rounded-2xl border-2 p-5 sm:p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between ${
            selectedMethod === "manual"
              ? "border-[#594fb6] bg-purple-50/30 shadow-md ring-2 ring-[#594fb6]/20"
              : "border-gray-200 bg-white hover:border-[#594fb6]/50 hover:shadow-md"
          } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          {selectedMethod === "manual" ? (
            <div className="absolute -top-3 right-4 bg-[#594fb6] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
              <Check className="w-3 h-3" />
              <span>Selected</span>
            </div>
          ) : (
            <div className="absolute -top-3 right-4 bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
              <Check className="w-3 h-3" />
              <span>Recommended</span>
            </div>
          )}

          <div>
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 text-[#594fb6] flex items-center justify-center shrink-0 shadow-sm">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Manual Payment</h3>
                <span className="text-xs font-semibold text-[#594fb6] bg-purple-50 px-2 py-0.5 rounded-full">
                  Telebirr / CBE / Bank Transfer
                </span>
              </div>
            </div>

            <ul className="space-y-2.5 mb-6 text-xs sm:text-sm text-gray-600">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#594fb6] shrink-0 mt-0.5" />
                <span>Transfer directly to Ofijan&apos;s Telebirr or CBE bank account.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#594fb6] shrink-0 mt-0.5" />
                <span>Upload a screenshot or document of your payment receipt.</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>Finance team reviews and activates your subscription quickly.</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!disabled) onSelectMethod("manual");
            }}
            disabled={disabled}
            className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
              selectedMethod === "manual"
                ? "bg-[#594fb6] text-white shadow-sm"
                : "bg-gray-100 hover:bg-[#594fb6] text-gray-800 hover:text-white"
            }`}
          >
            <span>Pay with Manual Transfer</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Chapa Payment Option */}
        <div
          onClick={() => {
            if (!CHAPA_PAYMENT_ENABLED) {
              onSelectMethod("manual");
              return;
            }
            if (!disabled) onSelectMethod("chapa");
          }}
          className={`relative rounded-2xl border-2 p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between ${
            !CHAPA_PAYMENT_ENABLED
              ? "border-gray-200 bg-gray-50/70 opacity-80"
              : selectedMethod === "chapa"
              ? "border-[#594fb6] bg-purple-50/30 shadow-md ring-2 ring-[#594fb6]/20 cursor-pointer"
              : "border-gray-200 bg-white hover:border-[#594fb6]/50 hover:shadow-md cursor-pointer"
          } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          {!CHAPA_PAYMENT_ENABLED ? (
            <div className="absolute -top-3 right-4 bg-amber-500 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
              <Clock className="w-3 h-3" />
              <span>Temporarily Unavailable</span>
            </div>
          ) : selectedMethod === "chapa" && (
            <div className="absolute -top-3 right-4 bg-[#594fb6] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
              <Check className="w-3 h-3" />
              <span>Selected</span>
            </div>
          )}

          <div>
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 shadow-sm">
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Chapa Payment</h3>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  !CHAPA_PAYMENT_ENABLED
                    ? "text-amber-800 bg-amber-100/70"
                    : "text-emerald-700 bg-emerald-50"
                }`}>
                  {!CHAPA_PAYMENT_ENABLED ? "Maintenance / Coming Soon" : "Online Checkout"}
                </span>
              </div>
            </div>

            {!CHAPA_PAYMENT_ENABLED ? (
              <div className="p-3.5 bg-amber-50/80 border border-amber-200/60 rounded-xl mb-6 text-xs text-amber-900 space-y-1">
                <p className="font-bold">Online gateway is currently undergoing scheduled maintenance.</p>
                <p className="text-amber-700">
                  Please use <strong>Manual Payment</strong> (Telebirr or CBE) to activate your Premium subscription immediately.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5 mb-6 text-xs sm:text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Instant payment through the secure Chapa payment gateway.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Zap className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>Supports Telebirr, CBE Birr, and debit cards.</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#594fb6] shrink-0 mt-0.5" />
                  <span>Immediate automated verification upon completion.</span>
                </li>
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!CHAPA_PAYMENT_ENABLED) {
                onSelectMethod("manual");
                return;
              }
              if (!disabled) onSelectMethod("chapa");
            }}
            disabled={disabled}
            className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
              !CHAPA_PAYMENT_ENABLED
                ? "bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300"
                : selectedMethod === "chapa"
                ? "bg-[#594fb6] text-white shadow-sm"
                : "bg-gray-100 hover:bg-[#594fb6] text-gray-800 hover:text-white"
            }`}
          >
            <span>{!CHAPA_PAYMENT_ENABLED ? "Use Manual Payment Instead" : "Pay with Chapa (Instant)"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
