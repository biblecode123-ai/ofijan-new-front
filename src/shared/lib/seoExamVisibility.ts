import { isFocusCategoryId } from "./examCategories";

/**
 * True only when an exam's category is positively identified as Exit Exam
 * (5) or NGAT/GAT (7). Unknown categories are never assumed to be in scope.
 */
export function isFocusExamCategory(value: unknown): boolean {
  if (value == null || value === "") return false;
  if (isFocusCategoryId(typeof value === "number" || typeof value === "string" ? value : null)) return true;

  const label = String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  return new Set([
    "exitexam",
    "exitexams",
    "gat",
    "ngat",
    "ngatgat",
    "gatngat",
    "graduateadmissiontest",
    "nationalgraduateadmissiontest",
  ]).has(label);
}

type ExamRecord = {
  id?: unknown;
  exam_category_id?: unknown;
  category_id?: unknown;
  exam_category?: unknown;
  category?: unknown;
  department_id?: unknown;
  department?: unknown;
};

/**
 * Sitemap inclusion rule. Explicit category data takes precedence; if the
 * category is absent, a department must be positively identified from the
 * focus-department list. Missing/unknown data is excluded by default.
 */
export function isIndexableFocusExam(
  exam: ExamRecord,
  focusDepartmentIds: ReadonlySet<string>,
): boolean {
  const nestedCategory =
    exam.exam_category && typeof exam.exam_category === "object"
      ? (exam.exam_category as { id?: unknown; slug?: unknown; name?: unknown })
      : null;
  const category =
    exam.exam_category_id ??
    exam.category_id ??
    nestedCategory?.id ??
    (typeof exam.category === "object" && exam.category !== null
      ? (exam.category as { id?: unknown; slug?: unknown; name?: unknown }).id ??
        (exam.category as { slug?: unknown; name?: unknown }).slug ??
        (exam.category as { name?: unknown }).name
      : exam.category) ??
    nestedCategory?.slug ??
    nestedCategory?.name;

  if (category != null && category !== "") return isFocusExamCategory(category);

  const nestedDepartment =
    exam.department && typeof exam.department === "object"
      ? (exam.department as { id?: unknown })
      : null;
  const departmentId = exam.department_id ?? nestedDepartment?.id;
  return departmentId != null && focusDepartmentIds.has(String(departmentId));
}
