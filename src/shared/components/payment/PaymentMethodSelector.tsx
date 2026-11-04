"use client";

import React from "react";
import { Building2, CreditCard, ShieldCheck, Clock, Check, ArrowRight, Zap, Sparkles } from "lucide-react";

export type PaymentMethodType = "manual" | "chapa";

interface PaymentMethodSelectorProps {
  onSelectMethod: (method: PaymentMethodType) => void;
  selectedMethod?: PaymentMethodType | null;
  disabled?: boolean;
}

export default function PaymentMethodSelector({
  onSelectMethod,
  selectedMethod,
  disabled = false,
}: PaymentMethodSelectorProps) {
  return (
    <div className="w-full space-y-6">
      <div className="text-center sm:text-left">
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
          Choose Your Payment Method
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-gray-500">
          Select how you would like to complete your Premium subscription purchase.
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
          {selectedMethod === "manual" && (
            <div className="absolute -top-3 right-4 bg-[#594fb6] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
              <Check className="w-3 h-3" />
              <span>Selected</span>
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
                  Bank & Mobile Money
                </span>
              </div>
            </div>

            <ul className="space-y-2.5 mb-6 text-xs sm:text-sm text-gray-600">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#594fb6] shrink-0 mt-0.5" />
                <span>Pay using the bank or mobile money accounts configured by Ofijan.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#594fb6] shrink-0 mt-0.5" />
                <span>Upload your payment receipt screenshot.</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>Wait for administrator verification (usually takes 24–48 hours).</span>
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
            <span>Choose Manual Payment</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Chapa Payment Option */}
        <div
          onClick={() => !disabled && onSelectMethod("chapa")}
          className={`relative rounded-2xl border-2 p-5 sm:p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between ${
            selectedMethod === "chapa"
              ? "border-[#594fb6] bg-purple-50/30 shadow-md ring-2 ring-[#594fb6]/20"
              : "border-gray-200 bg-white hover:border-[#594fb6]/50 hover:shadow-md"
          } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          {selectedMethod === "chapa" && (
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
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Online Checkout
                </span>
              </div>
            </div>

            <ul className="space-y-2.5 mb-6 text-xs sm:text-sm text-gray-600">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Pay through the existing Chapa checkout integration.</span>
              </li>
              <li className="flex items-start gap-2">
                <Zap className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>Follow the existing Chapa online verification process.</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#594fb6] shrink-0 mt-0.5" />
                <span>Immediate gateway redirection upon initiation.</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!disabled) onSelectMethod("chapa");
            }}
            disabled={disabled}
            className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
              selectedMethod === "chapa"
                ? "bg-[#594fb6] text-white shadow-sm"
                : "bg-gray-100 hover:bg-[#594fb6] text-gray-800 hover:text-white"
            }`}
          >
            <span>Choose Chapa Payment</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
