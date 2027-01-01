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
  const modeStr = String(raw.mode || raw.exam_mode?.name || raw.examMode?.name || raw.exam_mode || '').toLowerCase();
  const sourceStr = String(raw.source || '').toLowerCase();
  const catStr = String(raw.category || raw.exam_category?.name || raw.exam?.category?.name || raw.exam?.category || '').toLowerCase();
  const titleStr = String(raw.exam_title || raw.exam?.exam_title || raw.exam?.title || raw.exam?.name || '').toLowerCase();

  return (
    modeStr.includes('real') ||
    sourceStr.includes('real') ||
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

// ============================================================================
// UNIFIED (ALL-ATTEMPT-TYPE) TYPES & NORMALIZERS
// ============================================================================

export type AttemptType = 'real_exam' | 'practice' | 'quiz';

/**
 * Unified row shape covering Real Exams, practice exams, and quizzes.
 * Extends RealExamAttemptRow with an `attempt_type` discriminator so the UI
 * can render type-specific labels while sharing one table component.
 */
export interface AttemptRow extends Omit<RealExamAttemptRow, 'category'> {
  attempt_type: AttemptType;
  category: string;
  mode?: string;
  quiz_type?: string | null;
  /** True when the API included the persisted answer relation for this attempt. */
  answer_data_available?: boolean;
  original_question_count?: number | null;
}

/**
 * Unified overview KPIs across ALL attempt types (Real Exams + practice).
 */
export interface UnifiedAttemptOverview {
  total_attempted: number;
  total_completed: number;
  total_passed: number;
  total_failed: number;
  average_score: number;
  total_correct: number;
  total_incorrect: number;
  total_unanswered: number;
  answer_data_attempts: number;
  by_type: Record<
    string,
    {
      total_attempted: number;
      total_completed: number;
      total_passed: number;
      total_failed: number;
      average_score: number;
    }
  >;
}

/**
 * Unified detailed report — superset of DetailedRealExamReport that works
 * for any attempt type. The `attempt_type` field drives UI rendering.
 */
export interface DetailedAttemptReport {
  attempt_id: number | string;
  exam_id: number | string;
  exam_title: string;
  category: string;
  attempt_type: AttemptType;
  department?: string | null;
  university?: string | null;
  mode?: string;
  quiz_type?: string | null;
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

/**
 * Determine the attempt type for a raw backend attempt row.
 * - Real Exams are detected by mode/category/title/flags (delegates to isRealExamAttempt).
 * - Quizzes are practice questions in the 'Quiz' category or with quiz-like modes.
 * - Everything else defaults to 'practice'.
 */
export function getAttemptType(raw: any): AttemptType {
  if (!raw) return 'practice';
  if (isRealExamAttempt(raw)) return 'real_exam';

  const modeStr = String(raw.mode || raw.exam_mode?.name || raw.examMode?.name || raw.exam_mode || '').toLowerCase();
  const catStr = String(raw.category || raw.exam_category?.name || raw.exam?.category?.name || raw.exam?.category || '').toLowerCase();
  const titleStr = String(raw.exam_title || raw.exam?.title || raw.exam?.name || '').toLowerCase();

  if (modeStr.includes('quiz') || catStr.includes('quiz') || titleStr.includes('quiz')) {
    return 'quiz';
  }

  return 'practice';
}

/**
 * Normalize ANY backend attempt row (Real Exam, practice, or quiz) into a
 * unified AttemptRow suitable for the history table.
 */
export function normalizeAttempt(raw: any): AttemptRow {
  const id = raw.id || raw.attempt_id;
  const examId = raw.exam_id || raw.exam?.id;
  const examTitle =
    raw.exam_title ||
    raw.exam?.exam_title ||
    raw.exam?.title ||
    raw.exam?.name ||
    'Untitled Exam';

  const attemptType = getAttemptType(raw);
  const category =
    attemptType === 'real_exam'
      ? 'Real Exam'
      : String(raw.exam_category?.name || raw.exam?.category?.name || raw.exam?.category || raw.category_name || raw.category || 'Practice');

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
  const allowedMinutes = Math.max(0, Number(raw.exam?.duration || raw.exam?.total_time || raw.duration_minutes || 0));
  const parsedDuration = Number(raw.time_taken || raw.duration_seconds || 0);
  const derivedDuration = endTime
    ? Math.max(0, Math.round((new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000))
    : 0;
  const timeTaken = parsedDuration > 0 ? parsedDuration : derivedDuration;

  const rawAnswers: any[] | null = Array.isArray(raw.student_answers)
    ? raw.student_answers
    : Array.isArray(raw.studentAnswers)
      ? raw.studentAnswers
      : Array.isArray(raw.answers)
        ? raw.answers
        : null;
  const answerSummaryAvailable = raw.answer_summary?.answer_data_available === true;
  const answerDataAvailable = answerSummaryAvailable || rawAnswers !== null;

  const totalQuestions = Math.max(0, Number(raw.total_questions || raw.questions_count || 0));
  const hasMeaningfulAnswer = (answer: any) => {
    if (answer?.selected_option_id != null) return true;
    if (answer?.selected_option != null && String(answer.selected_option).trim() !== '') return true;
    if (typeof answer?.answer_text === 'string') {
      const text = answer.answer_text.trim();
      return text !== '' && !['[]', '{}', 'null'].includes(text);
    }
    return false;
  };
  const correctFromAnswers = rawAnswers?.filter((answer) => hasMeaningfulAnswer(answer) && answer?.is_correct === true).length ?? 0;
  const incorrectFromAnswers = rawAnswers?.filter((answer) => hasMeaningfulAnswer(answer) && answer?.is_correct === false).length ?? 0;
  const answeredFromAnswers = rawAnswers?.filter(hasMeaningfulAnswer).length ?? 0;

  // Prefer the actual saved answer rows whenever the API provides them.
  // Older attempts may have stale or empty denormalized counters.
  const correct = answerSummaryAvailable
    ? Math.max(0, Number(raw.answer_summary.correct ?? 0))
    : answerDataAvailable
      ? correctFromAnswers
      : Math.max(0, Number(raw.correct_answers ?? raw.correct ?? 0));
  const wrong = answerSummaryAvailable
    ? Math.max(0, Number(raw.answer_summary.incorrect ?? 0))
    : answerDataAvailable
      ? incorrectFromAnswers
      : Math.max(0, Number(raw.wrong_answers ?? raw.incorrect ?? raw.incorrect_answers ?? 0));
  const answered = answerSummaryAvailable
    ? Math.max(0, Number(raw.answer_summary.answered ?? correct + wrong))
    : answerDataAvailable
      ? answeredFromAnswers
      : Math.max(0, Number(raw.answered_questions ?? correct + wrong));
  const unanswered = Math.max(0, totalQuestions - answered);

  // The performance-page percentage is question accuracy, not marks earned.
  // Official pass/fail remains based on the backend's authoritative result.
  const percentage = totalQuestions > 0
    ? Number(((correct / totalQuestions) * 100).toFixed(1))
    : 0;
  const rawScore = correct;
  const maxScore = totalQuestions;

  const passMark = Number(
    raw.pass_mark || raw.exam?.pass_mark || raw.exam?.passing_percentage || raw.exam?.passing_score || 50
  );
  const status = (raw.status || 'completed').toLowerCase() as AttemptRow['status'];
  const backendScore = Number(raw.score ?? percentage);
  const backendMaxScore = Number(raw.max_score ?? 100);
  const officialPercentage = backendMaxScore > 0 && backendMaxScore !== 100 && backendScore <= backendMaxScore
    ? (backendScore / backendMaxScore) * 100
    : backendScore;
  const result = typeof raw.passed === 'boolean'
    ? (raw.passed ? 'Passed' : 'Failed')
    : evaluatePassFail(officialPercentage, passMark, status);

  return {
    id,
    exam_id: examId,
    exam_title: examTitle,
    category,
    attempt_type: attemptType,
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
    mode: raw.mode || raw.exam_mode?.name || raw.examMode?.name || raw.exam?.mode || undefined,
    quiz_type: raw.quiz_type || raw.exam?.quiz_type || null,
    answer_data_available: answerDataAvailable,
    original_question_count: raw.original_question_count != null
      ? Number(raw.original_question_count)
      : raw.exam?.original_question_count != null
        ? Number(raw.exam.original_question_count)
        : null,
  };
}

/**
 * Compute unified overview KPIs across ALL attempt types.
 */
export function computeAttemptOverview(
  attempts: AttemptRow[]
): UnifiedAttemptOverview {
  const totalAttempted = attempts.length;
  let totalCompleted = 0;
  let totalPassed = 0;
  let totalFailed = 0;
  let sumScore = 0;
  let totalCorrect = 0;
  let totalIncorrect = 0;
  let totalUnanswered = 0;
  let answerDataAttempts = 0;

  const byType: Record<string, {
    total_attempted: number;
    total_completed: number;
    total_passed: number;
    total_failed: number;
    sum_score: number;
  }> = {};

  for (const a of attempts) {
    const typeKey = a.attempt_type;
    if (!byType[typeKey]) {
      byType[typeKey] = {
        total_attempted: 0,
        total_completed: 0,
        total_passed: 0,
        total_failed: 0,
        sum_score: 0,
      };
    }
    byType[typeKey].total_attempted += 1;

    if (a.status === 'completed' || a.status === 'expired') {
      totalCompleted += 1;
      sumScore += a.percentage;
      byType[typeKey].total_completed += 1;
      byType[typeKey].sum_score += a.percentage;
      if (a.result === 'Passed') {
        totalPassed += 1;
        byType[typeKey].total_passed += 1;
      } else {
        totalFailed += 1;
        byType[typeKey].total_failed += 1;
      }
    }

    totalCorrect += a.correct_answers;
    totalIncorrect += a.incorrect_answers;
    totalUnanswered += a.unanswered_questions;
    if (a.answer_data_available) answerDataAttempts += 1;
  }

  const avgScore = totalCompleted > 0
    ? Number((sumScore / totalCompleted).toFixed(1))
    : 0;

  const resolvedByType: UnifiedAttemptOverview['by_type'] = {};
  for (const [key, val] of Object.entries(byType)) {
    resolvedByType[key] = {
      total_attempted: val.total_attempted,
      total_completed: val.total_completed,
      total_passed: val.total_passed,
      total_failed: val.total_failed,
      average_score: val.total_completed > 0
        ? Number((val.sum_score / val.total_completed).toFixed(1))
        : 0,
    };
  }

  return {
    total_attempted: totalAttempted,
    total_completed: totalCompleted,
    total_passed: totalPassed,
    total_failed: totalFailed,
    average_score: avgScore,
    total_correct: totalCorrect,
    total_incorrect: totalIncorrect,
    total_unanswered: totalUnanswered,
    answer_data_attempts: answerDataAttempts,
    by_type: resolvedByType,
  };
}

/**
 * Build ReviewQuestionItem entries from either:
 * - Standard exam questions (with options[] as objects or strings,
 *   correct_answer / is_correct flags)
 * - Quiz-engine questions (QuizEngineReviewQuestion shape with option_id / option_text)
 *
 * The `isFinalized` flag controls whether the correct answer is exposed —
 * in-progress attempts must NOT leak answer keys.
 */
export function buildReviewQuestions(
  rawQuestions: any[],
  studentAnswersMap: Map<number | string, any>,
  isFinalized: boolean
): ReviewQuestionItem[] {
  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
    return [];
  }

  return rawQuestions.map((q: any, idx: number) => {
    const qId: number | string = q.id || q.question_id || idx;
    const ans = studentAnswersMap.get(qId);

    // Detect QuizEngineReviewQuestion shape (option_id / option_text)
    const isQuizShape = Array.isArray(q.options) && q.options.length > 0 &&
      q.options.some((o: any) => o && typeof o === 'object' && ('option_id' in o || 'option_text' in o));

    let formattedOptions: ReviewQuestionItem['options'] = [];
    let selectedOptionId: number | string | null = null;
    let selectedText: string | null = null;

    if (isQuizShape) {
      // QuizEngineReviewOption: { option_id, option_text, is_correct, selected }
      selectedOptionId = ans?.selected_option_id ??
        (q.options.find((o: any) => o.selected)?.option_id ?? null);
      selectedText = ans?.answer_text ??
        (q.options.find((o: any) => o.selected)?.option_text ?? null);

      formattedOptions = q.options.map((opt: any, optIdx: number) => {
        const optId = opt.option_id ?? optIdx;
        const optText = opt.option_text || opt.text || '';
        return {
          id: optId,
          text: optText,
          is_selected: Boolean(opt.selected || (selectedOptionId != null && String(optId) === String(selectedOptionId))),
          is_correct: isFinalized ? Boolean(opt.is_correct) : undefined,
        };
      });
    } else {
      // Standard exam question shape (options as objects with id/text, or strings)
      selectedOptionId = ans?.selected_option_id ?? null;
      selectedText = ans?.answer_text ?? ans?.selected_option ?? null;

      formattedOptions = (q.options || []).map((opt: any, optIdx: number) => {
        const optText = typeof opt === 'string' ? opt : (opt.text || opt.option_text || '');
        const optId = typeof opt === 'object' && opt?.id != null ? opt.id : optIdx;
        const isSelected = selectedOptionId != null
          ? String(optId) === String(selectedOptionId)
          : selectedText != null && selectedText === optText;

        const isCorrect = isFinalized
          ? Boolean(
              opt.is_correct ||
                (q.correct_answer && q.correct_answer === optText) ||
                (q.correct_option_id && String(q.correct_option_id) === String(optId))
            )
          : undefined;

        return {
          id: optId,
          text: optText,
          is_selected: isSelected,
          is_correct: isCorrect,
        };
      });
    }

    const hasAnswered = selectedText != null || selectedOptionId != null;
    let questionStatus: 'correct' | 'incorrect' | 'unanswered' = 'unanswered';
    let marksAwarded = 0;
    const maxMarks = Number(q.points || q.marks || 1);

    if (!hasAnswered) {
      questionStatus = 'unanswered';
      marksAwarded = 0;
    } else if (!isFinalized) {
      questionStatus = 'unanswered';
      marksAwarded = 0;
    } else {
      const correctText = q.correct_answer || '';
      const isAnsCorrect = Boolean(
        ans?.is_correct ||
          (selectedText && correctText && selectedText.trim() === correctText.trim()) ||
          formattedOptions.some((o: any) => o.is_selected && o.is_correct)
      );

      if (isAnsCorrect) {
        questionStatus = 'correct';
        marksAwarded = maxMarks;
      } else {
        questionStatus = 'incorrect';
        marksAwarded = 0;
      }
    }

    return {
      question_number: idx + 1,
      id: qId,
      question_text: q.question || q.question_text || '',
      media_url: q.media_url || q.image_url || null,
      options: formattedOptions,
      selected_answer: selectedText,
      selected_option_id: selectedOptionId,
      correct_answer: isFinalized ? (q.correct_answer || null) : null,
      correct_option_id: isFinalized ? (q.correct_option_id || null) : null,
      status: questionStatus,
      marks_awarded: marksAwarded,
      max_marks: maxMarks,
      explanation: isFinalized ? (q.explanation || ans?.explanation || null) : null,
      topic: q.topic?.name || q.topic || null,
      course: q.course?.name || q.course || null,
    };
  });
}

/**
 * Normalize a raw backend attempt (with optional questions array) into a
 * unified DetailedAttemptReport. Reusable by both the API route and tests.
 */
export function normalizeDetailedAttempt(raw: any): DetailedAttemptReport {
  const attemptId = raw.id || raw.attempt_id;
  const attemptType = getAttemptType(raw);

  const examId = raw.exam_id || raw.exam?.id;
  const examTitle =
    raw.exam_title ||
    raw.exam?.exam_title ||
    raw.exam?.title ||
    raw.exam?.name ||
    'Untitled Exam';

  const category =
    attemptType === 'real_exam'
      ? 'Real Exam'
      : String(raw.exam?.category?.name || raw.exam?.category || raw.category_name || raw.category || 'Practice');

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

  const attemptDate = raw.start_time || raw.created_at || raw.started_at || new Date().toISOString();
  const startTime = raw.start_time || raw.created_at || raw.started_at || attemptDate;
  const endTime = raw.end_time || raw.completed_at || raw.submitted_at || raw.submitted_at || null;
  const actualDuration = Number(raw.time_taken || raw.duration_seconds || raw.time_used_seconds || 0);
  const allowedMinutes = Number(raw.exam?.duration || raw.exam?.total_time || raw.duration_minutes || 60);

  const passMark = Number(
    raw.pass_mark || raw.exam?.pass_mark || raw.exam?.passing_score || 50
  );

  const status = (raw.status || 'completed').toLowerCase() as DetailedAttemptReport['status'];
  const isFinalized = status === 'completed' || status === 'expired';

  // Build student answers map
  const studentAnswersMap = new Map<number | string, any>();
  const answersList: any[] =
    raw.studentAnswers || raw.answers || raw.student_answers || [];
  answersList.forEach((a: any) => {
    if (a.question_id != null) studentAnswersMap.set(Number(a.question_id), a);
  });

  // Build review questions
  const rawQuestions: any[] =
    raw.questions ||
    (raw.exam?.questions as any[] | undefined) ||
    [];

  let reviewQuestions = buildReviewQuestions(rawQuestions, studentAnswersMap, isFinalized);

  // If the raw attempt itself carries embedded question data (common from
  // /exam-attempts/{id}), prefer those questions. Otherwise the questions
  // array passed alongside will be used.
  if (reviewQuestions.length === 0 && Array.isArray(raw.questions)) {
    reviewQuestions = buildReviewQuestions(raw.questions, studentAnswersMap, isFinalized);
  }

  // Calculate totals — prefer backend-provided values when finalized
  const totalQuestions = reviewQuestions.length > 0
    ? reviewQuestions.length
    : Number(raw.total_questions || raw.questions_count || 0);
  const correctCount = reviewQuestions.length > 0
    ? reviewQuestions.filter((q) => q.status === 'correct').length
    : Number(raw.correct_answers || raw.correct || 0);
  const incorrectCount = reviewQuestions.length > 0
    ? reviewQuestions.filter((q) => q.status === 'incorrect').length
    : Number(raw.wrong_answers || raw.incorrect || 0);
  const unansweredCount = reviewQuestions.length > 0
    ? reviewQuestions.filter((q) => q.status === 'unanswered').length
    : Math.max(0, totalQuestions - (correctCount + incorrectCount));

  const marksObtained = reviewQuestions.length > 0
    ? reviewQuestions.reduce((s, q) => s + q.marks_awarded, 0)
    : Number(raw.score || raw.correct_answers || 0);

  const maxScore = reviewQuestions.length > 0
    ? reviewQuestions.reduce((s, q) => s + q.max_marks, 0)
    : Number(raw.max_score || totalQuestions || 1);

  const calculatedPercentage = maxScore > 0
    ? Number(((marksObtained / maxScore) * 100).toFixed(1))
    : 0;

  const finalPercentage = raw.percentage != null ? Number(raw.percentage) : calculatedPercentage;
  const finalScore = raw.score != null ? Number(raw.score) : marksObtained;
  const result = evaluatePassFail(finalPercentage, passMark, status);

  return {
    attempt_id: attemptId,
    exam_id: examId,
    exam_title: examTitle,
    category,
    attempt_type: attemptType,
    department,
    university,
    mode: raw.mode || raw.exam?.mode || undefined,
    quiz_type: raw.quiz_type || raw.exam?.quiz_type || null,
    attempt_date: attemptDate,
    start_time: startTime,
    end_time: endTime,
    actual_duration_seconds: actualDuration,
    allowed_duration_minutes: allowedMinutes,
    status,
    pass_mark: passMark,
    score: finalScore,
    max_score: maxScore,
    percentage: finalPercentage,
    result,
    summary: {
      total_questions: totalQuestions,
      answered: correctCount + incorrectCount,
      correct: correctCount,
      incorrect: incorrectCount,
      unanswered: unansweredCount,
      marks_obtained: marksObtained,
      marks_lost: Math.max(0, maxScore - marksObtained),
    },
    questions: reviewQuestions,
  };
}

/**
 * Check whether a detailed report contains sufficient answer key information
 * for PDF generation (i.e. the attempt is finalized and questions have
 * at least some correct-answer data).
 */
export function isReportFinalized(report: DetailedAttemptReport): boolean {
  if (!report) return false;
  const hasAnswerData = report.questions.some(
    (q) => q.correct_answer != null || q.correct_option_id != null
  );
  return report.status === 'completed' || report.status === 'expired' || hasAnswerData;
}
