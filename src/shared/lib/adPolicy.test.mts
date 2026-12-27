import { test } from "node:test";
import assert from "node:assert/strict";
import { isAdFreeRoute, isCalmRoute, isPremiumUser, readStoredUser } from "./adPolicy.ts";
import { autoPopupTaken, claimAutoPopup } from "./popupBudget.ts";

test("exam-taking, sign-in and student routes are ad-free", () => {
  for (const p of [
    "/exam/12",
    "/exam/12/select-mode",
    "/exam/12/results",
    "/real-exam",
    "/attempts/9",
    "/practice/custom",
    "/student",
    "/student/premium",
    "/login",
    "/register",
    "/onboarding/profile",
  ]) {
    assert.equal(isAdFreeRoute(p), true, p);
  }
});

test("browsing pages can show ads", () => {
  for (const p of ["/", "/exams", "/exams/gat", "/exams/exit-exam/accounting", "/exams/department/12", "/quiz-hub", "/examples", "/blog/x", "/past-papers", "/past-papers/department/accounting", "/opportunities"]) {
    assert.equal(isAdFreeRoute(p), false, p);
  }
  assert.equal(isAdFreeRoute(null), false);
  assert.equal(isAdFreeRoute(""), false);
});

test("Premium is read from the flags or a future expiry date", () => {
  const now = Date.parse("2026-12-16T00:00:00Z");
  assert.equal(isPremiumUser({ is_premium: true }, now), true);
  assert.equal(isPremiumUser({ isPremium: true }, now), true);
  assert.equal(isPremiumUser({ premium_expires_at: "2027-01-01T00:00:00Z" }, now), true);
  assert.equal(isPremiumUser({ premium_expires_at: "2026-01-01T00:00:00Z" }, now), false);
  assert.equal(isPremiumUser({ premium_expires_at: "not a date" }, now), false);
  assert.equal(isPremiumUser({ is_premium: false }, now), false);
  assert.equal(isPremiumUser(null, now), false);
});

test("stored user is read safely", () => {
  assert.deepEqual(readStoredUser({ getItem: () => '{"is_premium":true}' }), { is_premium: true });
  assert.equal(readStoredUser({ getItem: () => "{bad" }), null);
  assert.equal(readStoredUser({ getItem: () => null }), null);
  assert.equal(readStoredUser(null), null);
});

test("only one auto popup per session", () => {
  const data = new Map<string, string>();
  const s = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  assert.equal(autoPopupTaken("ad", s), false);
  assert.equal(claimAutoPopup("ad", s), true);
  assert.equal(claimAutoPopup("ad", s), true);
  assert.equal(claimAutoPopup("reviews", s), false);
  assert.equal(autoPopupTaken("reviews", s), true);
});

test("live quiz screens and the league live board never show ads", () => {
  assert.equal(isAdFreeRoute("/live/K7Q2XM"), true);
  assert.equal(isAdFreeRoute("/play/K7Q2XM"), true);
  assert.equal(isAdFreeRoute("/play"), true);
  assert.equal(isAdFreeRoute("/leagues/3/live"), true);
  assert.equal(isAdFreeRoute("/leagues/3"), false);
});

test("study, planning, pricing and payment pages are ad-free", () => {
  for (const p of [
    "/past-papers/accounting-2017",
    "/past-papers/accounting-2017/",
    "/short-notes",
    "/short-notes/12",
    "/short-notes/course/3/chapter/4/topic/5",
    "/study-plan",
    "/pricing",
    "/payment/result",
  ]) {
    assert.equal(isAdFreeRoute(p), true, p);
  }
  // Listing and department pages of past papers stay browsable.
  assert.equal(isAdFreeRoute("/past-papers"), false);
  assert.equal(isAdFreeRoute("/past-papers/department/accounting"), false);
  assert.equal(isAdFreeRoute("/past-papers/department"), false);
  // Prefixes match whole segments only.
  assert.equal(isAdFreeRoute("/pricing-faq"), false);
});

test("the homepage and exit exam department pages stay free of ads and popups", () => {
  for (const p of ["/", "/?ref=x", "/exams/exit-exam", "/exams/exit-exam/nursing", "/exams/exit-exam/nursing/2016"]) {
    assert.equal(isCalmRoute(p), true, p);
  }
  for (const p of ["/exams/gat", "/exams/exit-examx", "/blog"]) assert.equal(isCalmRoute(p), false, p);
});
