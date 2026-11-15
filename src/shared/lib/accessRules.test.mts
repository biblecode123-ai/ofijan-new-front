import test from "node:test";
import assert from "node:assert/strict";

import {
  evaluateAccess,
  isProfileDenial,
  isAttemptLimitError,
  isPremiumUnavailableError,
  denialFromErrorCode,
  premiumUnavailableMessage,
  ACCESS_MESSAGES,
} from "./accessRules.ts";

const student = {
  name: "Abebe Kebede",
  department_id: 7,
  is_premium: false,
  role: "student",
};

test("guests and staff are never restricted by the student rules", () => {
  assert.equal(evaluateAccess(null, { departmentId: 99, requiresPremium: true }).allowed, true);
  assert.equal(evaluateAccess(undefined).allowed, true);
  assert.equal(
    evaluateAccess({ ...student, role: "admin" }, { departmentId: 99, requiresPremium: true }).allowed,
    true,
  );
});

test("priority 1: incomplete profile beats every other rule", () => {
  const res = evaluateAccess(
    { name: "  ", department_id: null, is_premium: true },
    { departmentId: 99, requiresPremium: true },
  );
  assert.equal(res.allowed, false);
  assert.equal(res.denial, "PROFILE_INCOMPLETE");
  assert.equal(res.message, ACCESS_MESSAGES.PROFILE_INCOMPLETE);
  assert.equal(isProfileDenial(res.denial), true);
});

test("priority 2: no department beats ownership and premium", () => {
  const res = evaluateAccess({ ...student, department_id: null }, { departmentId: 99, requiresPremium: true });
  assert.equal(res.allowed, false);
  assert.equal(res.denial, "DEPARTMENT_REQUIRED");
  assert.equal(isProfileDenial(res.denial), true);
});

test("priority 3: wrong department blocks even premium students", () => {
  const res = evaluateAccess({ ...student, is_premium: true }, { departmentId: 99, kind: "exam" });
  assert.equal(res.allowed, false);
  assert.equal(res.denial, "DEPARTMENT_ACCESS_DENIED");
  assert.equal(res.message, "This is not your department's exam. You can only access exams assigned to your department.");
});

test("wrong department wording depends on the content kind", () => {
  const note = evaluateAccess(student, { departmentId: 99, kind: "short_note" });
  assert.equal(note.message, "This short note is for another department.");
  const other = evaluateAccess(student, { departmentId: 99 });
  assert.equal(other.message, "This content is for another department.");
});

test("priority 4: premium required for own-department premium content", () => {
  const res = evaluateAccess(student, { departmentId: 7, requiresPremium: true, kind: "exam" });
  assert.equal(res.allowed, false);
  assert.equal(res.denial, "PREMIUM_SUBSCRIPTION_REQUIRED");
  assert.equal(res.message, "An active Premium subscription is required to access this exam.");
});

test("all conditions satisfied → allowed", () => {
  assert.equal(
    evaluateAccess({ ...student, is_premium: true }, { departmentId: 7, requiresPremium: true }).allowed,
    true,
  );
  assert.equal(evaluateAccess(student, { departmentId: "7", requiresPremium: false }).allowed, true);
});

test("general content (no department) opens for every department", () => {
  assert.equal(evaluateAccess(student, { departmentId: null }).allowed, true);
  assert.equal(evaluateAccess(student, {}).allowed, true);
});

test("numeric vs string department ids compare loosely", () => {
  assert.equal(evaluateAccess({ ...student, department_id: "7" }, { departmentId: 7 }).allowed, true);
  assert.equal(evaluateAccess(student, { departmentId: "7" }).allowed, true);
});

const EXACT_PREMIUM_UNAVAILABLE =
  "Premium is not available yet for this department. We are adding more questions and study materials. Premium will become available when this department reaches 400 questions.";

test("premiumUnavailableMessage renders the exact spec sentence for the default threshold", () => {
  assert.equal(premiumUnavailableMessage(400), EXACT_PREMIUM_UNAVAILABLE);
  assert.equal(premiumUnavailableMessage(), EXACT_PREMIUM_UNAVAILABLE);
  assert.equal(ACCESS_MESSAGES.PREMIUM_NOT_AVAILABLE, EXACT_PREMIUM_UNAVAILABLE);
  // The threshold is interpolated, never baked in — a different configured
  // minimum produces the same sentence with the new number.
  assert.match(premiumUnavailableMessage(250), /reaches 250 questions\.$/);
});

test("priority 4: ineligible department blocks the upgrade BEFORE the entitlement rule", () => {
  const availability = {
    eligible: false,
    available_questions: 57,
    min_questions: 400,
    message: EXACT_PREMIUM_UNAVAILABLE,
  };
  // Free student: told WHY Premium cannot be bought here (not "upgrade").
  const res = evaluateAccess(student, {
    departmentId: 7,
    requiresPremium: true,
    premiumAvailability: availability,
  });
  assert.equal(res.allowed, false);
  assert.equal(res.denial, "PREMIUM_NOT_AVAILABLE");
  assert.equal(res.message, EXACT_PREMIUM_UNAVAILABLE);

  // Even a paying Premium student is refused content in an ineligible dept.
  const premium = evaluateAccess({ ...student, is_premium: true }, {
    departmentId: 7,
    requiresPremium: true,
    premiumAvailability: availability,
  });
  assert.equal(premium.allowed, false);
  assert.equal(premium.denial, "PREMIUM_NOT_AVAILABLE");
});

test("eligibility endpoint message wins; builder fills in when absent", () => {
  const withoutMessage = { eligible: false, available_questions: 10, min_questions: 400 };
  const res = evaluateAccess(student, {
    requiresPremium: true,
    premiumAvailability: withoutMessage,
  });
  assert.equal(res.message, EXACT_PREMIUM_UNAVAILABLE);

  const custom = { ...withoutMessage, message: "Server wording." };
  assert.equal(
    evaluateAccess(student, { requiresPremium: true, premiumAvailability: custom }).message,
    "Server wording.",
  );
});

test("eligible department falls through to the normal premium rule", () => {
  const availability = { eligible: true, available_questions: 412, min_questions: 400 };
  const free = evaluateAccess(student, {
    departmentId: 7,
    requiresPremium: true,
    premiumAvailability: availability,
  });
  assert.equal(free.denial, "PREMIUM_SUBSCRIPTION_REQUIRED");

  assert.equal(
    evaluateAccess({ ...student, is_premium: true }, {
      departmentId: 7,
      requiresPremium: true,
      premiumAvailability: availability,
    }).allowed,
    true,
  );
});

test("denialFromErrorCode maps the backend PREMIUM_NOT_AVAILABLE code", () => {
  assert.equal(denialFromErrorCode("PREMIUM_NOT_AVAILABLE"), "PREMIUM_NOT_AVAILABLE");
  assert.equal(denialFromErrorCode("INSUFFICIENT_ENTITLEMENT"), "PREMIUM_SUBSCRIPTION_REQUIRED");
  assert.equal(denialFromErrorCode("SOMETHING_ELSE"), null);
});

test("isPremiumUnavailableError recognizes the rejection payload", () => {
  assert.equal(
    isPremiumUnavailableError({ code: "PREMIUM_NOT_AVAILABLE", status: 422 }),
    true,
  );
  assert.equal(isPremiumUnavailableError({ error_code: "PREMIUM_NOT_AVAILABLE" }), true);
  assert.equal(isPremiumUnavailableError({ code: "INSUFFICIENT_ENTITLEMENT" }), false);
  assert.equal(isPremiumUnavailableError(null), false);
});

test("isAttemptLimitError: daily quota payload is a limit, not a gate", () => {
  // Exact production payload: 403, no error_code.
  const limit = { message: "Daily exam attempt limit exceeded", limit: 5, remaining_attempts: 0, status: 403 };
  assert.equal(isAttemptLimitError(limit), true);
  assert.equal(isAttemptLimitError(limit.message), true);
  // Entitlement / department / generic errors are NOT limits.
  assert.equal(
    isAttemptLimitError({ message: "You do not have the required subscription plan to access this content.", code: "INSUFFICIENT_ENTITLEMENT" }),
    false,
  );
  assert.equal(isAttemptLimitError({ message: "This exam belongs to another department", status: 403 }), false);
  assert.equal(isAttemptLimitError(new Error("NetworkError when attempting to fetch resource.")), false);
  assert.equal(isAttemptLimitError(null), false);
  assert.equal(isAttemptLimitError(undefined), false);
  assert.equal(isAttemptLimitError(""), false);
});
