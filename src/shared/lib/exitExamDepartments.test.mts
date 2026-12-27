import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildExitExamDepartmentIndex,
  cleanDepartmentName,
  departmentCourses,
  departmentFaqs,
  departmentField,
  departmentSlug,
  exitExamHrefMap,
  findById,
  findBySlug,
  groupByField,
} from "./exitExamDepartments.ts";
import { isFocusCategoryId, isStudentFacingCategory } from "./examCategories.ts";

test("fixes common spelling mistakes in department names", () => {
  assert.equal(cleanDepartmentName("Managment"), "Management");
  assert.equal(cleanDepartmentName("Civil Egineering"), "Civil Engineering");
  assert.equal(cleanDepartmentName("  Accounting   and Finance "), "Accounting and Finance");
});

test("fixes the casing of short names and acronyms", () => {
  assert.equal(cleanDepartmentName("Mis"), "MIS");
  assert.equal(cleanDepartmentName("MIS"), "MIS");
  assert.equal(cleanDepartmentName("Public Health officer"), "Public Health Officer");
  assert.equal(cleanDepartmentName("GIS (Geographic Information Systems)"), "GIS (Geographic Information Systems)");
  assert.equal(departmentSlug("Mis"), "mis");
  assert.equal(departmentSlug("Public Health officer"), "public-health-officer");
});

test("re-cases names typed all in lower or upper case", () => {
  assert.equal(cleanDepartmentName("computer science"), "Computer Science");
  assert.equal(cleanDepartmentName("NURSING"), "Nursing");
});

test("makes readable slugs", () => {
  assert.equal(departmentSlug("Accounting & Finance"), "accounting-and-finance");
  assert.equal(departmentSlug("Computer Science"), "computer-science");
  assert.equal(departmentSlug("Managment"), "management");
});

const departments = [
  { id: 50, name: "Accounting and Finance", exams_count: 12, exam_category_id: 5 },
  { id: 9, name: "Nursing", exams_count: 4, exam_category_id: 5 },
  { id: 70, name: "Accounting & Finance", exams_count: 1, exam_category_id: 5 },
  { id: 57, name: "NGAT", exams_count: 6, exam_category_id: 7 },
  { id: 3, name: "Biology", exams_count: 2, exam_category_id: 3 },
  { id: 12, name: "Software Engineering", exams_count: 0, category_id: "5" },
];

test("indexes only exit exam departments", () => {
  const index = buildExitExamDepartmentIndex(departments);
  assert.deepEqual(index.map((d) => d.id).sort(), ["12", "50", "70", "9"]);
});

test("the lowest id keeps a shared slug, whatever the order", () => {
  const a = buildExitExamDepartmentIndex(departments);
  const b = buildExitExamDepartmentIndex([...departments].reverse());
  assert.equal(findById(a, 50)?.slug, "accounting-and-finance");
  assert.equal(findById(a, 70)?.slug, "accounting-and-finance-70");
  assert.deepEqual(a, b);
});

test("finds departments by slug and builds paths", () => {
  const index = buildExitExamDepartmentIndex(departments);
  const nursing = findBySlug(index, "Nursing");
  assert.equal(nursing?.id, "9");
  assert.equal(nursing?.path, "/exams/exit-exam/nursing");
  assert.equal(findBySlug(index, "missing"), undefined);
  assert.equal(exitExamHrefMap(departments).get("50"), "/exams/exit-exam/accounting-and-finance");
  assert.equal(exitExamHrefMap(departments).get("57"), undefined);
});

test("groups departments by field", () => {
  assert.equal(departmentField("Midwifery"), "Health sciences");
  assert.equal(departmentField("Accounting and Finance"), "Business and economics");
  assert.equal(departmentField("Software Engineering"), "Computing and IT");
  assert.equal(departmentField("Civil Engineering"), "Engineering and architecture");
  assert.equal(departmentField("Animal Science"), "Agriculture and veterinary science");
  const groups = groupByField(buildExitExamDepartmentIndex(departments));
  assert.deepEqual(groups.map((g) => g.field), ["Health sciences", "Business and economics", "Computing and IT"]);
});

test("biodiversity departments are grouped with natural sciences", () => {
  assert.equal(departmentField("Accounting"), "Business and economics");
  assert.equal(departmentField("Biodiversity"), "Natural and computational sciences");
});

test("lists course areas for known departments only", () => {
  assert.ok(departmentCourses("Medical Laboratory Science").includes("Clinical chemistry"));
  assert.ok(departmentCourses("Nursing").includes("Fundamentals of nursing"));
  assert.ok(departmentCourses("Agricultural Economics").includes("Farm management"));
  assert.ok(departmentCourses("Pharmacy").includes("Clinical pharmacy and therapeutics"));
  assert.ok(departmentCourses("Computer Science").includes("Data structures and algorithms"));
  assert.ok(departmentCourses("Information Technology").includes("Database administration"));
  assert.ok(departmentCourses("Management / Business Administration / Business Management").includes("Principles of management"));
  assert.ok(departmentCourses("Amharic Language and Literature").includes("Amharic literature and literary history"));
  assert.deepEqual(departmentCourses("Some New Program"), []);
});

test("writes accurate department FAQs without an unsupported national pass mark", () => {
  const faqs = departmentFaqs("Nursing", 4);
  assert.equal(faqs.length, 3);
  assert.ok(faqs[0].question.includes("Nursing"));
  assert.ok(faqs[0].answer.includes("4 Nursing exit exam practice sets"));
  assert.ok(faqs.some((f) => f.answer.includes("official blueprint")));
  assert.ok(faqs.every((f) => !/50%|pass mark|exam is held twice a year/i.test(f.answer)));
  const emptyFaqs = departmentFaqs("Nursing", 0);
  assert.ok(emptyFaqs[0].answer.includes("no Nursing exit exam practice sets published"));
});

test("FAQs say what is free only when something is", () => {
  const some = departmentFaqs("Nursing", 4, false, 1);
  assert.equal(some.length, 5);
  assert.ok(some.some((f) => f.answer.includes("1 of the 4 Nursing exams on this page is free")));
  assert.ok(departmentFaqs("Nursing", 4, false, 4).some((f) => f.answer.includes("Every Nursing exam")));
});

test("FAQs direct students to verified blueprint sources", () => {
  const without = departmentFaqs("Nursing", 4).find((f) => f.question.includes("cover"))!;
  assert.ok(!/official course list|blueprint page on Ofijan/.test(without.answer));
  assert.ok(without.answer.includes("official blueprint and curriculum"));
  assert.ok(!without.answer.includes("Ministry of Education"));
  const withBp = departmentFaqs("Nursing", 4, true).find((f) => f.question.includes("cover"))!;
  assert.ok(withBp.answer.includes("published Nursing blueprint on Ofijan"));
  assert.ok(withBp.answer.includes("courses, chapters and topics"));
});

test("only the exit exam and NGAT categories face students", () => {
  assert.equal(isFocusCategoryId(5), true);
  assert.equal(isFocusCategoryId(7), true);
  assert.equal(isFocusCategoryId(3), false);
  assert.equal(isStudentFacingCategory("exit-exam"), true);
  assert.equal(isStudentFacingCategory("ngat"), true);
  assert.equal(isStudentFacingCategory("grade-12"), false);
  assert.equal(isStudentFacingCategory("job-exam"), false);
});
