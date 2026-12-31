import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isRealExamAttempt,
  evaluatePassFail,
  normalizeRealExamAttempt,
  computeRealExamOverview,
  formatDuration,
  normalizeAttempt,
  normalizeDetailedAttempt,
  computeAttemptOverview,
  getAttemptType,
  buildReviewQuestions,
  type RealExamAttemptRow,
  type AttemptRow,
} from '../realExamReportService.ts';

test('isRealExamAttempt identifies Real Exam attempts accurately', () => {
  assert.equal(isRealExamAttempt({ mode: 'real-exam' }), true);
  assert.equal(isRealExamAttempt({ mode: 'REAL_EXAM' }), true);
  assert.equal(isRealExamAttempt({ category: 'Real Exam' }), true);
  assert.equal(isRealExamAttempt({ exam_title: 'Exit Exam - Real Exam 2026' }), true);
  assert.equal(isRealExamAttempt({ is_real_exam: true }), true);
  assert.equal(isRealExamAttempt({ real_exam_id: 42 }), true);

  // Normal practice exams or quizzes must NOT be flagged as Real Exam
  assert.equal(isRealExamAttempt({ mode: 'study', exam_title: 'Biology Chapter 1' }), false);
  assert.equal(isRealExamAttempt({ mode: 'gaming', category: 'Quiz' }), false);
  assert.equal(isRealExamAttempt(null), false);
});

test('evaluatePassFail adheres to configured passing rules and status', () => {
  // In-progress attempts must NEVER be labeled as Passed or Failed
  assert.equal(evaluatePassFail(80, 50, 'in_progress'), 'In Progress');
  assert.equal(evaluatePassFail(20, 50, 'started'), 'In Progress');

  // Completed attempts evaluated against pass mark
  assert.equal(evaluatePassFail(75, 50, 'completed'), 'Passed');
  assert.equal(evaluatePassFail(49.9, 50, 'completed'), 'Failed');
  assert.equal(evaluatePassFail(50, 50, 'completed'), 'Passed');

  // Custom pass mark (e.g. 70%)
  assert.equal(evaluatePassFail(65, 70, 'completed'), 'Failed');
  assert.equal(evaluatePassFail(70, 70, 'completed'), 'Passed');

  // Expired attempts are graded according to passing rules
  assert.equal(evaluatePassFail(60, 50, 'expired'), 'Passed');
  assert.equal(evaluatePassFail(30, 50, 'expired'), 'Failed');
});

test('normalizeRealExamAttempt ensures correct + incorrect + unanswered equals total_questions', () => {
  const raw = {
    id: 101,
    exam_id: 55,
    exam_title: 'National Exit Exam Mock',
    mode: 'real-exam',
    start_time: '2026-10-10T10:00:00Z',
    end_time: '2026-10-10T11:00:00Z',
    duration_seconds: 3600,
    total_questions: 100,
    correct_answers: 65,
    wrong_answers: 20,
    pass_mark: 60,
    score: 65,
    max_score: 100,
    status: 'completed',
    department: 'Civil Engineering',
    university: 'Addis Ababa University',
  };

  const normalized = normalizeRealExamAttempt(raw);

  assert.equal(normalized.id, 101);
  assert.equal(normalized.exam_title, 'National Exit Exam Mock');
  assert.equal(normalized.department, 'Civil Engineering');
  assert.equal(normalized.university, 'Addis Ababa University');
  assert.equal(normalized.total_questions, 100);
  assert.equal(normalized.correct_answers, 65);
  assert.equal(normalized.incorrect_answers, 20);
  assert.equal(normalized.unanswered_questions, 15);
  assert.equal(
    normalized.correct_answers + normalized.incorrect_answers + normalized.unanswered_questions,
    normalized.total_questions,
    'Correct + incorrect + unanswered must equal total_questions'
  );
  assert.equal(normalized.percentage, 65);
  assert.equal(normalized.result, 'Passed');
  assert.equal(normalized.status, 'completed');
});

test('computeRealExamOverview calculates accurate student KPI aggregates', () => {
  const attempts: RealExamAttemptRow[] = [
    {
      id: 1,
      exam_id: 10,
      exam_title: 'Real Exam 1',
      category: 'Real Exam',
      start_time: '2026-10-01T10:00:00Z',
      duration_seconds: 1800,
      allowed_duration_minutes: 60,
      total_questions: 50,
      answered_questions: 45,
      correct_answers: 40,
      incorrect_answers: 5,
      unanswered_questions: 5,
      score: 40,
      max_score: 50,
      percentage: 80,
      pass_mark: 50,
      result: 'Passed',
      status: 'completed',
    },
    {
      id: 2,
      exam_id: 11,
      exam_title: 'Real Exam 2',
      category: 'Real Exam',
      start_time: '2026-10-02T10:00:00Z',
      duration_seconds: 2400,
      allowed_duration_minutes: 60,
      total_questions: 50,
      answered_questions: 40,
      correct_answers: 20,
      incorrect_answers: 20,
      unanswered_questions: 10,
      score: 20,
      max_score: 50,
      percentage: 40,
      pass_mark: 50,
      result: 'Failed',
      status: 'completed',
    },
    {
      id: 3,
      exam_id: 12,
      exam_title: 'Real Exam 3',
      category: 'Real Exam',
      start_time: '2026-10-03T10:00:00Z',
      duration_seconds: 600,
      allowed_duration_minutes: 60,
      total_questions: 50,
      answered_questions: 10,
      correct_answers: 5,
      incorrect_answers: 5,
      unanswered_questions: 40,
      score: 5,
      max_score: 50,
      percentage: 10,
      pass_mark: 50,
      result: 'In Progress',
      status: 'in_progress',
    },
  ];

  const overview = computeRealExamOverview(attempts);

  assert.equal(overview.total_attempted, 3);
  assert.equal(overview.total_completed, 2);
  assert.equal(overview.total_passed, 1);
  assert.equal(overview.total_failed, 1);
  assert.equal(overview.average_score, 60); // (80 + 40) / 2
  assert.equal(overview.total_correct, 65);
  assert.equal(overview.total_incorrect, 30);
  assert.equal(overview.total_unanswered, 55);
});

test('formatDuration formats human-readable durations accurately', () => {
  assert.equal(formatDuration(0), '0s');
  assert.equal(formatDuration(45), '45s');
  assert.equal(formatDuration(120), '2m');
  assert.equal(formatDuration(125), '2m 5s');
  assert.equal(formatDuration(3600), '60m');
});

test('getAttemptType classifies attempts correctly', () => {
  // Real Exams
  assert.equal(getAttemptType({ mode: 'real-exam' }), 'real_exam');
  assert.equal(getAttemptType({ mode: 'REAL_EXAM', exam_title: 'Final' }), 'real_exam');
  assert.equal(getAttemptType({ category: 'Real Exam' }), 'real_exam');
  assert.equal(getAttemptType({ is_real_exam: true }), 'real_exam');

  // Quizzes
  assert.equal(getAttemptType({ mode: 'quiz', exam_title: 'Daily Quiz' }), 'quiz');
  assert.equal(getAttemptType({ category: 'Quiz' }), 'quiz');
  assert.equal(getAttemptType({ exam_title: 'Brain Buster Quiz' }), 'quiz');

  // Practice (default)
  assert.equal(getAttemptType({ mode: 'study', exam_title: 'Biology Chapter 1' }), 'practice');
  assert.equal(getAttemptType({ mode: 'gaming', category: 'Science' }), 'practice');
  assert.equal(getAttemptType({}), 'practice');
});

test('normalizeAttempt produces a valid AttemptRow for practice exams', () => {
  const raw = {
    id: 201,
    exam_id: 10,
    exam_title: 'Biology Chapter 5',
    mode: 'study',
    category: 'Biology',
    start_time: '2026-10-10T10:00:00Z',
    end_time: '2026-10-10T10:30:00Z',
    total_questions: 20,
    correct_answers: 15,
    wrong_answers: 3,
    unanswered_questions: 2,
    score: 15,
    max_score: 20,
    percentage: 75,
    pass_mark: 60,
    status: 'completed',
    department: 'Science',
  };

  const row = normalizeAttempt(raw) as AttemptRow;

  assert.equal(row.id, 201);
  assert.equal(row.exam_title, 'Biology Chapter 5');
  assert.equal(row.attempt_type, 'practice');
  assert.equal(row.category, 'Biology');
  assert.equal(row.correct_answers + row.incorrect_answers + row.unanswered_questions, row.total_questions);
  assert.equal(row.percentage, 75);
  assert.equal(row.result, 'Passed');
  assert.equal(row.status, 'completed');
});

test('normalizeAttempt derives answer counts and score from saved answer records', () => {
  const row = normalizeAttempt({
    id: 902,
    exam_id: 77,
    exam_title: 'Saved answer data check',
    total_questions: 4,
    correct_answers: 0,
    wrong_answers: 0,
    score: 0,
    status: 'completed',
    start_time: '2026-10-10T10:00:00Z',
    end_time: '2026-10-10T10:20:00Z',
    exam: { total_points: 4, pass_mark: 50 },
    student_answers: [
      { question_id: 1, selected_option_id: 11, is_correct: true, points: 1 },
      { question_id: 2, selected_option_id: 22, is_correct: true, points: 1 },
      { question_id: 3, selected_option_id: 33, is_correct: false, points: 0 },
    ],
  });

  assert.equal(row.correct_answers, 2);
  assert.equal(row.incorrect_answers, 1);
  assert.equal(row.answered_questions, 3);
  assert.equal(row.unanswered_questions, 1);
  assert.equal(row.score, 2);
  assert.equal(row.percentage, 50);
  assert.equal(row.duration_seconds, 1200);
  assert.equal(row.answer_data_available, true);
});

test('normalizeAttempt produces a valid AttemptRow for Real Exams', () => {
  const raw = {
    id: 301,
    exam_id: 55,
    exam_title: 'National Exit Exam',
    mode: 'real-exam',
    total_questions: 100,
    correct_answers: 65,
    wrong_answers: 20,
    score: 65,
    max_score: 100,
    percentage: 65,
    pass_mark: 60,
    status: 'completed',
    start_time: '2026-10-10T10:00:00Z',
    end_time: '2026-10-10T11:00:00Z',
  };

  const row = normalizeAttempt(raw) as AttemptRow;

  assert.equal(row.attempt_type, 'real_exam');
  assert.equal(row.category, 'Real Exam');
  assert.equal(row.result, 'Passed');
});

test('normalizeAttempt produces a valid AttemptRow for quizzes', () => {
  const raw = {
    id: 401,
    exam_id: 99,
    exam_title: 'Daily Challenge Quiz',
    mode: 'gaming',
    category: 'Quiz',
    total_questions: 10,
    correct_answers: 7,
    wrong_answers: 2,
    score: 7,
    max_score: 10,
    percentage: 70,
    pass_mark: 50,
    status: 'completed',
    start_time: '2026-10-10T10:00:00Z',
  };

  const row = normalizeAttempt(raw) as AttemptRow;

  assert.equal(row.attempt_type, 'quiz');
  assert.equal(row.category, 'Quiz');
  assert.equal(row.result, 'Passed');
});

test('computeAttemptOverview aggregates across all attempt types', () => {
  const attempts: AttemptRow[] = [
    {
      id: 1,
      exam_id: 10,
      exam_title: 'Biology Practice',
      category: 'Biology',
      attempt_type: 'practice',
      start_time: '2026-10-01T10:00:00Z',
      duration_seconds: 1800,
      allowed_duration_minutes: 60,
      total_questions: 50,
      answered_questions: 45,
      correct_answers: 40,
      incorrect_answers: 5,
      unanswered_questions: 5,
      score: 40,
      max_score: 50,
      percentage: 80,
      pass_mark: 60,
      result: 'Passed',
      status: 'completed',
    },
    {
      id: 2,
      exam_id: 11,
      exam_title: 'National Exit',
      category: 'Real Exam',
      attempt_type: 'real_exam',
      start_time: '2026-10-02T10:00:00Z',
      duration_seconds: 3600,
      allowed_duration_minutes: 120,
      total_questions: 100,
      answered_questions: 80,
      correct_answers: 45,
      incorrect_answers: 35,
      unanswered_questions: 20,
      score: 45,
      max_score: 100,
      percentage: 45,
      pass_mark: 60,
      result: 'Failed',
      status: 'completed',
    },
    {
      id: 3,
      exam_id: 12,
      exam_title: 'Daily Quiz',
      category: 'Quiz',
      attempt_type: 'quiz',
      start_time: '2026-10-03T10:00:00Z',
      duration_seconds: 600,
      allowed_duration_minutes: 10,
      total_questions: 10,
      answered_questions: 8,
      correct_answers: 6,
      incorrect_answers: 2,
      unanswered_questions: 2,
      score: 6,
      max_score: 10,
      percentage: 60,
      pass_mark: 50,
      result: 'Passed',
      status: 'completed',
    },
  ];

  const overview = computeAttemptOverview(attempts);

  assert.equal(overview.total_attempted, 3);
  assert.equal(overview.total_completed, 3);
  assert.equal(overview.total_passed, 2);
  assert.equal(overview.total_failed, 1);
  assert.equal(overview.average_score, 61.7); // (80 + 45 + 60) / 3
  assert.equal(overview.total_correct, 91);
  assert.equal(overview.total_incorrect, 42);
  assert.equal(overview.total_unanswered, 27);

  // By-type breakdown
  assert.equal(overview.by_type.real_exam.total_attempted, 1);
  assert.equal(overview.by_type.real_exam.total_passed, 0);
  assert.equal(overview.by_type.practice.total_passed, 1);
  assert.equal(overview.by_type.quiz.total_passed, 1);
});

test('normalizeDetailedAttempt handles practice attempts with embedded questions', () => {
  const raw = {
    id: 501,
    exam_id: 10,
    exam_title: 'Biology Chapter 5',
    mode: 'study',
    category: 'Biology',
    start_time: '2026-10-10T10:00:00Z',
    end_time: '2026-10-10T10:15:00Z',
    status: 'completed',
    total_questions: 2,
    correct_answers: 1,
    wrong_answers: 1,
    score: 1,
    max_score: 2,
    percentage: 50,
    pass_mark: 60,
    studentAnswers: [{ question_id: 1, answer_text: 'B. Mitochondria' }],
    questions: [
      {
        id: 1,
        question_text: 'What is the powerhouse of the cell?',
        options: ['A. Nucleus', 'B. Mitochondria', 'C. Ribosome', 'D. Golgi'],
        correct_answer: 'B. Mitochondria',
      },
      {
        id: 2,
        question_text: 'What is H2O?',
        options: ['A. Water', 'B. Salt', 'C. Sugar', 'D. Acid'],
        correct_answer: 'A. Water',
      },
    ],
  };

  const report = normalizeDetailedAttempt(raw);

  assert.equal(report.attempt_id, 501);
  assert.equal(report.attempt_type, 'practice');
  assert.equal(report.exam_title, 'Biology Chapter 5');
  assert.equal(report.questions.length, 2);
  assert.equal(report.questions[0].question_number, 1);
  assert.equal(report.questions[0].options.length, 4);
  assert.equal(report.questions[0].selected_answer, 'B. Mitochondria');
  assert.equal(report.questions[0].status, 'correct');
  assert.equal(report.questions[1].status, 'unanswered');
  assert.equal(report.summary.correct, 1);
  assert.equal(report.summary.incorrect, 0);
  assert.equal(report.summary.unanswered, 1);
  assert.equal(report.percentage, 50);
  assert.equal(report.result, 'Failed');
});

test('buildReviewQuestions handles quiz-engine shape', () => {
  const rawQuestions = [
    {
      question_id: 101,
      position: 0,
      question_text: 'What is 2+2?',
      question_type: 'multiple_choice',
      answered: true,
      is_correct: true,
      selected_option_id: 1,
      explanation: '2+2=4',
      options: [
        { option_id: 1, option_text: '4', is_correct: true, selected: true },
        { option_id: 2, option_text: '3', is_correct: false, selected: false },
        { option_id: 3, option_text: '5', is_correct: false, selected: false },
      ],
    },
  ];

  const studentAnswers = new Map();
  const questions = buildReviewQuestions(rawQuestions, studentAnswers, true);

  assert.equal(questions.length, 1);
  assert.equal(questions[0].question_number, 1);
  assert.equal(questions[0].id, 101);
  assert.equal(questions[0].options.length, 3);
  assert.equal(questions[0].options[0].text, '4');
  assert.equal(questions[0].options[0].is_selected, true);
  assert.equal(questions[0].options[0].is_correct, true);
  assert.equal(questions[0].status, 'correct');
  assert.equal(questions[0].explanation, '2+2=4');
});

test('buildReviewQuestions does not expose correct answers for in-progress attempts', () => {
  const rawQuestions = [
    {
      id: 1,
      question_text: 'What is 1+1?',
      options: ['A. 1', 'B. 2', 'C. 3'],
      correct_answer: 'B. 2',
    },
  ];

  const studentAnswers = new Map();
  const questions = buildReviewQuestions(rawQuestions, studentAnswers, false);

  assert.equal(questions.length, 1);
  assert.equal(questions[0].correct_answer, null);
  assert.equal(questions[0].options[0].is_correct, undefined);
});


test('normalizeAttempt treats blank autosaves as skipped and uses correct over total', () => {
  const row = normalizeAttempt({
    id: 903,
    exam_id: 78,
    total_questions: 4,
    original_question_count: 100,
    score: 50,
    passed: true,
    pass_mark: 50,
    status: 'completed',
    student_answers: [
      { question_id: 1, selected_option_id: 11, is_correct: true },
      { question_id: 2, selected_option_id: null, answer_text: '[]', is_correct: false },
      { question_id: 3, selected_option_id: 33, is_correct: false },
      { question_id: 4, selected_option_id: null, answer_text: null, is_correct: false },
    ],
  });

  assert.equal(row.correct_answers, 1);
  assert.equal(row.incorrect_answers, 1);
  assert.equal(row.answered_questions, 2);
  assert.equal(row.unanswered_questions, 2);
  assert.equal(row.percentage, 25);
  assert.equal(row.original_question_count, 100);
  assert.equal(row.result, 'Passed');
});


test('normalizeAttempt consumes compact answer aggregates without answer row payloads', () => {
  const row = normalizeAttempt({
    id: 904,
    exam_id: 79,
    total_questions: 5,
    score: 40,
    passed: false,
    status: 'completed',
    answer_summary: {
      answer_data_available: true,
      correct: 2,
      incorrect: 1,
      answered: 3,
    },
  });

  assert.equal(row.correct_answers, 2);
  assert.equal(row.incorrect_answers, 1);
  assert.equal(row.answered_questions, 3);
  assert.equal(row.unanswered_questions, 2);
  assert.equal(row.percentage, 40);
  assert.equal(row.answer_data_available, true);
  assert.equal(row.result, 'Failed');
});
