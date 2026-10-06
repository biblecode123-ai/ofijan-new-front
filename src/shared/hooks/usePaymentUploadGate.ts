"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { paymentApi } from "@shared/lib/apiClient";
import { resolvePaymentUploadGate } from "@/shared/lib/pendingPaymentStatus";

/**
 * Shared \"may the student upload payment proof right now\" gate.
 *
 * A payment awaiting admin review blocks ALL new uploads — the student must
 * wait for the admin to approve or reject it before uploading again. This hook
 * centralizes the fetch (pending endpoint + payment history) and the decision
 * logic so every upload entry point (PaymentFlow wizard, PaymentProofSubmission
 * form, PremiumUpgradeModal) enforces the same rule.
 *
 * Returns:
 * - `gateLoading` — true while the first check is in flight (render a spinner).
 * - `blockedPayment` — the pending payment object when uploads are blocked,
 *   otherwise null.
 * - `checkGate` — re-run the check (e.g. after a successful submission, which
 *   immediately makes the new payment pending).
 * - `setBlocked` — force the blocked state (used when the backend answers a
 *   duplicate submission with 409).
 */
export function usePaymentUploadGate(enabled = true) {
  const [gateLoading, setGateLoading] = useState(true);
  const [blockedPayment, setBlockedPayment] = useState<any | null>(null);

  // Monotonic sequence guard: a stale response (e.g. the mount-time check
  // resolving after a post-submission re-check) must never overwrite a newer
  // one — otherwise a just-submitted pending payment could be un-blocked.
  const gateSeqRef = useRef(0);

  const checkGate = useCallback(async () => {
    const seq = ++gateSeqRef.current;
    try {
      const [pending, paymentsRes] = await Promise.all([
        paymentApi.getMyPendingPayment().catch(() => null),
        paymentApi.getMyPayments().catch(() => ({ payments: { data: [] } })),
      ]);
      if (seq !== gateSeqRef.current) return;
      const payments = paymentsRes?.payments?.data ?? [];
      const gate = resolvePaymentUploadGate(pending, payments);
      setBlockedPayment(gate.allowed ? null : gate.payment);
    } catch {
      // Gate check failed — fall through to the upload form; the backend still
      // rejects duplicates with a 409.
      if (seq !== gateSeqRef.current) return;
      setBlockedPayment(null);
    } finally {
      if (seq === gateSeqRef.current) setGateLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    // Reset to loading so a re-open (enabled flipping false → true) shows a
    // spinner instead of flashing stale state (e.g. the form while a payment
    // that became pending is being re-checked). Not done inside checkGate —
    // the manual post-submission re-check in PaymentFlow must not spin the
    // whole wizard back to a loader.
    setGateLoading(true);
    checkGate();
  }, [enabled, checkGate]);

  return { gateLoading, blockedPayment, checkGate, setBlocked: setBlockedPayment };
}
