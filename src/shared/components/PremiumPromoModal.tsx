"use client";

import { useState, useEffect } from 'react';
import { Crown, Zap, X, Check } from 'lucide-react';
import PaymentFlow from './payment/PaymentFlow';
import { paymentApi } from '@shared/lib/apiClient';
import { isPaidPlan } from '@/shared/lib/plans';

interface PremiumPromoModalProps {
  onClose: () => void;
}

function formatETB(price: number): string {
  // Trim trailing zeros: 200 -> "200", 199.5 -> "199.5".
  return Number.isInteger(price) ? String(price) : price.toFixed(2).replace(/\.?0+$/, '');
}

export default function PremiumPromoModal({ onClose }: PremiumPromoModalProps) {
  const [showPaymentFlow, setShowPaymentFlow] = useState(false);
  // Real starting price from the backend plans (e.g. Premium = 200 ETB).
  const [startingPrice, setStartingPrice] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await paymentApi.getPlans();
        const paidPrices = (data.plans || [])
          .filter(isPaidPlan)
          .map((p) => Number(p.price))
          .filter((n) => !Number.isNaN(n) && n > 0);
        if (!cancelled && paidPrices.length > 0) {
          setStartingPrice(Math.min(...paidPrices));
        }
      } catch {
        // Leave startingPrice null — the price box just omits the number.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Close on Escape key press.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (showPaymentFlow) {
    return (
      <div
        onClick={onClose}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative max-w-4xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
        >
          {/* Close the whole modal from the payment flow too. */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
          <div className="p-6">
            <PaymentFlow
              initialStep="plans"
              onComplete={() => {
                setShowPaymentFlow(false);
                onClose();
              }}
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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 z-10"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header with gradient background */}
        <div className="bg-gradient-to-br from-[#594fb6] to-[#463c9b] p-8 text-center">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Crown className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">Upgrade to Premium</h3>
          <p className="text-white/80 text-sm">Unlock unlimited access to all features</p>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="space-y-3 mb-6">
            {[
              'Unlimited exam access',
              'Gaming mode for all exams',
              'Detailed answer explanations',
              'Advanced performance analytics',
              'Ad-free experience',
              'Priority support',
            ].map((feature, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#594fb6]/10 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-[#594fb6]" />
                </div>
                <span className="text-sm text-gray-700">{feature}</span>
              </div>
            ))}
          </div>

          <div className="bg-gray-50 rounded-xl p-4 mb-6 text-center">
            <div className="text-3xl font-bold text-gray-900 mb-1">
              {startingPrice !== null ? `Starting from ${formatETB(startingPrice)} ETB` : 'Flexible pricing'}
            </div>
            <div className="text-sm text-gray-500">Choose your plan • Flexible pricing</div>
          </div>

          <button
            onClick={() => setShowPaymentFlow(true)}
            className="block w-full py-3 bg-gradient-to-r from-[#594fb6] to-[#463c9b] hover:from-[#463c9b] hover:to-[#3a317a] text-white rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-[#594fb6]/20"
          >
            <Zap className="w-4 h-4" />
            View Plans & Upgrade
          </button>

          <button
            onClick={onClose}
            className="w-full mt-3 py-2 text-sm text-gray-500 hover:text-gray-700 transition"
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}
