import { test } from "node:test";
import assert from "node:assert/strict";
import {
  examYearLabel,
  examYearKey,
  archiveYearKey,
  groupExamsByYear,
  filterExamsByYear,
} from "./examYearArchive.ts";

/* ── examYearLabel / examYearKey ─────────────────────────────────────── */

test("year label falls back academic_year → academicYear → year", () => {
  assert.equal(examYearLabel({ academic_year: "2015 E.C." }), "2015 E.C.");
  assert.equal(examYearLabel({ academicYear: "2016" }), "2016");
  assert.equal(examYearLabel({ year: "2017" }), "2017");
  assert.equal(
    examYearLabel({ academic_year: "", academicYear: null, year: "2018" }),
    "2018",
  );
  assert.equal(examYearLabel({}), null);
  assert.equal(examYearLabel({ academic_year: "   " }), null);
});

test("key merges label variants of the same Ethiopian year", () => {
  for (const label of ["2015", "2015 E.C.", "2015 EC", "2015/16"]) {
    assert.equal(examYearKey({ academic_year: label }), "2015", label);
  }
});

test("digit-less garbage is unclassified, not a year card", () => {
  assert.equal(examYearKey({ academic_year: "sysadmin@ofijan.com" }), null);
  assert.equal(examYearKey({ academic_year: "Foundation" }), null);
  assert.equal(archiveYearKey("unknown"), null);
});

/* ── groupExamsByYear ────────────────────────────────────────────────── */

const EXAMS = [
  { id: 1, academic_year: "2015" },
  { id: 2, academic_year: "2015 E.C." },
  { id: 3, academic_year: "2016" },
  { id: 4, academic_year: "2016 E.C." },
  { id: 5, year: "2016/17" },
  { id: 6, academic_year: "" },
  { id: 7, academic_year: "sysadmin@ofijan.com" },
  { id: 8 },
];

test("groups merge variants and count every exam in the group", () => {
  const { groups, unclassifiedCount } = groupExamsByYear(EXAMS);
  assert.deepEqual(
    groups.map((g) => [g.key, g.count]),
    [
      ["2016", 3],
      ["2015", 2],
    ],
  );
  // Canonical label is the most complete variant.
  assert.equal(groups[1].label, "2015 E.C.");
  assert.equal(groups[0].label, "2016 E.C.");
  assert.equal(unclassifiedCount, 3);
});

test("groups sort newest to oldest", () => {
  const { groups } = groupExamsByYear([
    { academic_year: "2010" },
    { academic_year: "2018 E.C." },
    { academic_year: "2015" },
  ]);
  assert.deepEqual(
    groups.map((g) => g.key),
    ["2018", "2015", "2010"],
  );
});

/* ── filterExamsByYear ───────────────────────────────────────────────── */

test("detail filter matches every variant of a year", () => {
  for (const param of ["2015", "2015 E.C.", "2015%20EC".replace("%20", " ")]) {
    const result = filterExamsByYear(EXAMS, param);
    assert.deepEqual(
      result.map((e) => e.id),
      [1, 2],
      `param ${param}`,
    );
  }
});

test("sentinel params return only unclassified exams", () => {
  for (const param of ["unknown", "__none__"]) {
    const result = filterExamsByYear(EXAMS, param);
    assert.deepEqual(
      result.map((e) => e.id),
      [6, 7, 8],
      `param ${param}`,
    );
  }
});

test("unusable params return empty rather than everything", () => {
  assert.deepEqual(filterExamsByYear(EXAMS, "sysadmin@ofijan.com"), []);
  assert.deepEqual(filterExamsByYear(EXAMS, ""), []);
  assert.deepEqual(filterExamsByYear(EXAMS, null), []);
  assert.deepEqual(filterExamsByYear(EXAMS, "9999"), []);
});

test("card count equals detail total under identical rules", () => {
  const { groups } = groupExamsByYear(EXAMS);
  for (const group of groups) {
    const detail = filterExamsByYear(EXAMS, group.key);
    assert.equal(detail.length, group.count, `year ${group.key}`);
    // The canonical label must resolve to the same group.
    assert.equal(
      filterExamsByYear(EXAMS, group.label).length,
      group.count,
      `label ${group.label}`,
    );
  }
});
