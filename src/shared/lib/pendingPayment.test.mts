import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePendingPayment } from "./apiClient.ts";
import {
  resolvePendingBannerState,
  resolvePaymentUploadGate,
} from "./pendingPaymentStatus.ts";

const PENDING = {
  id: 7,
  amount: 500,
  status: "pending",
  created_at: "2026-08-05T10:00:00Z",
};
const APPROVED = {
  id: 6,
  amount: 500,
  status: "approved",
  created_at: "2026-08-04T10:00:00Z",
};
const REJECTED = {
  id: 5,
  amount: 500,
  status: "rejected",
  created_at: "2026-08-03T10:00:00Z",
};

// ---------- normalizePendingPayment: null / empty payloads ----------

test("returns null for null, undefined, and empty payloads", () => {
  assert.equal(normalizePendingPayment(null), null);
  assert.equal(normalizePendingPayment(undefined), null);
  assert.equal(normalizePendingPayment({}), null);
});

test("returns null when a data wrapper is null or empty", () => {
  assert.equal(normalizePendingPayment({ data: null }), null);
  // `{ data: {} }` means nothing is pending — not a phantom payment.
  assert.equal(normalizePendingPayment({ data: {} }), null);
});

test("returns null for empty list shapes", () => {
  assert.equal(normalizePendingPayment([]), null);
  assert.equal(normalizePendingPayment({ data: [] }), null);
  assert.equal(normalizePendingPayment({ data: { payments: [] } }), null);
  assert.equal(normalizePendingPayment({ payments: [] }), null);
  // A non-empty nested payments list resolves to its first item.
  assert.deepEqual(
    normalizePendingPayment({ data: { payments: [PENDING] } }),
    PENDING,
  );
});

// ---------- normalizePendingPayment: list shapes ----------

test("takes the first item of a plain array", () => {
  assert.deepEqual(normalizePendingPayment([PENDING]), PENDING);
});

test("unwraps { data: [...] } lists", () => {
  assert.deepEqual(normalizePendingPayment({ data: [PENDING] }), PENDING);
});

test("unwraps { data: { payments: [...] } } lists", () => {
  assert.deepEqual(
    normalizePendingPayment({ data: { payments: [PENDING] } }),
    PENDING,
  );
});

test("unwraps { payments: [...] } lists", () => {
  assert.deepEqual(normalizePendingPayment({ payments: [PENDING] }), PENDING);
});

test("prefers the list item over a wrapped payment", () => {
  assert.deepEqual(
    normalizePendingPayment({ data: [PENDING], payment: APPROVED }),
    PENDING,
  );
});

// ---------- normalizePendingPayment: wrapped / bare shapes ----------

test("unwraps a direct { payment } object", () => {
  assert.deepEqual(normalizePendingPayment({ payment: PENDING }), PENDING);
});

test("unwraps { data: { payment } } wrappers", () => {
  assert.deepEqual(
    normalizePendingPayment({ data: { payment: PENDING } }),
    PENDING,
  );
});

test("returns a bare payment object nested under data", () => {
  assert.deepEqual(normalizePendingPayment({ data: PENDING }), PENDING);
});

// ---------- resolvePendingBannerState ----------

test("returns null when nothing needs attention", () => {
  assert.equal(resolvePendingBannerState(null, []), null);
  assert.equal(resolvePendingBannerState(null, [APPROVED]), null);
});

test("shows the pending banner when a payment is pending", () => {
  assert.deepEqual(resolvePendingBannerState(PENDING, []), {
    kind: "pending",
    payment: PENDING,
  });
});

test("prioritizes pending over a rejected re-upload", () => {
  assert.deepEqual(resolvePendingBannerState(PENDING, [REJECTED, APPROVED]), {
    kind: "pending",
    payment: PENDING,
  });
});

test("prompts a re-upload when the latest payment is rejected", () => {
  // REJECTED must be NEWER than APPROVED to be the "latest" payment;
  // the base fixture (Aug 3) is older, so override the date here.
  const newestRejected = { ...REJECTED, created_at: "2026-08-06T10:00:00Z" };
  assert.deepEqual(resolvePendingBannerState(null, [APPROVED, newestRejected]), {
    kind: "reupload",
    payment: newestRejected,
  });
});

test("matches action statuses case-insensitively", () => {
  const rejected = { ...REJECTED, status: "REJECTED" };
  assert.deepEqual(resolvePendingBannerState(null, [rejected]), {
    kind: "reupload",
    payment: rejected,
  });
});

test("does not nag for a rejected payment older than a newer approved one", () => {
  assert.equal(resolvePendingBannerState(null, [APPROVED, REJECTED]), null);
});

test("sorts payments by created_at before deciding", () => {
  // Given in reverse chronological order; the newest (REJECTED, Aug 5)
  // must win even though it appears last in the array.
  const newestRejected = { ...REJECTED, created_at: "2026-08-05T10:00:00Z" };
  assert.deepEqual(
    resolvePendingBannerState(null, [
      { ...APPROVED, created_at: "2026-08-04T10:00:00Z" },
      { id: 4, status: "approved", created_at: "2026-08-02T10:00:00Z" },
      newestRejected,
    ]),
    { kind: "reupload", payment: newestRejected },
  );
});

// ---------- resolvePendingBannerState: variant ----------

test("variant 'pending' never shows the re-upload state", () => {
  assert.equal(resolvePendingBannerState(null, [REJECTED], "pending"), null);
  assert.deepEqual(resolvePendingBannerState(PENDING, [REJECTED], "pending"), {
    kind: "pending",
    payment: PENDING,
  });
});

test("variant 'reupload' never shows the pending state", () => {
  assert.equal(resolvePendingBannerState(PENDING, [], "reupload"), null);
  assert.equal(resolvePendingBannerState(PENDING, [APPROVED], "reupload"), null);
  assert.deepEqual(resolvePendingBannerState(PENDING, [REJECTED], "reupload"), {
    kind: "reupload",
    payment: REJECTED,
  });
});

test("variant 'auto' (default) lets pending win over a re-upload", () => {
  assert.deepEqual(resolvePendingBannerState(PENDING, [REJECTED]), {
    kind: "pending",
    payment: PENDING,
  });
  assert.deepEqual(resolvePendingBannerState(null, [REJECTED]), {
    kind: "reupload",
    payment: REJECTED,
  });
});

// ---------- resolvePaymentUploadGate ----------

test("allows a first upload when nothing exists yet", () => {
  assert.deepEqual(resolvePaymentUploadGate(null, []), { allowed: true });
});

test("blocks new uploads while a payment is pending", () => {
  assert.deepEqual(resolvePaymentUploadGate(PENDING, []), {
    allowed: false,
    kind: "pending",
    payment: PENDING,
  });
});

test("blocks new uploads when the pending endpoint is empty but history shows pending", () => {
  assert.deepEqual(resolvePaymentUploadGate(null, [APPROVED, PENDING]), {
    allowed: false,
    kind: "pending",
    payment: PENDING,
  });
});

test("allows a re-upload after rejection", () => {
  assert.deepEqual(resolvePaymentUploadGate(null, [REJECTED]), {
    allowed: true,
  });
  assert.deepEqual(resolvePaymentUploadGate(null, [APPROVED, REJECTED]), {
    allowed: true,
  });
});

test("allows uploads after approval", () => {
  assert.deepEqual(resolvePaymentUploadGate(null, [APPROVED]), {
    allowed: true,
  });
});

test("pending wins over an older rejected payment in history", () => {
  assert.deepEqual(resolvePaymentUploadGate(PENDING, [REJECTED]), {
    allowed: false,
    kind: "pending",
    payment: PENDING,
  });
});
