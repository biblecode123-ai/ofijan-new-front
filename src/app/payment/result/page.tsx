"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { paymentApi } from "@/shared/lib/apiClient";
import { useAuth } from "@/shared/contexts/AuthContext";
import { trackPurchase } from "@/shared/lib/analytics";

/**
 * Chapa return page — the `return_url` every checkout is opened with, and the
 * page the backend callback redirects to. It never trusts the query string:
 * `tx_ref` is only a lookup hint, and the status shown comes from the
 * server-side `payments/chapa/verify` call that also unlocks Premium.
 */

type PaymentState =
  | "loading"
  | "success"
  | "pending"
  | "failed"
  | "reversed"
  | "unauthenticated"
  | "error";

interface PaymentSummary {
  amount?: number | string;
  plan_name?: string;
  status?: string;
}

const MAX_AUTO_CHECKS = 3;
const AUTO_CHECK_DELAY_MS = 4000;

function PaymentResultContent() {
  const searchParams = useSearchParams();
  const txRef = searchParams.get("tx_ref") || searchParams.get("trx_ref");
  const { refreshUser } = useAuth();
  // Held in a ref so a new refreshUser identity never re-runs verification.
  const refreshUserRef = useRef(refreshUser);
  refreshUserRef.current = refreshUser;
  const loginHref = `/login?redirect=${encodeURIComponent(
    `/payment/result${txRef ? `?tx_ref=${encodeURIComponent(txRef)}` : ""}`,
  )}`;

  const [state, setState] = useState<PaymentState>("loading");
  const [message, setMessage] = useState("Confirming your payment with Chapa…");
  const [payment, setPayment] = useState<PaymentSummary | null>(null);
  const [checking, setChecking] = useState(false);
  const autoChecks = useRef(0);
  const purchaseTrackedRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const check = useCallback(
    async (silent = false) => {
      if (!txRef) {
        setState("error");
        setMessage(
          "This payment link is missing its transaction reference. Open Premium to check your payment status.",
        );
        return;
      }

      if (!silent) {
        setChecking(true);
        setState("loading");
        setMessage("Confirming your payment with Chapa…");
      }

      const res = await paymentApi.verifyChapa(txRef);
      setChecking(false);

      if (!res?.success) {
        if (res?.status === 401) {
          setState("unauthenticated");
          setMessage(
            "Log in with the account you paid with so we can confirm this payment.",
          );
          return;
        }

        setState("error");
        setMessage(
          res?.message ||
            "We couldn't confirm this payment right now. If you were charged, it is safe — try again in a moment.",
        );
        return;
      }

      const data = res.data ?? {};
      setPayment((data.payment as PaymentSummary) ?? null);
      const status = String(data.status || "").toLowerCase();

      if (status === "success") {
        setState("success");
        setMessage("Payment confirmed — Premium is now active on your account.");
        // Record revenue only after the backend has verified Chapa's success.
        // sessionStorage prevents repeat purchase events on refresh/re-check.
        const amount = Number(data.payment?.amount);
        if (txRef && !purchaseTrackedRef.current && Number.isFinite(amount) && amount > 0) {
          purchaseTrackedRef.current = true;
          const purchaseKey = `ofijan_ga4_purchase_${txRef}`;
          try {
            if (!sessionStorage.getItem(purchaseKey)) {
              trackPurchase(txRef, amount, data.payment?.plan_name);
              sessionStorage.setItem(purchaseKey, "1");
            }
          } catch {
            // Analytics storage is optional and must never block payment confirmation.
            trackPurchase(txRef, amount, data.payment?.plan_name);
          }
        }
        // Pull the fresh is_premium flag so the rest of the site unlocks now.
        void refreshUserRef.current().catch(() => undefined);
        return;
      }

      if (status === "refunded" || status === "reversed") {
        setState("reversed");
        setMessage(
          res.message ||
            "Chapa reports that this payment was refunded or reversed, so Premium is no longer active.",
        );
        return;
      }

      if (status === "failed" || status === "cancelled" || status === "canceled") {
        setState("failed");
        setMessage(
          res.message ||
            (data.retry_available
              ? "This attempt was not completed and you were not charged."
              : "Chapa reports this payment as not completed and you were not charged."),
        );
        return;
      }

      // Pending: Chapa has not finalized the transaction yet. Ask again a few
      // times automatically, then let the student refresh manually.
      setState("pending");
      setMessage(
        "Chapa hasn't confirmed this payment yet. If you just finished paying, it can take a moment.",
      );

      if (autoChecks.current < MAX_AUTO_CHECKS) {
        autoChecks.current += 1;
        timer.current = setTimeout(() => {
          void check(true);
        }, AUTO_CHECK_DELAY_MS);
      }
    },
    [txRef],
  );

  useEffect(() => {
    void check(true);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [check]);

  const amountLabel =
    payment?.amount != null && payment.amount !== ""
      ? `${payment.amount} ETB`
      : null;

  const tone =
    state === "success"
      ? { ring: "bg-emerald-50 text-emerald-600", icon: <CheckCircle2 className="w-9 h-9" /> }
      : state === "failed" || state === "reversed"
        ? { ring: "bg-red-50 text-red-600", icon: <XCircle className="w-9 h-9" /> }
        : state === "pending"
          ? { ring: "bg-amber-50 text-amber-600", icon: <Clock className="w-9 h-9" /> }
          : state === "loading"
            ? { ring: "bg-purple-50 text-[#594fb6]", icon: <Loader2 className="w-9 h-9 animate-spin" /> }
            : { ring: "bg-gray-100 text-gray-500", icon: <ShieldCheck className="w-9 h-9" /> };

  const title =
    state === "success"
      ? "Premium unlocked"
      : state === "pending"
        ? "Payment not confirmed yet"
        : state === "failed"
          ? "Payment not completed"
          : state === "reversed"
            ? "Payment refunded"
            : state === "unauthenticated"
              ? "Log in to confirm"
              : state === "loading"
                ? "Confirming payment"
                : "We couldn't confirm this payment";

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white rounded-3xl border border-gray-100 shadow-sm p-7 sm:p-9 text-center">
        <div
          className={`mx-auto mb-5 w-16 h-16 rounded-2xl flex items-center justify-center ${tone.ring}`}
        >
          {tone.icon}
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
          {title}
        </h1>
        <p className="mt-2 text-sm text-gray-600 leading-relaxed">{message}</p>

        {(amountLabel || payment?.plan_name) && (
          <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-3 text-left text-xs text-gray-600 space-y-1">
            {payment?.plan_name && (
              <p>
                Plan:{" "}
                <span className="font-bold text-gray-900">{payment.plan_name}</span>
              </p>
            )}
            {amountLabel && (
              <p>
                Amount: <span className="font-bold text-gray-900">{amountLabel}</span>
              </p>
            )}
            {txRef && (
              <p className="break-all">
                Reference: <span className="font-mono text-[11px] text-gray-700">{txRef}</span>
              </p>
            )}
          </div>
        )}

        <div className="mt-7 space-y-3">
          {state === "success" && (
            <Link
              href="/student/premium"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#594fb6] to-[#463c9b] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:from-[#4d43a8] hover:to-[#3f3594]"
            >
              Go to Premium
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}

          {(state === "pending" ||
            state === "failed" ||
            state === "error" ||
            state === "reversed") && (
            <button
              type="button"
              onClick={() => {
                autoChecks.current = MAX_AUTO_CHECKS;
                void check(false);
              }}
              disabled={checking}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#463c9b] disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
              Check payment again
            </button>
          )}

          {state === "unauthenticated" && (
            <Link
              href={loginHref}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#463c9b]"
            >
              Log in
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}

          <Link
            href="/student/premium"
            className="w-full inline-flex items-center justify-center rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:border-[#594fb6]/50 hover:text-[#594fb6]"
          >
            {state === "failed" || state === "reversed"
              ? "Back to Premium plans"
              : "View my subscription"}
          </Link>
        </div>

        <p className="mt-6 text-[11px] text-gray-400 leading-relaxed">
          Payments are processed by Chapa. Ofijan never stores your card or wallet details.
        </p>
      </div>
    </main>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-gray-50 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#594fb6]" />
        </main>
      }
    >
      <PaymentResultContent />
    </Suspense>
  );
}
