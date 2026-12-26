/**
 * Readable link text for an exam. Never returns the raw /exam/{id} URL: it
 * uses the exam title, and falls back to a plain label built from the
 * department and year when the title is missing or blank.
 */
export function cleanExamText(value: unknown): string {
  return String(value ?? "")
    .replace(/[\u200B-\u200D\uFEFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function examLinkTitle(
  exam: { title?: string | null; year?: string | null },
  departmentName?: string,
): string {
  const title = cleanExamText(exam?.title).replace(/\.+$/, "").trim();
  if (title) return title;
  const base = departmentName ? `${departmentName} exit exam` : "Exit exam";
  const year = cleanExamText(exam?.year);
  return year ? `${base} ${year}` : `${base} practice exam`;
}
