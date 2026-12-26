import { isFocusCategoryId } from "./examCategories.ts";

/**
 * True only when an exam's category is positively identified as Exit Exam
 * (5) or NGAT/GAT (7). Unknown categories are never assumed to be in scope.
 */
const FOCUS_CATEGORY_LABELS = new Set([
  "exitexam",
  "exitexams",
  "gat",
  "ngat",
  "ngatgat",
  "gatngat",
  "graduateadmissiontest",
  "nationalgraduateadmissiontest",
]);

export function isFocusExamCategory(value: unknown): boolean {
  if (value == null || value === "") return false;
  if (typeof value === "number") return isFocusCategoryId(value);

  const raw = String(value).trim();
  if (/^\d+$/.test(raw)) return isFocusCategoryId(Number(raw));

  const label = raw.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return FOCUS_CATEGORY_LABELS.has(label);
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
    (typeof exam.exam_category === "string" ? exam.exam_category : null) ??
    (typeof exam.category === "object" && exam.category !== null
      ? (exam.category as { id?: unknown; slug?: unknown; name?: unknown }).id ??
        (exam.category as { slug?: unknown; name?: unknown }).slug ??
        (exam.category as { name?: unknown }).name
      : exam.category) ??
    nestedCategory?.slug ??
    nestedCategory?.name;

  if (category != null && category !== "" && String(category).trim() !== "0") return isFocusExamCategory(category);

  const nestedDepartment =
    exam.department && typeof exam.department === "object"
      ? (exam.department as { id?: unknown })
      : null;
  const departmentId = exam.department_id ?? nestedDepartment?.id;
  return departmentId != null && focusDepartmentIds.has(String(departmentId));
}
