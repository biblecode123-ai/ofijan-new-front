"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Crown,
  BookOpen,
  Lock,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { Skeleton } from "@shared/components/Skeleton";
import { paymentApi } from "@shared/lib/apiClient";

/**
 * Personalized Premium opportunity — "how much would Premium unlock for ME?"
 *
 * Every number comes from GET /api/v1/premium/opportunity, which computes them
 * from the authenticated student's own department: Premium exams, total
 * questions, the 5-question preview subtraction, the configured price and the
 * current payment state. Nothing here is hardcoded or derived on the client.
 */
interface Opportunity {
  department: { id: number | string; name: string } | null;
  has_department: boolean;
  premium_active: boolean;
  is_tutorial?: boolean;
  premium_available: boolean;
  eligibility_message: string | null;
  exams_count: number;
  total_questions: number;
  preview_per_exam: number;
  preview_questions: number;
  additional_questions: number;
  price: {
    plan_id: number | string;
    name: string;
    amount: number;
    currency: string;
    duration_days: number;
  } | null;
  payment: {
    status: string | null;
    pending: boolean;
    rejected: boolean;
    expired: boolean;
    last_payment_at: string | null;
  };
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white rounded-xl border border-line px-4 py-3 text-center">
      <p className="text-2xl font-bold text-primary">{value}</p>
      <p className="text-xs text-ink-soft mt-0.5">{label}</p>
    </div>
  );
}

export default function PremiumOpportunityCard() {
  const [data, setData] = useState<Opportunity | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    paymentApi
      .getPremiumOpportunity()
      .then((res) => {
        if (!cancelled) setData(res as Opportunity);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // A failed summary must never block the dashboard — it simply does not render.
  if (failed) return null;

  if (!data) {
    return (
      <div className="bg-white rounded-2xl border border-line shadow-sm p-6 space-y-3">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  const deptName = data.department?.name;
  const hasExams = data.exams_count > 0;

  // Department not selected yet — the backend cannot personalize anything.
  if (!data.has_department) {
    return (
      <div className="bg-primary/5 rounded-2xl p-6 border border-primary/10">
        <h2 className="text-lg font-bold text-ink flex items-center gap-2 mb-2">
          <Crown className="w-5 h-5 text-primary" /> Ofijan Premium
        </h2>
        <p className="text-sm text-ink-soft">
          Select your department to see exactly how many Premium examinations
          and questions you can unlock.
        </p>
        <Link
          href="/student/profile"
          className="inline-block mt-4 px-5 py-2.5 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-lg transition"
        >
          Select your department
        </Link>
      </div>
    );
  }

  // ── Already Premium (approved and valid) ────────────────────────────────
  if (data.premium_active || data.is_tutorial) {
    return (
      <div className="bg-primary/5 rounded-2xl p-6 border border-primary/10">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-2 rounded-full bg-primary text-white">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-ink">
            You&apos;re enjoying Ofijan Premium!
          </h2>
        </div>
        {hasExams ? (
          <p className="text-sm text-ink-soft">
            You currently have full access to all{" "}
            <span className="font-bold text-ink">{data.exams_count}</span>{" "}
            Premium {data.exams_count === 1 ? "examination" : "examinations"} (
            {data.total_questions} questions) in your department
            {deptName ? `, ${deptName}` : ""}.
          </p>
        ) : (
          <p className="text-sm text-ink-soft">
            Your department has no Premium examinations published yet. You keep
            full access to everything as soon as new ones are added.
          </p>
        )}
      </div>
    );
  }

  // ── Free / pending / rejected / expired ─────────────────────────────────
  const statusNotice = data.payment.pending
    ? {
        icon: Clock,
        tone: "bg-amber-50 border-amber-200 text-amber-800",
        text: "Your Premium payment is awaiting approval. You will get full access as soon as an administrator approves your receipt.",
      }
    : data.payment.rejected
      ? {
          icon: AlertTriangle,
          tone: "bg-red-50 border-red-200 text-red-800",
          text: "Your last Premium payment was not approved. You can review the receipt and submit it again.",
        }
      : data.payment.expired
        ? {
            icon: AlertTriangle,
            tone: "bg-amber-50 border-amber-200 text-amber-800",
            text: "Your Premium subscription has expired. Renew to keep full access to these examinations.",
          }
        : null;

  const ctaLabel = data.payment.expired
    ? "Renew Premium"
    : data.payment.pending
      ? "View payment status"
      : "Upgrade to Premium";

  return (
    <div className="bg-white rounded-2xl border border-line shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-primary to-primary-dark px-6 py-5">
        <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          Unlock Your Full Learning Potential with Ofijan Premium!
        </h2>
      </div>

      <div className="p-6 space-y-5">
        {statusNotice && (
          <div
            className={`flex items-start gap-2 border rounded-xl px-4 py-3 text-sm ${statusNotice.tone}`}
          >
            <statusNotice.icon className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{statusNotice.text}</span>
          </div>
        )}

        {!data.premium_available ? (
          <p className="text-sm text-ink-soft">
            {data.eligibility_message ||
              "Premium is not available yet for this department."}
          </p>
        ) : !hasExams ? (
          <p className="text-sm text-ink-soft">
            There are no Premium examinations published in{" "}
            {deptName ? `${deptName}` : "your department"} yet. Everything
            currently published stays free — we will show your Premium
            opportunity here as soon as Premium examinations are added.
          </p>
        ) : (
          <>
            <p className="text-sm text-ink-soft">
              Your department currently has{" "}
              <span className="font-bold text-ink">{data.exams_count}</span>{" "}
              Premium{" "}
              {data.exams_count === 1 ? "examination" : "examinations"}{" "}
              {deptName ? `(${deptName})` : ""} available.
            </p>

            <p className="text-sm text-ink-soft">
              You can preview the first {data.preview_per_exam} questions of
              each examination for free. Subscribe to Ofijan Premium to unlock
              all{" "}
              <span className="font-bold text-ink">{data.total_questions}</span>{" "}
              questions across them.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Stat label="Premium exams" value={data.exams_count} />
              <Stat label="Questions in total" value={data.total_questions} />
              <Stat
                label="Extra questions unlocked"
                value={data.additional_questions}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" />
                Free preview: {data.preview_questions} questions
              </span>
              <span className="inline-flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                Premium: all {data.total_questions} questions
              </span>
            </div>

            {data.price && (
              <p className="text-sm text-ink">
                <span className="font-bold text-primary text-xl">
                  {data.price.amount} {data.price.currency}
                </span>{" "}
                <span className="text-ink-soft">
                  / {data.price.duration_days} days · {data.price.name}
                </span>
              </p>
            )}

            <Link
              href="/student/premium"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-xl transition"
            >
              <Crown className="w-4 h-4" />
              {ctaLabel}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
