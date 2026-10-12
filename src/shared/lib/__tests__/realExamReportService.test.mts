import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isRealExamAttempt,
  evaluatePassFail,
  normalizeRealExamAttempt,
  computeRealExamOverview,
  formatDuration,
  type RealExamAttemptRow,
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
