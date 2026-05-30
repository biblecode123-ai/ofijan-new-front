"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Check,
  X,
  Zap,
  Crown,
  Sparkles,
  Shield,
  BookOpen,
  Gamepad2,
  BarChart3,
  MessageCircle,
  Star,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { paymentAPI } from "../lib/apiClient";
import Footer from "../components/Footer";
import { useAuth } from "../contexts/AuthContext";

interface PlanData {
  id: number;
  name: string;
  price: number;
  currency: string;
  duration_days: number;
  billing_cycle: string;
  is_premium: boolean;
  description: string | null;
  is_active: boolean;
  features: Record<string, any>;
}

// Default features for Free vs Premium when API doesn't provide feature_limits
const FREE_FEATURES = [
  { text: "Access to 5 free exams per day", included: true },
  { text: "Study mode for all categories", included: true },
  { text: "Basic progress tracking", included: true },
  { text: "Daily quiz access", included: true },
  { text: "Leaderboard participation", included: true },
  { text: "Unlimited exam access", included: false },
  { text: "Gaming mode", included: false },
  { text: "Detailed explanations", included: false },
  { text: "Advanced analytics & reports", included: false },
  { text: "Priority support", included: false },
  { text: "Ad-free experience", included: false },
];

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

const FAQ_ITEMS = [
  {
    question: "How does the Free plan work?",
    answer:
      "The Free plan gives you access to a limited number of exams per day across all categories. You can use study mode and track basic progress, but some features like Gaming mode and detailed explanations are reserved for Premium users.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "We accept payment through Telebirr, CBE Birr, and bank transfers. After selecting the Premium plan, you'll be guided through the payment process with your preferred method.",
  },
  {
    question: "Can I cancel my subscription?",
    answer:
      "Yes! Your Premium subscription is billed yearly. You can cancel at any time, and you'll continue to have access until your current billing period ends.",
  },
  {
    question: "Is there a student discount?",
    answer:
      "Our pricing is already designed to be affordable for Ethiopian students. At just 200 ETB per year, it's less than 1 ETB per day for unlimited access to all exam preparation resources.",
  },
  {
    question: "What happens when my subscription expires?",
    answer:
      "When your Premium subscription expires, your account will revert to the Free plan. All your progress, scores, and history will be preserved — you just won't have access to Premium-only features until you renew.",
  },
];

export default function PricingPage() {
  const [plans, setPlans] = useState<PlanData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [billingAnimation, setBillingAnimation] = useState(false);

  useEffect(() => {
    async function fetchPlans() {
      try {
        setLoading(true);
        const res = await paymentAPI.getPlans();
        const rawPlans = (res as any)?.data || (res as any)?.plans || [];
        if (Array.isArray(rawPlans) && rawPlans.length > 0) {
          setPlans(rawPlans);
        } else {
          // Fallback plans if API returns empty
          setPlans([
            {
              id: 1,
              name: "Free",
              price: 0,
              currency: "ETB",
              duration_days: 365,
              billing_cycle: "yearly",
              is_premium: false,
              description: "Get started with basic exam preparation",
              is_active: true,
              features: {},
            },
            {
              id: 2,
              name: "Premium",
              price: 200,
              currency: "ETB",
              duration_days: 365,
              billing_cycle: "yearly",
              is_premium: true,
              description: "Unlock the full power of Ofijan",
              is_active: true,
              features: {},
            },
          ]);
        }
      } catch (err) {
        console.warn("Failed to fetch plans, using defaults:", err);
        setPlans([
          {
            id: 1,
            name: "Free",
            price: 0,
            currency: "ETB",
            duration_days: 365,
            billing_cycle: "yearly",
            is_premium: false,
            description: "Get started with basic exam preparation",
            is_active: true,
            features: {},
          },
          {
            id: 2,
            name: "Premium",
            price: 200,
            currency: "ETB",
            duration_days: 365,
            billing_cycle: "yearly",
            is_premium: true,
            description: "Unlock the full power of Ofijan",
            is_active: true,
            features: {},
          },
        ]);
      } finally {
        setLoading(false);
      }
    }
    fetchPlans();
  }, []);

  // Trigger animation on mount
  useEffect(() => {
    const timer = setTimeout(() => setBillingAnimation(true), 300);
    return () => clearTimeout(timer);
  }, []);

  const freePlan = plans.find((p) => !p.is_premium) || plans[0];
  const premiumPlan = plans.find((p) => p.is_premium) || plans[1];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
          <p className="text-gray-400 text-lg">Loading plans...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 pt-24 pb-16 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-80 h-80 bg-purple-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/3 rounded-full blur-[120px]" />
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
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">
            Choose Your{" "}
            <span className="bg-gradient-to-r from-primary via-purple-400 to-primary-light bg-clip-text text-transparent">
              Learning Plan
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Start free and upgrade when you&apos;re ready. Get unlimited access
            to all exams, gaming mode, and advanced analytics.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto mb-20">
          {/* Free Plan Card */}
          {freePlan && (
            <div
              className={`relative bg-gray-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 lg:p-10 transition-all duration-700 delay-100 hover:border-white/20 hover:shadow-xl hover:shadow-black/20 group ${
                billingAnimation
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-12"
              }`}
            >
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gray-800 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <BookOpen className="w-6 h-6 text-gray-300" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white">
                      {freePlan.name}
                    </h3>
                    <p className="text-sm text-gray-500">For getting started</p>
                  </div>
                </div>
                <p className="text-gray-400 text-sm leading-relaxed">
                  {freePlan.description ||
                    "Perfect for exploring the platform and basic exam preparation."}
                </p>
              </div>

              <div className="mb-8">
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-bold text-white">Free</span>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  No credit card required
                </p>
              </div>

              <Link
                href="/register"
                className="block w-full py-4 px-6 text-center bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-semibold rounded-2xl transition-all duration-300 mb-8 group/btn"
              >
                <span className="flex items-center justify-center gap-2">
                  Get Started
                  <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </span>
              </Link>

              <div className="space-y-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  What&apos;s included
                </p>
                {FREE_FEATURES.map((feature, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    {feature.included ? (
                      <div className="w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3 h-3 text-green-400" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <X className="w-3 h-3 text-gray-600" />
                      </div>
                    )}
                    <span
                      className={`text-sm ${
                        feature.included ? "text-gray-300" : "text-gray-600"
                      }`}
                    >
                      {feature.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Premium Plan Card */}
          {premiumPlan && (
            <div
              className={`relative bg-gradient-to-br from-primary/10 via-gray-900/80 to-purple-900/10 backdrop-blur-xl border-2 border-primary/30 rounded-3xl p-8 lg:p-10 transition-all duration-700 delay-200 hover:border-primary/50 hover:shadow-2xl hover:shadow-primary/10 group ${
                billingAnimation
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-12"
              }`}
            >
              {/* Popular badge */}
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <div className="px-6 py-1.5 bg-gradient-to-r from-primary to-purple-500 rounded-full text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-primary/30 flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5" />
                  Most Popular
                </div>
              </div>

              <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-primary to-purple-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg shadow-primary/20">
                    <Crown className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white">
                      {premiumPlan.name}
                    </h3>
                    <p className="text-sm text-primary-light">
                      Full access to everything
                    </p>
                  </div>
                </div>
                <p className="text-gray-400 text-sm leading-relaxed">
                  {premiumPlan.description ||
                    "Unlock unlimited exams, gaming mode, and advanced analytics for the best preparation experience."}
                </p>
              </div>

              <div className="mb-8">
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-bold text-white">
                    {premiumPlan.price.toLocaleString()}
                  </span>
                  <span className="text-xl text-gray-400 ml-1">
                    {premiumPlan.currency}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  per year •{" "}
                  <span className="text-primary">
                    less than{" "}
                    {Math.ceil(premiumPlan.price / 365).toLocaleString()} ETB/day
                  </span>
                </p>
              </div>

              <Link
                href="/register"
                className="block w-full py-4 px-6 text-center bg-gradient-to-r from-primary to-purple-600 hover:from-primary-dark hover:to-purple-700 text-white font-bold rounded-2xl transition-all duration-300 mb-8 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:scale-[1.02] group/btn"
              >
                <span className="flex items-center justify-center gap-2">
                  <Zap className="w-5 h-5" />
                  Upgrade to Premium
                  <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </span>
              </Link>

              <div className="space-y-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Everything in Free, plus
                </p>
                {PREMIUM_FEATURES.map((feature, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-primary" />
                    </div>
                    <span className="text-sm text-gray-300">{feature.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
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
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Why Go Premium?
            </h2>
            <p className="text-gray-400 max-w-xl mx-auto">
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
                gradient: "from-blue-500/20 to-cyan-500/20",
                iconColor: "text-cyan-400",
              },
              {
                icon: <BarChart3 className="w-7 h-7" />,
                title: "Advanced Analytics",
                description:
                  "Track your performance with detailed reports, topic breakdowns, and improvement trends",
                gradient: "from-emerald-500/20 to-green-500/20",
                iconColor: "text-emerald-400",
              },
              {
                icon: <BookOpen className="w-7 h-7" />,
                title: "Unlimited Exams",
                description:
                  "Access every exam across all categories without daily limits — practice as much as you want",
                gradient: "from-purple-500/20 to-pink-500/20",
                iconColor: "text-purple-400",
              },
              {
                icon: <Shield className="w-7 h-7" />,
                title: "Ad-Free & Priority",
                description:
                  "Enjoy an uninterrupted study experience with zero ads and priority customer support",
                gradient: "from-amber-500/20 to-orange-500/20",
                iconColor: "text-amber-400",
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="group bg-gray-900/40 backdrop-blur-sm border border-white/5 hover:border-white/10 rounded-2xl p-6 transition-all duration-300 hover:bg-gray-900/60"
              >
                <div
                  className={`w-14 h-14 bg-gradient-to-br ${item.gradient} rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}
                >
                  <div className={item.iconColor}>{item.icon}</div>
                </div>
                <h3 className="text-lg font-bold text-white mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Social Proof Bar */}
        <div
          className={`mb-20 transition-all duration-700 delay-400 ${
            billingAnimation
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-12"
          }`}
        >
          <div className="bg-gray-900/40 backdrop-blur-sm border border-white/5 rounded-2xl p-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { value: "10,000+", label: "Active Students" },
                { value: "95%", label: "Success Rate" },
                { value: "500+", label: "Exams Available" },
                { value: "4.9/5", label: "Student Rating" },
              ].map((stat, idx) => (
                <div key={idx}>
                  <div className="text-2xl sm:text-3xl font-bold text-white mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-500">{stat.label}</div>
                </div>
              ))}
            </div>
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
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-gray-400">
              Everything you need to know about our plans
            </p>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((faq, idx) => (
              <div
                key={idx}
                className="bg-gray-900/40 backdrop-blur-sm border border-white/5 rounded-2xl overflow-hidden transition-all duration-300 hover:border-white/10"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between px-6 py-5 text-left group"
                  id={`faq-trigger-${idx}`}
                >
                  <span className="text-white font-medium pr-4">
                    {faq.question}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-full bg-white/5 flex items-center justify-center flex-shrink-0 transition-all duration-300 ${
                      openFaq === idx ? "rotate-45 bg-primary/20" : ""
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
                  className={`overflow-hidden transition-all duration-300 ${
                    openFaq === idx ? "max-h-48 pb-5" : "max-h-0"
                  }`}
                >
                  <p className="px-6 text-sm text-gray-400 leading-relaxed">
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
          <div className="bg-gradient-to-br from-primary/10 via-gray-900/60 to-purple-900/10 backdrop-blur-xl border border-primary/20 rounded-3xl p-10 lg:p-14 max-w-4xl mx-auto">
            <div className="flex items-center justify-center gap-1 mb-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className="w-5 h-5 text-yellow-400 fill-yellow-400"
                />
              ))}
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ready to Ace Your Exams?
            </h2>
            <p className="text-gray-400 max-w-lg mx-auto mb-8 text-lg">
              Join thousands of students who have improved their scores with
              Ofijan. Start for free, upgrade when you&apos;re ready.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register"
                className="px-8 py-4 bg-gradient-to-r from-primary to-purple-600 hover:from-primary-dark hover:to-purple-700 text-white font-bold rounded-2xl transition-all duration-300 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:scale-105 flex items-center gap-2"
              >
                <Zap className="w-5 h-5" />
                Start Free Today
              </Link>
              <Link
                href="/exams"
                className="px-8 py-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-semibold rounded-2xl transition-all duration-300 flex items-center gap-2"
              >
                Browse Exams
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
