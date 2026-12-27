import type { HomepageStats } from "./homeTypes";

type Totals = Pick<HomepageStats, "questionCount" | "exitExamDepartmentCount">;

/**
 * "It currently has N practice questions, with Exit Exams for N departments."
 * Zero means the statistics service gave no figure, so that part is left out.
 */
export function homeTotals({ questionCount, exitExamDepartmentCount }: Totals): string | null {
  const format = (n: number) => n.toLocaleString("en-US");
  const departments = `Exit Exams for ${format(exitExamDepartmentCount)} department${exitExamDepartmentCount === 1 ? "" : "s"}`;
  if (questionCount > 0) {
    return `It currently has ${format(questionCount)} practice questions${exitExamDepartmentCount > 0 ? `, with ${departments}` : ""}.`;
  }
  return exitExamDepartmentCount > 0 ? `It currently has ${departments}.` : null;
}
