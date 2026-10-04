import test from "node:test";
import assert from "node:assert/strict";

import { evaluateAccess, isProfileDenial, ACCESS_MESSAGES } from "./accessRules.ts";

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
  assert.equal(res.denial, "WRONG_DEPARTMENT");
  assert.equal(res.message, "This exam is for another department.");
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
  assert.equal(res.denial, "PREMIUM_REQUIRED");
  assert.equal(res.message, "Premium Exam — Upgrade to Premium to access.");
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
