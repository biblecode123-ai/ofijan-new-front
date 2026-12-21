import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeProfileCompletion,
  isProfileReminderRoute,
  joinLabels,
  shouldShowProfileReminder,
  PROFILE_REMINDER_SNOOZE_DAYS,
} from "./profileCompletion.ts";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;

const complete = {
  name: "Abebe Kebede",
  phone_number: "+251911000000",
  telegram_username: "abebe_k",
  department_id: 4,
  university_id: 9,
};

test("a fully filled profile is 100% with nothing missing", () => {
  const c = computeProfileCompletion(complete);
  assert.equal(c.percent, 100);
  assert.deepEqual(c.missing, []);
  assert.equal(c.focus, null);
});

test("missing phone and Telegram are listed, contact section first", () => {
  const c = computeProfileCompletion({ ...complete, phone_number: null, telegram_username: "" });
  assert.equal(c.total, 5);
  assert.equal(c.done, 3);
  assert.equal(c.percent, 60);
  assert.deepEqual(c.missing.map((m) => m.key), ["phone", "telegram"]);
  assert.equal(c.focus, "contact");
});

test("only academic gaps open the academic section", () => {
  const c = computeProfileCompletion({ ...complete, department_id: null, university_id: null });
  assert.equal(c.focus, "academic");
  assert.deepEqual(c.missing.map((m) => m.key), ["department", "university"]);
});

test("nested department/university objects count as filled", () => {
  const c = computeProfileCompletion({
    ...complete,
    department_id: null,
    department: { id: 3, name: "Accounting" },
    university_id: null,
    university: { name: "Addis Ababa University" },
  });
  assert.equal(c.percent, 100);
});

test("a linked Telegram identity counts even without a username", () => {
  const c = computeProfileCompletion({
    ...complete,
    telegram_username: null,
    telegram: { username: null },
  });
  assert.equal(c.missing.some((m) => m.key === "telegram"), false);
});

test("fields the payload doesn't carry are not counted as missing", () => {
  const c = computeProfileCompletion({ name: "Abebe", department_id: 1, university_id: 2 });
  assert.equal(c.total, 3);
  assert.equal(c.percent, 100);
});

test("no user means nothing to remind", () => {
  assert.equal(computeProfileCompletion(null).missing.length, 0);
});

test("joinLabels reads naturally", () => {
  const c = computeProfileCompletion({ name: "", phone_number: null, telegram_username: null, department_id: 1, university_id: 1 });
  assert.equal(joinLabels(c.missing), "full name, phone number and Telegram username");
  assert.equal(joinLabels(c.missing.slice(1, 2)), "phone number");
});

test("reminder shows when something is missing and not snoozed", () => {
  const completion = computeProfileCompletion({ ...complete, phone_number: null });
  assert.equal(shouldShowProfileReminder({ completion, dismissedAt: null, now: NOW }), true);
  assert.equal(shouldShowProfileReminder({ completion, dismissedAt: NOW - DAY, now: NOW }), false);
  assert.equal(
    shouldShowProfileReminder({ completion, dismissedAt: NOW - PROFILE_REMINDER_SNOOZE_DAYS * DAY, now: NOW }),
    true,
  );
});

test("reminder never shows for a complete profile", () => {
  const completion = computeProfileCompletion(complete);
  assert.equal(shouldShowProfileReminder({ completion, dismissedAt: null, now: NOW }), false);
});

test("reminder stays off sign-in, onboarding, exam and profile pages", () => {
  for (const p of ["/login", "/register", "/onboarding/profile", "/student/exam/12/gaming", "/exam/5", "/play/ABC", "/student/profile"]) {
    assert.equal(isProfileReminderRoute(p), false, p);
  }
  for (const p of ["/", "/exams", "/student/dashboard", "/quiz-hub"]) {
    assert.equal(isProfileReminderRoute(p), true, p);
  }
});
