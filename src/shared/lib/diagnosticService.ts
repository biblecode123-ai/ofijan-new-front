/**
 * Diagnostic Service
 *
 * Implements benchmark evaluation, course/module performance grouping,
 * revision recommendation generation, and missed question extraction for
 * Ofijan Exams diagnostic results dashboard.
 */

export interface DiagnosticOutcome {
  passed: boolean;
  scorePercentage: number;
  passMark: number;
  label: string;
  tone: 'passed' | 'failed';
}

export interface ModulePerformance {
  name: string;
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unansweredQuestions: number;
  scorePercentage: number;
  status: 'Mastered' | 'Proficient' | 'Revision Required' | 'Early signal';
  tone: 'mastered' | 'proficient' | 'revision' | 'limited';
}

export interface DiagnosticQuestionReview {
  questionId: number | string;
  questionNumber: number;
  questionText: string;
  mediaUrl?: string | null;
  questionType?: string;
  points: number;
  studentAnswer: string | null;
  studentOptionId?: number | string | null;
  correctAnswer: string | null;
  correctOptionId?: number | string | null;
  status: 'correct' | 'incorrect' | 'unanswered';
  explanation?: string | null;
  referenceSource?: string | null;
  flagged?: boolean;
  historicalCorrectRate?: number | null;
  courseName?: string | null;
  topicName?: string | null;
  /** Every curriculum place of the question, main one first. */
  places?: import('./apiTypes').ReviewPlace[];
  /** Published short notes covering those places. */
  relatedNotes?: import('./apiTypes').ReviewNote[];
  /** The question was edited after this attempt; text shown is the version answered. */
  versionChanged?: boolean;
  options: Array<{
    id: number | string;
    text: string;
    isCorrect?: boolean;
    isSelected?: boolean;
  }>;
}

/**
 * Evaluates outcome against configured passing benchmark.
 * Default benchmark: 50% unless the exam configuration specifies another threshold.
 */
export function calculateOutcome(
  percentage: number | null | undefined,
  passMark: number | null | undefined = 50
): DiagnosticOutcome {
  const safePercentage = Math.round((Number(percentage) || 0) * 100) / 100;
  const safePassMark = Number(passMark) > 0 ? Number(passMark) : 50;
  const passed = safePercentage >= safePassMark;

  return {
    passed,
    scorePercentage: safePercentage,
    passMark: safePassMark,
    label: passed
      ? 'PASSED — Passing Benchmark Met'
      : 'BELOW PASSING BENCHMARK — Revision Recommended',
    tone: passed ? 'passed' : 'failed',
  };
}

/**
 * Assigns diagnostic status label and tone based on percentage:
 * - 75%–100%: Mastered
 * - 50%–74.99%: Proficient
 * - Below 50%: Revision Required
 */
export function getDiagnosticStatus(percentage: number): {
  status: 'Mastered' | 'Proficient' | 'Revision Required';
  tone: 'mastered' | 'proficient' | 'revision';
} {
  if (percentage >= 75) {
    return { status: 'Mastered', tone: 'mastered' };
  }
  if (percentage >= 50) {
    return { status: 'Proficient', tone: 'proficient' };
  }
  return { status: 'Revision Required', tone: 'revision' };
}

/**
 * Formats seconds into human-readable duration string (e.g. "1h 42m" or "25m 14s").
 */
export function formatTimeTaken(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || isNaN(seconds) || seconds <= 0) {
    return '0m';
  }
  const totalSeconds = Math.round(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds > 0 ? `${remainingSeconds}s` : ''}`.trim();
  }
  return `${remainingSeconds}s`;
}

/**
 * Formats allowed duration in minutes (e.g. 120 -> "2h 00m", 90 -> "1h 30m", 60 -> "1h 00m").
 */
export function formatTimeAllowed(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || isNaN(minutes) || minutes <= 0) {
    return 'Untimed';
  }
  const totalMinutes = Math.round(minutes);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  if (hours > 0) {
    return `${hours}h ${mins > 0 ? `${String(mins).padStart(2, '0')}m` : '00m'}`;
  }
  return `${totalMinutes}m`;
}

/**
 * Calculates average time per question safely.
 */
export function calculateAverageTimePerQuestion(
  durationSeconds: number | null | undefined,
  questionCount: number | null | undefined
): string {
  const dur = Number(durationSeconds) || 0;
  const count = Number(questionCount) || 0;
  if (dur <= 0 || count <= 0) return '—';
  const avg = dur / count;
  return `${avg % 1 === 0 ? avg : avg.toFixed(1)}s`;
}

/**
 * Groups question review items by their course/module/topic relationship.
 * Never divides by zero.
 */
export function groupPerformanceByModule(
  questions: DiagnosticQuestionReview[],
  academicBreakdown?: any
): ModulePerformance[] {
  // If questions are present, group by question metadata
  if (Array.isArray(questions) && questions.length > 0) {
    const groupMap = new Map<
      string,
      {
        total: number;
        correct: number;
        incorrect: number;
        unanswered: number;
        earnedMarks: number;
        possibleMarks: number;
      }
    >();

    for (const q of questions) {
      const groupName =
        (q.courseName && q.courseName.trim()) ||
        (q.topicName && q.topicName.trim()) ||
        'General';

      if (!groupMap.has(groupName)) {
        groupMap.set(groupName, {
          total: 0,
          correct: 0,
          incorrect: 0,
          unanswered: 0,
          earnedMarks: 0,
          possibleMarks: 0,
        });
      }

      const grp = groupMap.get(groupName)!;
      grp.total += 1;
      const pts = Number(q.points) || 1;
      grp.possibleMarks += pts;

      if (q.status === 'correct') {
        grp.correct += 1;
        grp.earnedMarks += pts;
      } else if (q.status === 'incorrect') {
        grp.incorrect += 1;
      } else {
        grp.unanswered += 1;
      }
    }

    const result: ModulePerformance[] = [];
    for (const [name, stats] of groupMap.entries()) {
      if (stats.total === 0) continue;
      const pct =
        stats.possibleMarks > 0
          ? Math.round((stats.earnedMarks / stats.possibleMarks) * 1000) / 10
          : Math.round((stats.correct / stats.total) * 1000) / 10;
      // A single diagnostic item is a signal, not enough evidence to claim
      // that a course is mastered or weak. Require at least three answers.
      const { status, tone } = stats.total < 3
        ? { status: 'Early signal' as const, tone: 'limited' as const }
        : getDiagnosticStatus(pct);

      result.push({
        name,
        totalQuestions: stats.total,
        correctAnswers: stats.correct,
        incorrectAnswers: stats.incorrect,
        unansweredQuestions: stats.unanswered,
        scorePercentage: pct,
        status,
        tone,
      });
    }

    return result.sort((a, b) => a.name.localeCompare(b.name));
  }

  // Fallback to academic_breakdown if questions array is empty
  if (academicBreakdown?.by_course && typeof academicBreakdown.by_course === 'object') {
    const result: ModulePerformance[] = [];
    for (const [name, data] of Object.entries(academicBreakdown.by_course)) {
      const d = data as any;
      const total = Number(d.total || d.total_questions || 0);
      if (total <= 0) continue;
      const correct = Number(d.correct || d.correct_count || 0);
      const incorrect = Number(d.incorrect || d.incorrect_count || Math.max(0, total - correct));
      const unanswered = Number(d.unanswered || d.unanswered_count || 0);
      const accuracy = Number(
        d.accuracy != null
          ? d.accuracy
          : total > 0
          ? Math.round((correct / total) * 1000) / 10
          : 0
      );
      const { status, tone } = total < 3
        ? { status: 'Early signal' as const, tone: 'limited' as const }
        : getDiagnosticStatus(accuracy);

      result.push({
        name,
        totalQuestions: total,
        correctAnswers: correct,
        incorrectAnswers: incorrect,
        unansweredQuestions: unanswered,
        scorePercentage: accuracy,
        status,
        tone,
      });
    }

    return result.sort((a, b) => a.name.localeCompare(b.name));
  }

  return [];
}

/**
 * Identifies the two lowest-performing modules using actual performance data.
 * Excludes modules with no scorable questions.
 * Handles ties deterministically by lowest percentage, then higher question count, then alphabetical.
 */
export function getRevisionRecommendations(modules: ModulePerformance[]): {
  recommendationText: string;
  weakModules: string[];
} {
  const scorableModules = modules.filter((m) => m.totalQuestions >= 3);

  if (scorableModules.length === 0) {
    return {
      recommendationText: 'This is an initial signal, not a mastery judgement. Answer more questions in each course so your performance profile can confirm strengths and learning gaps.',
      weakModules: [],
    };
  }

  // Sort by lowest scorePercentage, then highest totalQuestions, then alphabetical name
  const sorted = [...scorableModules].sort((a, b) => {
    if (a.scorePercentage !== b.scorePercentage) {
      return a.scorePercentage - b.scorePercentage;
    }
    if (a.totalQuestions !== b.totalQuestions) {
      return b.totalQuestions - a.totalQuestions;
    }
    return a.name.localeCompare(b.name);
  });

  if (sorted.length === 1) {
    const mod = sorted[0];
    return {
      recommendationText: `Recommended revision: Focus on ${mod.name} to improve your performance.`,
      weakModules: [mod.name],
    };
  }

  const mod1 = sorted[0];
  const mod2 = sorted[1];
  return {
    recommendationText: `Recommended revision: Focus on ${mod1.name} and ${mod2.name} to improve your performance.`,
    weakModules: [mod1.name, mod2.name],
  };
}

/**
 * Extracts missed question IDs (incorrect + unanswered) from questions.
 * Excludes correct answers.
 * Deduplicates question IDs while preserving order.
 */
export function identifyMissedQuestionIds(
  questions: DiagnosticQuestionReview[]
): (number | string)[] {
  if (!Array.isArray(questions)) return [];

  const seen = new Set<string>();
  const missedIds: (number | string)[] = [];

  for (const q of questions) {
    if (q.status === 'incorrect' || q.status === 'unanswered') {
      const key = String(q.questionId);
      if (!seen.has(key)) {
        seen.add(key);
        missedIds.push(q.questionId);
      }
    }
  }

  return missedIds;
}

/**
 * Counts questions by filter category.
 */
export function getFilterCounts(questions: DiagnosticQuestionReview[]) {
  const all = questions.length;
  const incorrect = questions.filter((q) => q.status === 'incorrect').length;
  const flagged = questions.filter((q) => Boolean(q.flagged)).length;
  const unanswered = questions.filter((q) => q.status === 'unanswered').length;

  return {
    all,
    incorrect,
    flagged,
    unanswered,
  };
}
