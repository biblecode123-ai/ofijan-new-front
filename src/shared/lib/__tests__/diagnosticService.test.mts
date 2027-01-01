import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOutcome,
  getDiagnosticStatus,
  formatTimeTaken,
  formatTimeAllowed,
  calculateAverageTimePerQuestion,
  groupPerformanceByModule,
  getRevisionRecommendations,
  identifyMissedQuestionIds,
  getFilterCounts,
  type DiagnosticQuestionReview,
  type ModulePerformance,
} from '../diagnosticService.ts';

test('calculateOutcome evaluates benchmark and labels correctly', () => {
  // Above default 50% threshold
  const passedResult = calculateOutcome(75, 50);
  assert.equal(passedResult.passed, true);
  assert.equal(passedResult.label, 'PASSED — Passing Benchmark Met');
  assert.equal(passedResult.tone, 'passed');

  // Below default 50% threshold
  const failedResult = calculateOutcome(42.5, 50);
  assert.equal(failedResult.passed, false);
  assert.equal(failedResult.label, 'BELOW PASSING BENCHMARK — Revision Recommended');
  assert.equal(failedResult.tone, 'failed');

  // Exactly at threshold
  const exactResult = calculateOutcome(50, 50);
  assert.equal(exactResult.passed, true);
  assert.equal(exactResult.label, 'PASSED — Passing Benchmark Met');

  // Configurable / custom threshold (e.g. 70%)
  const customPass = calculateOutcome(70, 70);
  assert.equal(customPass.passed, true);
  const customFail = calculateOutcome(69.9, 70);
  assert.equal(customFail.passed, false);

  // Safe handling of null or undefined percentage
  const nullResult = calculateOutcome(null, 50);
  assert.equal(nullResult.passed, false);
  assert.equal(nullResult.scorePercentage, 0);
});

test('getDiagnosticStatus applies 75% / 50% / <50% tiers accurately', () => {
  // 75% - 100%: Mastered
  assert.deepEqual(getDiagnosticStatus(100), { status: 'Mastered', tone: 'mastered' });
  assert.deepEqual(getDiagnosticStatus(75), { status: 'Mastered', tone: 'mastered' });

  // 50% - 74.99%: Proficient
  assert.deepEqual(getDiagnosticStatus(74.9), { status: 'Proficient', tone: 'proficient' });
  assert.deepEqual(getDiagnosticStatus(50), { status: 'Proficient', tone: 'proficient' });

  // Below 50%: Revision Required
  assert.deepEqual(getDiagnosticStatus(49.9), { status: 'Revision Required', tone: 'revision' });
  assert.deepEqual(getDiagnosticStatus(0), { status: 'Revision Required', tone: 'revision' });
});

test('timing formatters handle durations, nulls, and edge cases safely', () => {
  // Hours and minutes
  assert.equal(formatTimeTaken(6120), '1h 42m');
  assert.equal(formatTimeTaken(3600), '1h 0m');

  // Minutes and seconds
  assert.equal(formatTimeTaken(1514), '25m 14s');
  assert.equal(formatTimeTaken(120), '2m');

  // Seconds only
  assert.equal(formatTimeTaken(45), '45s');

  // Null, NaN, zero
  assert.equal(formatTimeTaken(0), '0m');
  assert.equal(formatTimeTaken(null), '0m');
  assert.equal(formatTimeTaken(NaN), '0m');

  // formatTimeAllowed in minutes
  assert.equal(formatTimeAllowed(120), '2h 00m');
  assert.equal(formatTimeAllowed(90), '1h 30m');
  assert.equal(formatTimeAllowed(45), '45m');
  assert.equal(formatTimeAllowed(null), 'Untimed');

  // calculateAverageTimePerQuestion
  assert.equal(calculateAverageTimePerQuestion(120, 10), '12s');
  assert.equal(calculateAverageTimePerQuestion(125, 10), '12.5s');
  assert.equal(calculateAverageTimePerQuestion(0, 10), '—');
  assert.equal(calculateAverageTimePerQuestion(100, 0), '—');
});

test('groupPerformanceByModule accurately groups by course and calculates stats', () => {
  const mockQuestions: DiagnosticQuestionReview[] = [
    {
      questionId: 1,
      questionNumber: 1,
      questionText: 'Q1',
      points: 2,
      studentAnswer: 'Option A',
      correctAnswer: 'Option A',
      status: 'correct',
      courseName: 'Algorithms',
      options: [],
    },
    {
      questionId: 2,
      questionNumber: 2,
      questionText: 'Q2',
      points: 2,
      studentAnswer: 'Option B',
      correctAnswer: 'Option C',
      status: 'incorrect',
      courseName: 'Algorithms',
      options: [],
    },
    {
      questionId: 3,
      questionNumber: 3,
      questionText: 'Q3',
      points: 1,
      studentAnswer: null,
      correctAnswer: 'Option A',
      status: 'unanswered',
      courseName: 'Database Systems',
      options: [],
    },
    {
      questionId: 4,
      questionNumber: 4,
      questionText: 'Q4',
      points: 1,
      studentAnswer: 'Option D',
      correctAnswer: 'Option D',
      status: 'correct',
      courseName: 'Database Systems',
      options: [],
    },
  ];

  const modules = groupPerformanceByModule(mockQuestions);
  assert.equal(modules.length, 2);

  const algo = modules.find((m) => m.name === 'Algorithms')!;
  assert.ok(algo);
  assert.equal(algo.totalQuestions, 2);
  assert.equal(algo.correctAnswers, 1);
  assert.equal(algo.incorrectAnswers, 1);
  assert.equal(algo.unansweredQuestions, 0);
  assert.equal(algo.scorePercentage, 50); // 2 out of 4 points
  assert.equal(algo.status, 'Early signal');

  const db = modules.find((m) => m.name === 'Database Systems')!;
  assert.ok(db);
  assert.equal(db.totalQuestions, 2);
  assert.equal(db.correctAnswers, 1);
  assert.equal(db.incorrectAnswers, 0);
  assert.equal(db.unansweredQuestions, 1);
  assert.equal(db.scorePercentage, 50);
  assert.equal(db.status, 'Early signal');
});

test('groupPerformanceByModule handles missing module metadata safely', () => {
  const mockQuestions: DiagnosticQuestionReview[] = [
    {
      questionId: 1,
      questionNumber: 1,
      questionText: 'General Q1',
      points: 1,
      studentAnswer: 'Ans',
      correctAnswer: 'Ans',
      status: 'correct',
      courseName: null,
      topicName: null,
      options: [],
    },
  ];

  const modules = groupPerformanceByModule(mockQuestions);
  assert.equal(modules.length, 1);
  assert.equal(modules[0].name, 'General');
  assert.equal(modules[0].status, 'Early signal');
  assert.equal(modules[0].tone, 'limited');
});


test('single-question course results are early signals, never mastery or weakness labels', () => {
  const questions: DiagnosticQuestionReview[] = [
    {
      questionId: 1, questionNumber: 1, questionText: 'Course A', points: 1,
      studentAnswer: 'A', correctAnswer: 'A', status: 'correct',
      courseName: 'Course A', options: [],
    },
    {
      questionId: 2, questionNumber: 2, questionText: 'Course B', points: 1,
      studentAnswer: 'B', correctAnswer: 'A', status: 'incorrect',
      courseName: 'Course B', options: [],
    },
  ];

  const modules = groupPerformanceByModule(questions);
  assert.deepEqual(modules.map((module) => module.status), ['Early signal', 'Early signal']);
  assert.deepEqual(modules.map((module) => module.tone), ['limited', 'limited']);

  const recommendations = getRevisionRecommendations(modules);
  assert.deepEqual(recommendations.weakModules, []);
  assert.match(recommendations.recommendationText, /initial signal/i);
});

test('getRevisionRecommendations identifies two lowest modules and resolves ties deterministically', () => {
  const modules: ModulePerformance[] = [
    {
      name: 'Software Engineering',
      totalQuestions: 10,
      correctAnswers: 9,
      incorrectAnswers: 1,
      unansweredQuestions: 0,
      scorePercentage: 90,
      status: 'Mastered',
      tone: 'mastered',
    },
    {
      name: 'Computer Networks',
      totalQuestions: 10,
      correctAnswers: 3,
      incorrectAnswers: 7,
      unansweredQuestions: 0,
      scorePercentage: 30,
      status: 'Revision Required',
      tone: 'revision',
    },
    {
      name: 'Operating Systems',
      totalQuestions: 10,
      correctAnswers: 4,
      incorrectAnswers: 6,
      unansweredQuestions: 0,
      scorePercentage: 40,
      status: 'Revision Required',
      tone: 'revision',
    },
  ];

  const rec = getRevisionRecommendations(modules);
  assert.deepEqual(rec.weakModules, ['Computer Networks', 'Operating Systems']);
  assert.equal(
    rec.recommendationText,
    'Recommended revision: Focus on Computer Networks and Operating Systems to improve your performance.'
  );

  // Single module
  const singleRec = getRevisionRecommendations([modules[1]]);
  assert.deepEqual(singleRec.weakModules, ['Computer Networks']);
  assert.equal(
    singleRec.recommendationText,
    'Recommended revision: Focus on Computer Networks to improve your performance.'
  );

  // Zero modules
  const emptyRec = getRevisionRecommendations([]);
  assert.deepEqual(emptyRec.weakModules, []);
  assert.ok(emptyRec.recommendationText.length > 0);

  // Tied scores: breaks tie by higher total questions, then alphabetical
  const tiedModules: ModulePerformance[] = [
    {
      name: 'Network Security',
      totalQuestions: 5,
      correctAnswers: 2,
      incorrectAnswers: 3,
      unansweredQuestions: 0,
      scorePercentage: 40,
      status: 'Revision Required',
      tone: 'revision',
    },
    {
      name: 'Cloud Computing',
      totalQuestions: 10,
      correctAnswers: 4,
      incorrectAnswers: 6,
      unansweredQuestions: 0,
      scorePercentage: 40,
      status: 'Revision Required',
      tone: 'revision',
    },
  ];
  const tiedRec = getRevisionRecommendations(tiedModules);
  assert.deepEqual(tiedRec.weakModules, ['Cloud Computing', 'Network Security']);
});

test('identifyMissedQuestionIds excludes correct answers and deduplicates IDs', () => {
  const mockQuestions: DiagnosticQuestionReview[] = [
    {
      questionId: 'q-1',
      questionNumber: 1,
      questionText: 'Q1',
      points: 1,
      studentAnswer: 'A',
      correctAnswer: 'A',
      status: 'correct',
      options: [],
    },
    {
      questionId: 'q-2',
      questionNumber: 2,
      questionText: 'Q2',
      points: 1,
      studentAnswer: 'B',
      correctAnswer: 'C',
      status: 'incorrect',
      options: [],
    },
    {
      questionId: 'q-3',
      questionNumber: 3,
      questionText: 'Q3',
      points: 1,
      studentAnswer: null,
      correctAnswer: 'D',
      status: 'unanswered',
      options: [],
    },
    {
      // Duplicate ID test
      questionId: 'q-2',
      questionNumber: 4,
      questionText: 'Q2 dup',
      points: 1,
      studentAnswer: 'B',
      correctAnswer: 'C',
      status: 'incorrect',
      options: [],
    },
  ];

  const missed = identifyMissedQuestionIds(mockQuestions);
  assert.deepEqual(missed, ['q-2', 'q-3']);

  // All correct (100% score) -> empty array
  const allCorrect: DiagnosticQuestionReview[] = [mockQuestions[0]];
  assert.deepEqual(identifyMissedQuestionIds(allCorrect), []);
});

test('getFilterCounts correctly tallies question states and flagged flags', () => {
  const mockQuestions: DiagnosticQuestionReview[] = [
    {
      questionId: 1,
      questionNumber: 1,
      questionText: 'Q1',
      points: 1,
      studentAnswer: 'A',
      correctAnswer: 'A',
      status: 'correct',
      flagged: true,
      options: [],
    },
    {
      questionId: 2,
      questionNumber: 2,
      questionText: 'Q2',
      points: 1,
      studentAnswer: 'B',
      correctAnswer: 'C',
      status: 'incorrect',
      flagged: false,
      options: [],
    },
    {
      questionId: 3,
      questionNumber: 3,
      questionText: 'Q3',
      points: 1,
      studentAnswer: null,
      correctAnswer: 'D',
      status: 'unanswered',
      flagged: true,
      options: [],
    },
  ];

  const counts = getFilterCounts(mockQuestions);
  assert.equal(counts.all, 3);
  assert.equal(counts.incorrect, 1);
  assert.equal(counts.flagged, 2);
  assert.equal(counts.unanswered, 1);
});
