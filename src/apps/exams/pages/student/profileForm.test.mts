// Unit tests for the profile-form validation contract — run by `npm test`.
// Pure module: no React, no aliases, no stubs needed.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  validateProfileForm,
  normalizePreferredCategories,
  resolveSaveError,
  backendFieldErrors,
  type ProfileField,
} from "./profileForm.ts";

const base = { name: "Abebe Kebede", email: "abebe@example.com", phone: "", telegramId: "" };

describe("validateProfileForm", () => {
  describe("per-field table", () => {
    // [case, input override, expected error field, expected error fragment]
    const table: [string, Partial<typeof base>, ProfileField | null, string][] = [
      ["valid baseline", {}, null, ""],
      ["name collapses double spaces", { name: "  Abebe   Kebede  " }, null, ""],
      ["empty name required", { name: "   " }, "name", "required"],
      ["one-char name below min", { name: " A " }, "name", "at least 2"],
      ["101-char name above max", { name: "x".repeat(101) }, "name", "at most 100"],
      ["valid email", { email: "  user@site.edu.et " }, null, ""],
      ["empty email required", { email: " " }, "email", "required"],
      ["email without @", { email: "not-an-email" }, "email", "valid email"],
      ["email without tld", { email: "user@host" }, "email", "valid email"],
      ["email with space inside", { email: "user name@host.com" }, "email", "valid email"],
      ["ethiopian local phone valid", { phone: "0911234567" }, null, ""],
      ["international phone valid", { phone: "+251 91 123 4567" }, null, ""],
      ["phone with punctuation valid", { phone: "(091)-123-4567" }, null, ""],
      ["phone too short", { phone: "0911" }, "phone", "7–15 digits"],
      ["phone too long", { phone: "1234567890123456" }, "phone", "7–15 digits"],
      ["phone with letters", { phone: "0911abc567" }, "phone", "7–15 digits"],
      ["phone only separators", { phone: "()- " }, "phone", "7–15 digits"],
      ["telegram with @ valid", { telegramId: "@abebe_k" }, null, ""],
      ["telegram bare valid", { telegramId: "Abebe99_k" }, null, ""],
      ["telegram too short", { telegramId: "ab_1" }, "telegramId", "5–32"],
      ["telegram too long", { telegramId: "a".repeat(33) }, "telegramId", "5–32"],
      ["telegram with spaces", { telegramId: "ab be 1" }, "telegramId", "5–32"],
      ["telegram starting with digit", { telegramId: "1abebe" }, "telegramId", "5–32"],
    ];

    for (const [label, override, errorField, fragment] of table) {
      it(label, () => {
        const result = validateProfileForm({ ...base, ...override });
        if (errorField === null) {
          assert.deepEqual(result.errors, {}, `${label}: expected no errors`);
          assert.equal(result.valid, true, label);
        } else {
          assert.ok(result.errors[errorField]?.includes(fragment), `${label}: ${JSON.stringify(result.errors)}`);
          assert.equal(result.valid, false, label);
        }
      });
    }
  });

  it("normalization trims and strips @ before send", () => {
    const r = validateProfileForm({
      name: "  Abebe  ",
      email: " a@b.co ",
      phone: " 0911 234 567 ",
      telegramId: "  @@Abebe_K  ",
    });
    assert.deepEqual(r.values, { name: "Abebe", email: "a@b.co", phone: "0911 234 567", telegramId: "Abebe_K" });
  });

  it("collects errors from every field at once", () => {
    const r = validateProfileForm({ name: "", email: "x", phone: "1", telegramId: "ab" });
    assert.deepEqual(Object.keys(r.errors).sort(), ["email", "name", "phone", "telegramId"]);
  });
});

describe("normalizePreferredCategories", () => {
  // [case, raw payload, expected]
  const table: [string, unknown, string[]][] = [
    ["strings pass through trimmed", ["Grade 8 ", " COC"], ["Grade 8", "COC"]],
    ["object rows from student_exam_preferences table", [{ category: { name: "Grade 6" } }, { name: "Exit Exam" }], ["Grade 6", "Exit Exam"]],
    ["category_name alias", [{ category_name: "COC" }], ["COC"]],
    ["dedupes repeated names", ["Grade 8", { name: "Grade 8" }], ["Grade 8"]],
    ["drops empty and unresolvable entries", ["", null, {}, 42], []],
  ];

  for (const [label, raw, expected] of table) {
    it(label, () => {
      assert.deepEqual(normalizePreferredCategories(raw), expected);
    });
  }

  it("returns [] for non-array payloads", () => {
    for (const raw of [null, undefined, "Grade 8", 42, {}]) {
      assert.deepEqual(normalizePreferredCategories(raw), []);
    }
  });
});

describe("backendFieldErrors", () => {
  it("maps Laravel 422 payload fields onto form fields", () => {
    const err = new Error("Validation failed") as Error & { errors?: unknown };
    err.errors = {
      email: ["The email has already been taken."],
      phone_number: ["The phone number must not be greater than 20 characters."],
      telegram_username: "The telegram username format is invalid.",
    };
    assert.deepEqual(backendFieldErrors(err), {
      email: "The email has already been taken.",
      phone: "The phone number must not be greater than 20 characters.",
      telegramId: "The telegram username format is invalid.",
    });
  });

  it("ignores fields without a form slot and keeps the first message", () => {
    const err = {
      errors: {
        university_id: ["The selected university id is invalid."],
        department_id: ["The selected department id is invalid."],
        name: ["The name field is required.", "second message"],
      },
    };
    assert.deepEqual(backendFieldErrors(err), { name: "The name field is required." });
  });

  it("returns {} when there is no structured errors payload", () => {
    for (const err of [null, undefined, "boom", new Error("Validation failed"), { errors: [] }]) {
      assert.deepEqual(backendFieldErrors(err), {});
    }
  });
});

describe("resolveSaveError", () => {
  const table: [string, unknown, string, string][] = [
    ["uses the API's flattened validation message", new Error("email: The email must be a valid email address."), "fallback", "email: The email must be a valid email address."],
    ["keeps API message with status attached", Object.assign(new Error("The name has already been taken."), { status: 422 }), "fallback", "The name has already been taken."],
    ["falls back when message missing", {}, "Could not save.", "Could not save."],
    ["falls back on blank message", new Error("   "), "Could not save.", "Could not save."],
    ["falls back on non-Error rejection", "network down", "Could not save.", "Could not save."],
    ["falls back on null", null, "Could not save.", "Could not save."],
  ];
  for (const [label, err, fallback, expected] of table) {
    it(label, () => {
      assert.equal(resolveSaveError(err, fallback), expected);
    });
  }
});
