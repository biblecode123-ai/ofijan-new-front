/**
 * Plain helpers for the student performance page (/student/performance).
 * They only reshape what the backend sends; nothing here invents a number.
 */

export interface OverviewNumbers {
  total_attempts: number;
  total_questions_attempted: number;
  total_correct: number;
  total_incorrect: number;
  overall_accuracy: number;
}

export interface CourseNumbers {
  total: number;
  correct: number;
  accuracy: number;
}

const whole = (value: unknown): number => {
  const n = Math.floor(Number(value) || 0);
  return n > 0 ? n : 0;
};

const percent = (value: unknown): number => {
  const n = Number(value) || 0;
  return Math.max(0, Math.min(100, Math.round(n)));
};

/** The opening sentence of the page, from the student's own totals. */
export function performanceHeadline(overview: OverviewNumbers | null | undefined): string {
  if (!overview || whole(overview.total_attempts) === 0) return "Take a practice exam to see where you stand.";
  return `You answer ${percent(overview.overall_accuracy)}% of questions correctly.`;
}

/** The line under the headline: how many questions and exams the figure comes from. */
export function performanceSubline(overview: OverviewNumbers | null | undefined): string {
  if (!overview || whole(overview.total_attempts) === 0) {
    return "Your accuracy, strongest courses and weak topics show up here after your first practice exam.";
  }
  const questions = whole(overview.total_questions_attempted);
  const correct = whole(overview.total_correct);
  const exams = whole(overview.total_attempts);
  return `That's ${correct} of ${questions} ${questions === 1 ? "question" : "questions"} over ${exams} practice ${
    exams === 1 ? "exam" : "exams"
  }.`;
}

/** Mastery codes from the backend, said in words a student understands. */
export function masteryLabel(mastery: string | null | undefined): string {
  const key = String(mastery ?? "").trim().toLowerCase();
  const labels: Record<string, string> = {
    mastery: "Mastered",
    proficient: "Proficient",
    developing: "Developing",
    emerging: "Emerging",
    insufficient: "Needs work",
    beginner: "Beginner",
  };
  if (labels[key]) return labels[key];
  return key ? key.charAt(0).toUpperCase() + key.slice(1) : "Beginner";
}

/**
 * How the attempted questions split into correct, wrong and left blank, as
 * whole percentages of the total. Blank is whatever is neither correct nor wrong.
 */
export function answerSplit(overview: OverviewNumbers | null | undefined): {
  correct: number;
  incorrect: number;
  blank: number;
  blankCount: number;
} {
  const total = whole(overview?.total_questions_attempted);
  const correct = Math.min(whole(overview?.total_correct), total);
  const incorrect = Math.min(whole(overview?.total_incorrect), total - correct);
  const blankCount = Math.max(0, total - correct - incorrect);
  if (total === 0) return { correct: 0, incorrect: 0, blank: 0, blankCount: 0 };
  const c = Math.round((correct / total) * 100);
  const i = Math.round((incorrect / total) * 100);
  return { correct: c, incorrect: i, blank: Math.max(0, 100 - c - i), blankCount };
}

/**
 * The course with the highest accuracy and, when there are two or more, the
 * one with the lowest. Ties keep the backend's order.
 */
export function courseExtremes<T extends CourseNumbers>(
  byCourse: Record<string, T> | null | undefined,
): { strongest: { name: string; stats: T } | null; weakest: { name: string; stats: T } | null } {
  const entries = Object.entries(byCourse ?? {}).filter(([, s]) => s && whole(s.total) > 0);
  if (entries.length === 0) return { strongest: null, weakest: null };
  const sorted = [...entries].sort(([, a], [, b]) => (Number(b.accuracy) || 0) - (Number(a.accuracy) || 0));
  const [topName, topStats] = sorted[0];
  const strongest = { name: topName, stats: topStats };
  if (sorted.length < 2) return { strongest, weakest: null };
  const [lowName, lowStats] = sorted[sorted.length - 1];
  return { strongest, weakest: { name: lowName, stats: lowStats } };
}
