/**
 * Pure decision logic for the pending-payment banner, extracted from
 * PendingPaymentBanner so it can be unit-tested with node:test (no React
 * rendering, no fetch). Kept dependency-free on purpose.
 */

/** Statuses that mean the student must re-upload / retry their receipt. */
export const ACTION_STATUSES = ["rejected", "re_upload_requested", "re-upload-requested"];

/** Which variant the banner should render, if any. */
export type PaymentBannerState =
  | { kind: "pending"; payment: any }
  | { kind: "reupload"; payment: any }
  | null;

/**
 * Result of the "may the student submit a new payment proof" gate.
 * A payment awaiting admin review blocks new uploads — the student must wait
 * for the admin to approve or reject it before uploading again.
 */
export type PaymentUploadGate =
  | { allowed: true }
  | { allowed: false; kind: "pending"; payment: any };

/**
 * Decide whether the student may submit a NEW payment proof right now.
 *
 * Blocked (must wait) when a payment is pending admin review:
 * - the dedicated pending-payment result, or
 * - the most recent payment in the history is still `pending` (covers the
 *   case where the pending endpoint isn't available or returns empty).
 *
 * Everything else — rejected / re-upload-requested (can re-upload), approved,
 * or no payments at all (first upload) — is allowed. Approved payments don't
 * block: the flow simply has nothing left to submit for them.
 */
export function resolvePaymentUploadGate(
  pending: any,
  payments: any[],
): PaymentUploadGate {
  // If explicitly flagged as pending by the API, it blocks
  if (pending) return { allowed: false, kind: "pending", payment: pending };

  const latest = [...payments].sort(
    (a, b) =>
      new Date(b?.created_at || 0).getTime() -
      new Date(a?.created_at || 0).getTime(),
  )[0] ?? null;

  // Manual payments awaiting review block new submissions
  if (
    latest &&
    latest.payment_flow === "manual_review" &&
    latest.requires_admin_review === true
  ) {
    return { allowed: false, kind: "pending", payment: latest };
  }

  // Fallback: maintain support for old status-based pending
  if (latest && String(latest?.status || "").toLowerCase() === "pending") {
    return { allowed: false, kind: "pending", payment: latest };
  }
  return { allowed: true };
}

/**
 * Which states a banner instance is allowed to show:
 * - `"auto"` (default): both — pending wins, else re-upload.
 * - `"pending"`: only the pending-verification state (never re-upload).
 * - `"reupload"`: only the re-upload state (never pending). Lets a page
 *   mount a dedicated "receipt needs re-upload" banner that reads
 *   `paymentApi.getMyPayments` and ignores the pending endpoint.
 */
export type PaymentBannerVariant = "auto" | "pending" | "reupload";

/**
 * Decide what the banner shows from the pending-payment result and the full
 * payment history, restricted to the requested `variant`:
 * - A pending payment wins — it blocks new uploads, so it's the most urgent
 *   state (unless the variant forbids it).
 * - Otherwise, prompt a re-upload only when the MOST RECENT payment still
 *   needs action — an older rejected record must not keep nagging after a
 *   newer payment was approved (matches SubscriptionPage's derivation).
 * - Nothing needs attention → null (banner hidden).
 */
export function resolvePendingBannerState(
  pending: unknown,
  payments: any[],
  variant: PaymentBannerVariant = "auto",
): PaymentBannerState {
  const wantsPending = variant !== "reupload";
  const wantsReupload = variant !== "pending";

  const latestPayment = wantsReupload
    ? [...payments].sort(
        (a, b) =>
          new Date(b?.created_at || 0).getTime() -
          new Date(a?.created_at || 0).getTime(),
      )[0] ?? null
    : null;

  const needsReupload =
    wantsReupload &&
    latestPayment &&
    ACTION_STATUSES.includes(String(latestPayment?.status || "").toLowerCase())
      ? latestPayment
      : null;

  if (wantsPending && pending) return { kind: "pending", payment: pending };
  if (wantsReupload && needsReupload)
    return { kind: "reupload", payment: needsReupload };
  return null;
}
