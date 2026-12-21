import { test } from "node:test";
import assert from "node:assert/strict";
import {
  compactDepartmentName,
  departmentYearFaqs,
  departmentYearPath,
  departmentYearTitle,
  ethiopianYear,
  examYearKey,
  examsForYear,
  gregorianSpan,
  groupExamsByExitYear,
  isExitExamYear,
  yearHubPath,
  yearLabel,
  yearRangeLabel,
} from "./exitExamYears.ts";

const DEC_2026 = new Date(Date.UTC(2026, 11, 21));

test("works out the Ethiopian year", () => {
  assert.equal(ethiopianYear(DEC_2026), 2019);
  assert.equal(ethiopianYear(new Date(Date.UTC(2026, 6, 1))), 2018);
  assert.equal(ethiopianYear(new Date(Date.UTC(2026, 8, 11))), 2019);
});

test("only exit exam years from 2015 E.C. to this year get pages", () => {
  assert.equal(isExitExamYear("2015", DEC_2026), true);
  assert.equal(isExitExamYear(2019, DEC_2026), true);
  assert.equal(isExitExamYear("2014", DEC_2026), false); // before the first exit exam
  assert.equal(isExitExamYear("2012", DEC_2026), false); // licensure exams
  assert.equal(isExitExamYear("2022", DEC_2026), false); // a Gregorian year typed as E.C.
  assert.equal(isExitExamYear("2024", DEC_2026), false);
  assert.equal(isExitExamYear("2020", DEC_2026), false); // the future
  assert.equal(isExitExamYear("accounting-and-finance", DEC_2026), false);
  assert.equal(isExitExamYear("201", DEC_2026), false);
});

test("normalises year labels so one year is never split in two", () => {
  assert.equal(examYearKey("2016", DEC_2026), "2016");
  assert.equal(examYearKey("2016 E.C.", DEC_2026), "2016");
  assert.equal(examYearKey("2016 EC", DEC_2026), "2016");
  assert.equal(examYearKey("2016/17", DEC_2026), "2016");
  assert.equal(examYearKey("someone@example.com", DEC_2026), null);
  assert.equal(examYearKey(null, DEC_2026), null);
  assert.equal(examYearKey("2024 E.C.", DEC_2026), null);
});

test("groups exams by exit exam year, newest first", () => {
  const exams = [
    { id: "1", year: "2015" },
    { id: "2", year: "2016 E.C." },
    { id: "3", year: "2016" },
    { id: "4", year: null },
    { id: "5", year: "2018 E.C." },
    { id: "6", year: "2022 E.C." },
  ];
  const groups = groupExamsByExitYear(exams, DEC_2026);
  assert.deepEqual(
    groups.map((g) => [g.year, g.exams.map((e) => e.id)]),
    [
      ["2018", ["5"]],
      ["2016", ["2", "3"]],
      ["2015", ["1"]],
    ],
  );
  assert.deepEqual(
    examsForYear(exams, "2016", DEC_2026).map((e) => e.id),
    ["2", "3"],
  );
});

test("labels and paths", () => {
  assert.equal(gregorianSpan(2015), "2022/23");
  assert.equal(gregorianSpan("2016"), "2023/24");
  assert.equal(yearLabel("2016"), "2016 E.C.");
  assert.equal(yearHubPath("2016"), "/exams/exit-exam/2016");
  assert.equal(departmentYearPath("/exams/exit-exam/nursing", "2017"), "/exams/exit-exam/nursing/2017");
  assert.equal(yearRangeLabel(["2016", "2015", "2018"]), "2015–2018 E.C.");
  assert.equal(yearRangeLabel(["2017"]), "2017 E.C.");
  assert.equal(yearRangeLabel([]), "");
});

test("year titles fit a search results page", () => {
  assert.equal(departmentYearTitle("Nursing", "2016"), "Nursing Exit Exam 2016 E.C. Questions and Answers");
  assert.equal(
    departmentYearTitle("Accounting and Finance", "2016"),
    "Accounting & Finance Exit Exam 2016 E.C. Questions",
  );
  assert.equal(
    compactDepartmentName("Management / Business Administration / Business Management"),
    "Management & Business Administration",
  );
  for (const name of [
    "Management / Business Administration / Business Management",
    "Educational Development Planning and Management",
    "Public Administration and Development Management",
    "Rural Development and Agricultural Extension",
  ]) {
    const title = departmentYearTitle(name, "2017");
    assert.ok(title.length <= 55, `${title} is ${title.length} characters`);
    assert.ok(title.includes("2017"), title);
  }
});

test("year FAQs use the real counts and never call a model exam official", () => {
  const faqs = departmentYearFaqs({
    name: "Accounting and Finance",
    year: "2016",
    examCount: 3,
    freeCount: 1,
    otherYears: ["2015", "2016", "2017"],
    passMark: 50,
  });
  assert.match(faqs[0].answer, /3 Accounting and Finance exams from 2016 E\.C\. \(2023\/24 G\.C\.\)/);
  assert.match(faqs[0].answer, /1 is free to practise/);
  assert.match(faqs[1].answer, /title says what it is/);
  assert.match(faqs[3].answer, /2017 E\.C\., 2015 E\.C\./);
  assert.equal(
    departmentYearFaqs({ name: "Law", year: "2018", examCount: 1, freeCount: 0, otherYears: ["2018"], passMark: 50 }).length,
    3,
  );
});
