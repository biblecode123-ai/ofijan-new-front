/**
 * What a student needs to open an exam. Used by every "Free" label, count and
 * sample so they can't disagree. Pure, so it can be unit tested.
 */
export type ExamAccess = "free" | "premium" | "password";

export function examAccess(exam: { isPremium: boolean; audience: string; hasPassword?: boolean }): ExamAccess {
  if (exam.isPremium || (exam.audience !== "" && exam.audience !== "public")) return "premium";
  return exam.hasPassword ? "password" : "free";
}

export const EXAM_ACCESS_LABEL: Record<ExamAccess, string> = {
  free: "Free",
  premium: "Premium",
  password: "Needs password",
};
