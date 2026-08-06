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
