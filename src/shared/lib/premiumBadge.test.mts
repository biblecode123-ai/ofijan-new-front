// Unit tests for the Premium-ready badge helper — run by `npm test`.
// Pure module: no React, no aliases, no stubs needed.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { premiumBadgeFor } from "./premiumBadge.ts";

describe("premiumBadgeFor", () => {
  it("badges an eligible department with its question count", () => {
    const b = premiumBadgeFor({
      premium_available_questions: 455,
      premium_min_questions: 400,
      premium_eligible: true,
    });
    assert.equal(b.ready, true);
    assert.equal(b.availableQuestions, 455);
    assert.equal(b.minQuestions, 400);
    assert.equal(b.label, "Premium Ready — 455 questions");
  });

  it("never badges an ineligible department", () => {
    const b = premiumBadgeFor({
      premium_available_questions: 183,
      premium_min_questions: 400,
      premium_eligible: false,
    });
    assert.equal(b.ready, false);
    assert.equal(b.label, null);
    // Counts still surface for progress display elsewhere.
    assert.equal(b.availableQuestions, 183);
    assert.equal(b.minQuestions, 400);
  });

  it("falls back to comparing counts when the flag is absent", () => {
    const ready = premiumBadgeFor({ premium_available_questions: 400, premium_min_questions: 400 });
    assert.equal(ready.ready, true, "exactly-at-threshold counts as ready");

    const notReady = premiumBadgeFor({ premium_available_questions: 399, premium_min_questions: 400 });
    assert.equal(notReady.ready, false);
  });

  it("trusts the backend flag over local comparison when they disagree", () => {
    // Backend is the purchase gate — the badge must match it, not re-derive.
    const b = premiumBadgeFor({ premium_available_questions: 0, premium_min_questions: 0, premium_eligible: false });
    assert.equal(b.ready, false);
  });

  it("handles an edge case of zero-threshold with zero questions", () => {
    const b = premiumBadgeFor({ premium_available_questions: 0, premium_min_questions: 0, premium_eligible: true });
    assert.equal(b.ready, true);
    assert.equal(b.label, "Premium Ready — 0 questions");
  });

  it("returns no badge for undecorated rows (flag absent = unknown, not not-ready)", () => {
    const b = premiumBadgeFor({ id: 15, name: "Construction Technology and Management" });
    assert.equal(b.ready, false);
    assert.equal(b.label, null);
    assert.equal(b.availableQuestions, null);
  });

  it("returns no badge for null/undefined input and non-numeric counts", () => {
    for (const input of [null, undefined, { premium_available_questions: "183" }, { premium_available_questions: NaN }]) {
      const b = premiumBadgeFor(input as any);
      assert.equal(b.ready, false, JSON.stringify(input));
      assert.equal(b.label, null);
    }
  });
});
