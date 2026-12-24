"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Check,
  Zap,
  Crown,
  Sparkles,
  Shield,
  BookOpen,
  Gamepad2,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import { paymentApi } from "../lib/apiClient";
import { PRICING_FAQ_ITEMS as FAQ_ITEMS } from "../lib/pricingFaq";
import type { PricingPlan } from "../lib/pricingServer";
import { useAuth } from "../contexts/AuthContext";
import { isPaidPlan } from "../lib/plans";
import { premiumUnavailableMessage } from "../lib/accessRules";
import { usePremiumAvailability } from "../hooks/usePremiumAvailability";

type PlanData = PricingPlan;

/** "for 365 days", "for 1 year" style label from the plan's own duration. */
function durationLabel(plan: PlanData): string | null {
  const days = Number(plan.duration_days);
  if (!Number.isFinite(days) || days <= 0) return null;
  if (days % 365 === 0) {
    const years = days / 365;
    return `for ${years} year${years === 1 ? "" : "s"}`;
  }
  if (days % 30 === 0) {
    const months = days / 30;
    return `for ${months} month${months === 1 ? "" : "s"}`;
  }
  return `for ${days} days`;
}

// Premium plan features (fallback when the API doesn't provide feature_limits).
// There is deliberately no free-plan card: the free tier is the default
// account state for non-premium users, not a purchasable payment plan.
const PREMIUM_FEATURES = [
  { text: "Unlimited exam access", included: true },
  { text: "All study modes unlocked", included: true },
  { text: "Full progress tracking & analytics", included: true },
  { text: "Daily quiz access", included: true },
  { text: "Leaderboard participation", included: true },
  { text: "Gaming mode for all exams", included: true },
  { text: "Detailed answer explanations", included: true },
  { text: "Advanced performance reports", included: true },
  { text: "Ad-free experience", included: true },
  { text: "Priority support via Telegram", included: true },
  { text: "Early access to new features", included: true },
];



export default function PricingPage({ initialPlans }: { initialPlans?: PlanData[] }) {
  const { isLoggedIn } = useAuth();
  // Logged-in students whose department is below the Premium question
  // threshold get the "not available yet" notice instead of the upgrade CTA.
  const { availability: premiumAvailability, ineligible: premiumIneligible } =
    usePremiumAvailability();
  // Plans come from the server when it could reach the backend, so the price
  // is in the first HTML; otherwise they load here as before.
  const [plans, setPlans] = useState<PlanData[]>(initialPlans ?? []);
  const [loading, setLoading] = useState(!initialPlans);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  // Content is visible from the first paint; the old fade-in started every
  // section at opacity 0 and delayed the largest paint.
  const billingAnimation = true;

  useEffect(() => {
    if (initialPlans) return;
    async function fetchPlans() {
      try {
        setLoading(true);
        const [planRes] = await Promise.allSettled([paymentApi.getPlans()]);

        if (planRes.status === 'fulfilled') {
          const rawPlans = (planRes.value as any)?.data || (planRes.value as any)?.plans || [];
          if (Array.isArray(rawPlans) && rawPlans.length > 0) {
            setPlans(rawPlans);
          } else {
            setError("No pricing plans available. Please contact support.");
          }
        } else {
          setError("Failed to load pricing. Please try again later.");
        }

      } catch {
        setError("Failed to load pricing. Please try again later.");
      } finally {
        setLoading(false);
      }
    }
    fetchPlans();
  }, [initialPlans]);

  // Only paid plans are shown — the free tier is the default state for
  // non-premium accounts, not a plan users pay for.
  const paidPlans = plans.filter(isPaidPlan);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/[0.03] via-white to-primary/[0.03] pt-10 sm:pt-14 pb-16 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/[0.06] rounded-full blur-[120px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div
          className={`text-center mb-16 transition-all duration-700 ${
            billingAnimation
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-8"
          }`}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-full text-primary text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4" />
            Simple, transparent pricing
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
            Choose Your{" "}
            <span className="bg-gradient-to-r from-primary to-primary-dark bg-clip-text text-transparent">
              Learning Plan
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-500 max-w-2xl mx-auto leading-relaxed">
            Get unlimited access
            to all exams, gaming mode, and advanced analytics.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto mb-20">
          {/* Plan Cards */}
          {loading && (
            <div
              aria-hidden="true"
              className="h-[22rem] rounded-3xl border-2 border-primary/10 bg-white/70 animate-pulse md:col-start-1 lg:col-start-2"
            />
          )}
          {!loading && paidPlans.length === 0 && (
            <div className="bg-white border border-dashed border-gray-200 rounded-3xl p-12 text-center col-span-full">
              <p className="text-gray-500">{error || "No pricing plans available at the moment."}</p>
            </div>
          )}
          {paidPlans.map((plan) => (
            <div
              key={plan.id}
              className={`relative bg-gradient-to-br from-primary/5 via-white to-primary/[0.02] border-2 border-primary/30 rounded-3xl p-8 lg:p-10 transition-all duration-700 delay-200 hover:border-primary/50 hover:shadow-2xl hover:shadow-primary/10 group ${
                billingAnimation
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-12"
              }`}
            >
              {/* Optional: Popular badge for premium plans */}
              {plan.is_premium && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <div className="px-6 py-1.5 bg-gradient-to-r from-primary to-primary-dark rounded-full text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-primary/30 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5" />
                    Popular
                  </div>
                </div>
              )}

              <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-primary to-primary-dark rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg shadow-primary/20">
                    <Crown className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      {plan.name}
                    </h2>
                  </div>
                </div>
                <p className="text-gray-500 text-sm leading-relaxed">
                  {plan.description || "Enjoy our plan features."}
                </p>
              </div>

              <div className="mb-8">
                <div className="flex items-baseline gap-1">
                  <span className="font-display text-5xl font-bold text-ink">
                    {Number.isFinite(Number(plan.price))
                      ? Number(plan.price).toLocaleString()
                      : plan.price}
                  </span>
                  <span className="text-xl text-ink-soft ml-1">
                    {plan.currency || "ETB"}
                  </span>
                </div>
                {durationLabel(plan) && (
                  <p className="mt-2 text-sm font-medium text-ink-soft">{durationLabel(plan)}</p>
                )}
              </div>

              {plan.is_premium && premiumIneligible && isLoggedIn ? (
                <div className="block w-full py-4 px-6 text-center bg-amber-50 border border-amber-200 rounded-2xl mb-8">
                  <p className="text-sm text-amber-800 leading-relaxed font-medium">
                    {premiumAvailability?.message ||
                      premiumUnavailableMessage(premiumAvailability?.min_questions)}
                  </p>
                </div>
              ) : (
                <Link
                  href={isLoggedIn ? "/student/premium" : "/register"}
                  className="block w-full py-4 px-6 text-center bg-gradient-to-r from-primary to-primary-dark hover:from-primary-dark hover:to-primary text-white font-bold rounded-2xl transition-all duration-300 mb-8 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:scale-[1.02] group/btn"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Zap className="w-5 h-5" />
                    {plan.is_premium ? "Upgrade to Premium" : "Select Plan"}
                    <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                  </span>
                </Link>
              )}
            </div>
          ))}
        </div>

        {/* Feature Highlights */}
        <div
          className={`mb-20 transition-all duration-700 delay-300 ${
            billingAnimation
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-12"
          }`}
        >
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Why Go Premium?
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Premium unlocks powerful features that accelerate your exam
              preparation
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 max-w-6xl mx-auto">
            {[
              {
                icon: <Gamepad2 className="w-7 h-7" />,
                title: "Gaming Mode",
                description:
                  "Learn through interactive game-based questions that make studying fun and engaging",
                gradient: "from-primary/10 to-primary/5",
                iconColor: "text-primary",
              },
              {
                icon: <BarChart3 className="w-7 h-7" />,
                title: "Advanced Analytics",
                description:
                  "Track your performance with detailed reports, topic breakdowns, and improvement trends",
                gradient: "from-primary/10 to-primary/5",
                iconColor: "text-primary",
              },
              {
                icon: <BookOpen className="w-7 h-7" />,
                title: "Unlimited Exams",
                description:
                  "Practise without the free tier's daily limit, as much as you want",
                gradient: "from-primary/10 to-primary/5",
                iconColor: "text-primary",
              },
              {
                icon: <Shield className="w-7 h-7" />,
                title: "Ad-Free & Priority",
                description:
                  "Enjoy an uninterrupted study experience with zero ads and priority customer support",
                gradient: "from-primary/10 to-primary/5",
                iconColor: "text-primary",
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="group bg-white border border-gray-200 hover:border-primary/30 rounded-2xl p-6 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5"
              >
                <div
                  className={`w-14 h-14 bg-gradient-to-br ${item.gradient} rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}
                >
                  <div className={item.iconColor}>{item.icon}</div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Section */}
        <div
          className={`max-w-3xl mx-auto mb-20 transition-all duration-700 delay-500 ${
            billingAnimation
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-12"
          }`}
        >
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-gray-500">
              Everything you need to know about our plans
            </p>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((faq, idx) => (
              <div
                key={idx}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden transition-all duration-300 hover:border-primary/30"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between px-6 py-5 text-left group"
                  id={`faq-trigger-${idx}`}
                  aria-expanded={openFaq === idx}
                  aria-controls={`faq-panel-${idx}`}
                >
                  <span className="text-gray-900 font-medium pr-4">
                    {faq.question}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-full bg-primary/5 flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                      openFaq === idx ? "rotate-45 bg-primary/10" : ""
                    }`}
                  >
                    <span
                      className={`text-lg ${
                        openFaq === idx ? "text-primary" : "text-gray-400"
                      }`}
                    >
                      +
                    </span>
                  </div>
                </button>
                <div
                  id={`faq-panel-${idx}`}
                  role="region"
                  aria-labelledby={`faq-trigger-${idx}`}
                  className={`overflow-hidden transition-all duration-300 ${
                    openFaq === idx ? "max-h-48 pb-5" : "max-h-0"
                  }`}
                >
                  <p className="px-6 text-sm text-gray-500 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div
          className={`text-center transition-all duration-700 delay-[600ms] ${
            billingAnimation
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-12"
          }`}
        >
          <div className="bg-gradient-to-br from-primary/5 via-white to-primary/5 border border-primary/20 rounded-3xl p-10 lg:p-14 max-w-4xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Ready to Ace Your Exams?
            </h2>
            <p className="text-gray-500 max-w-lg mx-auto mb-8 text-lg">
              Start practising Exit Exam and NGAT questions for free. Create your
              account today and upgrade when you&apos;re ready.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="px-8 py-4 bg-gradient-to-r from-primary to-primary-dark hover:from-primary-dark hover:to-primary text-white font-bold rounded-2xl transition-all duration-300 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:scale-105 flex items-center gap-2"
              >
                <Zap className="w-5 h-5" />
                Create Account
              </Link>
              <Link
                href="/exams"
                className="px-8 py-4 bg-white border border-gray-200 hover:border-primary/30 text-gray-700 font-semibold rounded-2xl transition-all duration-300 flex items-center gap-2"
              >
                Browse Exams
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
