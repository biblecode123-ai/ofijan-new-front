/**
 * Real Exam Report Service
 *
 * Implements authoritative result calculation, pass/fail evaluation,
 * question-by-question review structuring, and summary analytics
 * for Ofijan Real Exams.
 */

export interface RealExamAttemptRow {
  id: number | string;
  exam_id: number | string;
  exam_title: string;
  category: string;
  department?: string | null;
  university?: string | null;
  start_time: string;
  end_time?: string | null;
  duration_seconds: number;
  allowed_duration_minutes: number;
  total_questions: number;
  answered_questions: number;
  correct_answers: number;
  incorrect_answers: number;
  unanswered_questions: number;
  score: number;
  max_score: number;
  percentage: number;
  pass_mark: number;
  result: 'Passed' | 'Failed' | 'In Progress';
  status: 'completed' | 'expired' | 'in_progress' | 'started' | 'abandoned';
}

export interface RealExamSummaryOverview {
  total_attempted: number;
  total_completed: number;
  total_passed: number;
  total_failed: number;
  average_score: number;
  total_correct: number;
  total_incorrect: number;
  total_unanswered: number;
}

export interface ReviewQuestionItem {
  question_number: number;
  id: number | string;
  question_text: string;
  media_url?: string | null;
  options: Array<{
    id?: number | string;
    text: string;
    is_correct?: boolean;
    is_selected?: boolean;
  }>;
  selected_answer?: string | null;
  selected_option_id?: number | string | null;
  correct_answer?: string | null;
  correct_option_id?: number | string | null;
  status: 'correct' | 'incorrect' | 'unanswered';
  marks_awarded: number;
  max_marks: number;
  explanation?: string | null;
  topic?: string | null;
  course?: string | null;
}

export interface DetailedRealExamReport {
  attempt_id: number | string;
  exam_id: number | string;
  exam_title: string;
  category: string;
  department?: string | null;
  university?: string | null;
  attempt_date: string;
  start_time: string;
  end_time?: string | null;
  actual_duration_seconds: number;
  allowed_duration_minutes: number;
  status: 'completed' | 'expired' | 'in_progress' | 'started' | 'abandoned';
  pass_mark: number;
  score: number;
  max_score: number;
  percentage: number;
  result: 'Passed' | 'Failed' | 'In Progress';
  summary: {
    total_questions: number;
    answered: number;
    correct: number;
    incorrect: number;
    unanswered: number;
    marks_obtained: number;
    marks_lost: number;
  };
  questions: ReviewQuestionItem[];
}

/** Check if an attempt belongs to Real Exam mode */
export function isRealExamAttempt(raw: any): boolean {
  if (!raw) return false;
  const modeStr = String(raw.mode || raw.exam_mode || '').toLowerCase();
  const catStr = String(raw.category || raw.exam?.category?.name || raw.exam?.category || '').toLowerCase();
  const titleStr = String(raw.exam_title || raw.exam?.exam_title || raw.exam?.title || raw.exam?.name || '').toLowerCase();

  return (
    modeStr.includes('real') ||
    catStr.includes('real') ||
    titleStr.includes('real exam') ||
    Boolean(raw.is_real_exam) ||
    Boolean(raw.real_exam_id)
  );
}

/** Compute pass/fail result based on authoritative score and pass threshold */
export function evaluatePassFail(
  percentage: number,
  passMark: number,
  status: string
): 'Passed' | 'Failed' | 'In Progress' {
  if (status === 'started' || status === 'in_progress') {
    return 'In Progress';
  }
  // Completed or Expired attempts are graded against configured pass mark
  return percentage >= passMark ? 'Passed' : 'Failed';
}

/** Normalizes a raw backend attempt into a RealExamAttemptRow */
export function normalizeRealExamAttempt(raw: any): RealExamAttemptRow {
  const id = raw.id || raw.attempt_id;
  const examId = raw.exam_id || raw.exam?.id;
  const examTitle =
    raw.exam_title ||
    raw.exam?.exam_title ||
    raw.exam?.title ||
    raw.exam?.name ||
    'Real Exam';

  const category = 'Real Exam';
  const department =
    raw.department ||
    raw.exam?.department?.name ||
    raw.exam?.department ||
    raw.student?.department?.name ||
    null;

  const university =
    raw.university ||
    raw.exam?.university?.name ||
    raw.exam?.university ||
    raw.student?.university?.name ||
    null;

  const startTime = raw.start_time || raw.created_at || new Date().toISOString();
  const endTime = raw.end_time || raw.completed_at || raw.submitted_at || null;

  const allowedMinutes = Number(raw.exam?.duration || raw.duration_minutes || 60);
  const timeTaken = Number(raw.time_taken || raw.duration_seconds || 0);

  const totalQuestions = Math.max(1, Number(raw.total_questions || raw.questions_count || 0));
  const correct = Number(raw.correct_answers || raw.correct || 0);
  const wrong = Number(raw.wrong_answers || raw.incorrect || 0);
  const answered = Number(raw.answered_questions || correct + wrong);
  const unanswered = Math.max(0, totalQuestions - (correct + wrong));

  const maxScore = Number(raw.max_score || totalQuestions);
  const rawScore = Number(raw.score != null ? raw.score : correct);
  const percentage = Number(
    raw.percentage != null
      ? raw.percentage
      : maxScore > 0
      ? ((rawScore / maxScore) * 100).toFixed(1)
      : 0
  );

  const passMark = Number(
    raw.pass_mark || raw.exam?.pass_mark || raw.exam?.passing_score || 50
  );

  const status = (raw.status || 'completed').toLowerCase() as RealExamAttemptRow['status'];
  const result = evaluatePassFail(percentage, passMark, status);

  return {
    id,
    exam_id: examId,
    exam_title: examTitle,
    category,
    department,
    university,
    start_time: startTime,
    end_time: endTime,
    duration_seconds: timeTaken,
    allowed_duration_minutes: allowedMinutes,
    total_questions: totalQuestions,
    answered_questions: answered,
    correct_answers: correct,
    incorrect_answers: wrong,
    unanswered_questions: unanswered,
    score: rawScore,
    max_score: maxScore,
    percentage,
    pass_mark: passMark,
    result,
    status,
  };
}

/** Computes high-level overview KPIs across a student's Real Exam attempts */
export function computeRealExamOverview(
  attempts: RealExamAttemptRow[]
): RealExamSummaryOverview {
  let totalAttempted = attempts.length;
  let totalCompleted = 0;
  let totalPassed = 0;
  let totalFailed = 0;
  let sumScore = 0;
  let totalCorrect = 0;
  let totalIncorrect = 0;
  let totalUnanswered = 0;

  for (const a of attempts) {
    if (a.status === 'completed' || a.status === 'expired') {
      totalCompleted += 1;
      sumScore += a.percentage;
      if (a.result === 'Passed') {
        totalPassed += 1;
      } else {
        totalFailed += 1;
      }
    }
    totalCorrect += a.correct_answers;
    totalIncorrect += a.incorrect_answers;
    totalUnanswered += a.unanswered_questions;
  }

  const avgScore = totalCompleted > 0 ? Number((sumScore / totalCompleted).toFixed(1)) : 0;

  return {
    total_attempted: totalAttempted,
    total_completed: totalCompleted,
    total_passed: totalPassed,
    total_failed: totalFailed,
    average_score: avgScore,
    total_correct: totalCorrect,
    total_incorrect: totalIncorrect,
    total_unanswered: totalUnanswered,
  };
}

/** Formats duration into human readable string (e.g. "45m 20s") */
export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0s';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  if (m === 0) return `${s}s`;
  return `${m}m ${s > 0 ? `${s}s` : ''}`.trim();
}
