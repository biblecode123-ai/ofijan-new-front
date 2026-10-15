import { test } from "node:test";
import assert from "node:assert/strict";
import { flattenValidationErrors } from "./apiClient.ts";

test("flattens Laravel array-of-messages errors into 'field: message' lines", () => {
  assert.equal(
    flattenValidationErrors({
      screenshot: ["The screenshot field is required."],
      plan_id: ["The plan id field is required."],
    }),
    "screenshot: The screenshot field is required., plan_id: The plan id field is required.",
  );
});

test("handles a single string message per field", () => {
  assert.equal(
    flattenValidationErrors({ email: "The email must be a valid email address." }),
    "email: The email must be a valid email address.",
  );
});

test("filters out non-string and empty messages", () => {
  assert.equal(
    flattenValidationErrors({ amount: ["   ", 42, null, "The amount is invalid."] }),
    "amount: The amount is invalid.",
  );
});

test("returns null for null, non-object, or array input", () => {
  assert.equal(flattenValidationErrors(null), null);
  assert.equal(flattenValidationErrors(undefined), null);
  assert.equal(flattenValidationErrors("oops"), null);
  assert.equal(flattenValidationErrors(42), null);
  assert.equal(flattenValidationErrors(["The screenshot field is required."]), null);
});

test("returns null for an empty or all-invalid errors object", () => {
  assert.equal(flattenValidationErrors({}), null);
  assert.equal(flattenValidationErrors({ screenshot: [] }), null);
  assert.equal(flattenValidationErrors({ screenshot: [123] }), null);
});

test("caps the list at 3 lines with a remaining-count suffix", () => {
  const errors = {
    a: ["A failed."],
    b: ["B failed."],
    c: ["C failed."],
    d: ["D failed."],
    e: ["E failed."],
  };
  assert.equal(
    flattenValidationErrors(errors),
    "a: A failed., b: B failed., c: C failed.… (2 more)",
  );
});

test("does not add a suffix when exactly at the cap", () => {
  const errors = { a: ["A failed."], b: ["B failed."], c: ["C failed."] };
  assert.equal(flattenValidationErrors(errors), "a: A failed., b: B failed., c: C failed.");
});
