"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clock, ChevronRight, AlertTriangle } from "lucide-react";
import { paymentApi } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  resolvePendingBannerState,
  type PaymentBannerState,
  type PaymentBannerVariant,
} from "@shared/lib/pendingPaymentStatus";

/** How often to re-check while a payment needs attention (60s). */
const POLL_INTERVAL_MS = 60_000;

interface PendingPaymentBannerProps {
  /**
   * Bump this key to force a re-fetch (e.g. after a successful proof upload)
   * without unmounting the component.
   */
  refreshKey?: number;
  /**
   * Called with the payment needing student action (pending, rejected, or
   * re-upload-requested), or null — so parent pages can react, e.g.
   * StudentProfile swaps its "Upgrade to Premium" CTA for a "View Payment
   * Status" link while a payment needs attention.
   */
  onPendingChange?: (payment: any | null) => void;
  /**
   * Set to `false` to skip the fetch entirely (e.g. when the banner is
   * rendered on a public page). Defaults to `true`. Independently of this
   * prop, the banner also refuses to fetch while the user is signed out.
   */
  enabled?: boolean;
  /**
   * Which states this instance may show:
   * - `"auto"` (default): pending-verification wins, else re-upload.
   * - `"pending"`: only the amber pending-verification banner.
   * - `"reupload"`: only the rose "receipt needs re-upload" banner, driven
   *   by `paymentApi.getMyPayments` (skips the pending endpoint entirely),
   *   with its CTA linking to the re-upload step on /student/premium.
   */
  variant?: PaymentBannerVariant;
  /** Extra classes for layout context (e.g. "mx-4" on the profile page). */
  className?: string;
}  /**
   * Self-fetches paymentApi.getMyPendingPayment() + paymentApi.getMyPayments()
   * so it can be dropped into any student page; returns null when nothing
   * needs attention.
   */
export default function PendingPaymentBanner({
  refreshKey = 0,
  enabled = true,
  variant = "auto",
  onPendingChange,
  className = "",
}: PendingPaymentBannerProps) {
  const { isLoggedIn } = useAuth();
  const [banner, setBanner] = useState<PaymentBannerState>(null);

  // Keep the latest callback without letting its identity re-trigger the
  // fetch effect below (parents pass stable setState functions, but this
  // guards against inline lambdas too).
  const onPendingChangeRef = useRef(onPendingChange);
  useEffect(() => {
    onPendingChangeRef.current = onPendingChange;
  }, [onPendingChange]);

  // Keep the latest gate values readable inside the stable fetchBanner
  // callback (same ref pattern as onPendingChangeRef above), so the focus/
  // visibility listeners and the mount effect share one gated code path.
  const enabledRef = useRef(enabled);
  const isLoggedInRef = useRef(isLoggedIn);
  const variantRef = useRef(variant);
  useEffect(() => {
    enabledRef.current = enabled;
    isLoggedInRef.current = isLoggedIn;
    variantRef.current = variant;
  }, [enabled, isLoggedIn, variant]);

  // Monotonic sequence guard: focus/visibility re-fetches can overlap with the
  // mount/refreshKey fetch, so a stale response must never overwrite a newer
  // one (e.g. the banner showing "pending" again after returning to a tab
  // where the payment was already approved).
  const fetchSeqRef = useRef(0);

  const fetchBanner = useCallback(async () => {
    // Auth / enabled gate: never fire the request on a public or logged-out
    // page — it would only 401. Skipped fetches don't bump the sequence, so
    // a later enabled fetch still wins the guard.
    if (!enabledRef.current || !isLoggedInRef.current) return;
    const seq = ++fetchSeqRef.current;
    try {
      // Pending comes from the dedicated endpoint; rejected / re-upload states
      // are found in the full payment history. A `variant` may drop one source
      // entirely (e.g. "reupload" never touches the pending endpoint, and
      // "pending" never fetches the full history). Each may fail independently.
      const wantsPending = variantRef.current !== "reupload";
      const wantsReupload = variantRef.current !== "pending";
      const [pendingResult, paymentsResult] = await Promise.all([
        wantsPending
          ? paymentApi.getMyPendingPayment().catch(() => null)
          : Promise.resolve(null),
        wantsReupload
          ? paymentApi.getMyPayments().catch(() => ({ payments: { data: [] } }))
          : Promise.resolve({ payments: { data: [] } }),
      ]);
      // Superseded by a newer fetch, or the gate closed mid-flight (signed
      // out / disabled) — a late response must never re-show the banner.
      if (
        seq !== fetchSeqRef.current ||
        !enabledRef.current ||
        !isLoggedInRef.current
      )
        return;

      const pending = pendingResult ?? null;

      // Pending wins — it blocks new uploads, so it's the most urgent state.
      // (Decision logic lives in resolvePendingBannerState so it can be
      // unit-tested without rendering the component.)
      const payments: any[] = paymentsResult?.payments?.data ?? [];
      const next = resolvePendingBannerState(pending, payments, variantRef.current);

      setBanner(next);
      onPendingChangeRef.current?.(next?.payment ?? null);
    } catch (err) {
      // Payment status fetch failed - banner will remain hidden
      if (
        seq !== fetchSeqRef.current ||
        !enabledRef.current ||
        !isLoggedInRef.current
      )
        return;
      setBanner(null);
      onPendingChangeRef.current?.(null);
    }
  }, []);

  // Fetch on mount, whenever refreshKey changes, and when the auth gate flips
  // open (login completes while the banner is mounted). Failures are silent —
  // the banner simply stays hidden. No request is issued while disabled or
  // signed out.
  useEffect(() => {
    if (!enabled || !isLoggedIn) return;
    fetchBanner();
  }, [fetchBanner, refreshKey, enabled, isLoggedIn, variant]);

  // If the gate closes while mounted (disabled or the user signs out), drop
  // any shown banner and notify the parent so stale payment state can't linger
  // on a public page.
  useEffect(() => {
    if (enabled && isLoggedIn) return;
    setBanner(null);
    onPendingChangeRef.current?.(null);
  }, [enabled, isLoggedIn]);

  // Re-check when the student returns to the tab (window focus, or the
  // document becoming visible again) so an approved/rejected payment is
  // reflected without a manual refresh. Debounced so focus + visibilitychange
  // firing together collapse into a single request.
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleFetch = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => fetchBanner(), 300);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") scheduleFetch();
    };
    window.addEventListener("focus", scheduleFetch);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("focus", scheduleFetch);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [fetchBanner]);

  // While a payment needs attention, poll so an admin approval mid-session
  // flips the banner to the approved/hidden state on its own. Reuses
  // fetchBanner, so the seq guard keeps a poll response from clobbering a
  // newer focus/visibility fetch and the auth gate still applies. Keyed on a
  // boolean (not the banner object) so the interval runs steadily for the
  // banner's whole lifetime instead of resetting on each state change, stops
  // the moment the banner resolves to null (no polling for nothing), and
  // skips ticks while the tab is hidden — the focus/visibility listeners
  // already re-check on return.
  const hasActiveBanner = banner !== null;
  useEffect(() => {
    if (!hasActiveBanner) return;
    const pollId = setInterval(() => {
      if (document.visibilityState === "visible") fetchBanner();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(pollId);
  }, [hasActiveBanner, fetchBanner]);

  if (!banner) return null;

  if (banner.kind === "reupload") {
    const { payment } = banner;
    const isRejected = String(payment?.status || "").toLowerCase() === "rejected";
    const reason =
      payment?.reason ||
      payment?.admin_note ||
      (isRejected
        ? "Your payment was rejected. Please upload a clear receipt to try again."
        : "Your receipt wasn't accepted. Please upload a clearer one so our team can verify it.");

    return (
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 p-5 ${className}`}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
          </div>
          <div>
            <p className="font-bold text-rose-900 flex items-center gap-2">
              {isRejected ? "Payment rejected — upload a new receipt" : "Receipt needs re-upload"}
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            </p>
            <p className="text-sm text-rose-700 mt-0.5">{reason}</p>
          </div>
        </div>
        <Link
          href="/student/premium?step=re-upload"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-sm font-bold transition whitespace-nowrap"
        >
          Re-upload Receipt <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const { payment: pending } = banner;
  const amount = pending.amount != null ? `${pending.amount} ETB` : "your payment";
  const date = (() => {
    const raw = pending.created_at;
    if (!raw) return null;
    const d = new Date(raw);
    return Number.isNaN(d.getTime())
      ? null
      : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  })();

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-5 ${className}`}>
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
          <Clock className="w-5 h-5 text-amber-600" />
        </div>
        <div>
          <p className="font-bold text-amber-900 flex items-center gap-2">
            Payment awaiting verification
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          </p>
          <p className="text-sm text-amber-700 mt-0.5">
            {amount}
            {date ? ` · submitted on ${date}` : ""} · Our team reviews receipts within 1–6 hours.
          </p>
        </div>
      </div>
      <Link
        href="/student/premium"
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-bold transition whitespace-nowrap"
      >
        View Status <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
