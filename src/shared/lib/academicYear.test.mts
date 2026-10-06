import { test } from "node:test";
import assert from "node:assert/strict";
import {
  academicYearKey,
  canonicalAcademicYearLabel,
} from "./academicYear.ts";

test("collapses E.C. variants into one key", () => {
  assert.equal(academicYearKey("2017 E.C."), "2017");
  assert.equal(academicYearKey("2017 EC"), "2017");
  assert.equal(academicYearKey("2017"), "2017");
});

test("range labels group by the starting year", () => {
  assert.equal(academicYearKey("2017/18"), "2017");
  // "18/19" starts with 18 — documented edge case, still deterministic.
  assert.equal(academicYearKey("18/19"), "18");
});

test("case and whitespace do not split groups", () => {
  assert.equal(academicYearKey(" 2017 e.c. "), "2017");
  assert.equal(academicYearKey("Foundation"), "foundation");
  assert.equal(academicYearKey("FOUNDATION "), "foundation");
});

test("empty and null inputs are unclassified", () => {
  assert.equal(academicYearKey(null), null);
  assert.equal(academicYearKey(undefined), null);
  assert.equal(academicYearKey(""), null);
  assert.equal(academicYearKey("   "), null);
});

test("canonical label prefers the most complete variant", () => {
  assert.equal(
    canonicalAcademicYearLabel(["2017", "2017 E.C."], "2017"),
    "2017 E.C."
  );
  assert.equal(
    canonicalAcademicYearLabel(["2017/18", "2017"], "2017/18"),
    "2017/18"
  );
});

test("canonical label falls back to first-seen and handles singletons", () => {
  assert.equal(canonicalAcademicYearLabel([], "2017"), "2017");
  assert.equal(canonicalAcademicYearLabel(["2016 E.C."], "2016 E.C."), "2016 E.C.");
  // Ties keep the longest first occurrence, not the last.
  assert.equal(
    canonicalAcademicYearLabel(["2017 AB", "2017 CD"], "2017 AB"),
    "2017 AB"
  );
});
