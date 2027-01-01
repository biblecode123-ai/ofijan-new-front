"use client";

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2, XCircle, MinusCircle, AlertTriangle, Clock, Award,
  BookOpen, ChevronDown, ChevronUp, Printer, Sparkles, Flag,
  ArrowRight, ShieldCheck, HelpCircle, Loader2, Gauge, Compass
} from 'lucide-react';
import MathText from '@shared/components/MathText';
import ReviewQuestionContext from '@shared/components/ReviewQuestionContext';
import { passMarkLabel, resolvePassMark } from '@shared/lib/passMark';
import {
  calculateOutcome,
  groupPerformanceByModule,
  getRevisionRecommendations,
  identifyMissedQuestionIds,
  getFilterCounts,
  formatTimeTaken,
  formatTimeAllowed,
  calculateAverageTimePerQuestion,
  type DiagnosticQuestionReview,
  type ModulePerformance,
} from '@shared/lib/diagnosticService';

export interface DiagnosticDashboardProps {
  attemptData: any;
  /** Optional back URL (e.g. '/student/exam') */
  backHref?: string;
}

export default function DiagnosticDashboard({
  attemptData,
  backHref = '/student/exam',
}: DiagnosticDashboardProps) {
  const router = useRouter();

  // Extract raw sections from either getAttemptResult or normalizeDetailedAttempt shapes
  const rawAttempt = attemptData?.attempt || attemptData?.data?.attempt || attemptData?.data || attemptData || {};
  const rawPerformance = attemptData?.performance || attemptData?.data?.performance || {};
  const rawAcademic = attemptData?.academic_breakdown || attemptData?.data?.academic_breakdown || null;
  const rawQuestions: any[] =
    attemptData?.question_review ||
    attemptData?.data?.question_review ||
    attemptData?.questions ||
    attemptData?.data?.questions ||
    rawAttempt.questions ||
    [];

  // 1. Metadata and branding
  const examTitle =
    rawAttempt.exam_title ||
    rawAttempt.exam?.exam_title ||
    rawAttempt.exam?.title ||
    rawAttempt.exam?.name ||
    'Exam Assessment';

  const category =
    rawAttempt.category ||
    rawAttempt.exam?.category?.name ||
    rawAttempt.exam?.category ||
    'General Exam';

  const department =
    rawAttempt.department ||
    rawAttempt.exam?.department?.name ||
    rawAttempt.exam?.department ||
    rawAttempt.student?.department?.name ||
    null;

  const studentName =
    rawAttempt.student_name ||
    rawAttempt.user?.name ||
    rawAttempt.student?.name ||
    rawAttempt.user_name ||
    null;

  const submissionDate =
    rawAttempt.end_time ||
    rawAttempt.submitted_at ||
    rawAttempt.completed_at ||
    rawAttempt.created_at ||
    null;

  const formattedDate = useMemo(() => {
    if (!submissionDate) return 'Recently submitted';
    try {
      const d = new Date(submissionDate);
      if (isNaN(d.getTime())) return 'Recently submitted';
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Recently submitted';
    }
  }, [submissionDate]);

  const isRealExam = Boolean(
    rawAttempt.is_real_exam ||
    rawAttempt.real_exam_id ||
    String(rawAttempt.mode || '').includes('real') ||
    String(category).toLowerCase().includes('real')
  );

  const isDiagnostic = rawAttempt.source === 'diagnostic';
  const diagnosticCoverage = rawAttempt.coverage || attemptData?.coverage || attemptData?.data?.coverage || null;
  const untestedCourses = Array.isArray(diagnosticCoverage?.courses)
    ? diagnosticCoverage.courses.filter((course: any) => course.status === 'not_tested')
    : [];
  const difficultyDistribution = diagnosticCoverage?.difficulty_distribution || {};
  const bloomDistribution = diagnosticCoverage?.bloom_distribution || {};
  const displayCategory = isDiagnostic ? 'Initial diagnostic' : category;

  const attemptStatus = String(rawAttempt.status || 'completed').toLowerCase();

  // 2. Authoritative Score & Benchmark
  // getAttemptResult sends the pass mark in `performance.passing_percentage`
  // (it used to be ignored, so every exam was judged against 50%). 50% — the
  // national exit exam pass mark — only when the backend sent none.
  const resolvedPassMark = resolvePassMark(
    rawPerformance.passing_percentage,
    rawPerformance.pass_mark,
    rawAttempt.pass_mark,
    rawAttempt.exam?.pass_mark,
    rawAttempt.exam?.passing_score,
    rawAttempt.exam?.passing_percentage,
  );
  const passMark = resolvedPassMark.value;
  const passMarkText = passMarkLabel(resolvedPassMark);

  const finalPercentage = Number(
    rawPerformance.percentage != null
      ? rawPerformance.percentage
      : rawAttempt.percentage != null
      ? rawAttempt.percentage
      : rawAttempt.score != null && rawAttempt.total_questions
      ? Math.round((rawAttempt.score / rawAttempt.total_questions) * 100)
      : 0
  );

  const outcome = useMemo(() => {
    return calculateOutcome(finalPercentage, passMark);
  }, [finalPercentage, passMark]);

  // 3. Normalize Questions Review
  const questions: DiagnosticQuestionReview[] = useMemo(() => {
    return rawQuestions.map((q: any, idx: number) => {
      const qId = q.question_id || q.id || idx + 1;
      const qNum = q.question_number || idx + 1;
      const text = q.question_text || q.question || 'Question';
      const pts = Number(q.points || q.marks || 1);

      // Student answer determination
      const stuAnsObj = q.student_answer;
      let stuStatus: 'correct' | 'incorrect' | 'unanswered' = 'unanswered';
      let stuAnsText: string | null = null;
      let stuOptionId: number | string | null = null;

      if (stuAnsObj) {
        if (stuAnsObj.answer_status === 'correct' || stuAnsObj.is_correct === true) {
          stuStatus = 'correct';
        } else if (stuAnsObj.answer_status === 'incorrect' || (stuAnsObj.is_correct === false && (stuAnsObj.selected_option_id != null || stuAnsObj.answer_text != null))) {
          stuStatus = 'incorrect';
        } else {
          stuStatus = 'unanswered';
        }
        stuAnsText = stuAnsObj.selected_option_text || stuAnsObj.answer_text || null;
        stuOptionId = stuAnsObj.selected_option_id ?? null;
      } else if (q.status) {
        stuStatus = q.status;
        stuAnsText = q.selected_answer || null;
        stuOptionId = q.selected_option_id ?? null;
      }

      // Correct answer determination
      let correctAnsText: string | null = null;
      let correctOptionId: number | string | null = null;
      if (q.correct_answer) {
        if (typeof q.correct_answer === 'object') {
          correctAnsText = q.correct_answer.option_text || q.correct_answer.text || null;
          correctOptionId = q.correct_answer.option_id ?? q.correct_answer.id ?? null;
        } else {
          correctAnsText = String(q.correct_answer);
        }
      }

      // Options
      const options = (q.options || []).map((o: any, oIdx: number) => {
        const oId = o.id ?? o.option_id ?? oIdx;
        const oText = typeof o === 'string' ? o : (o.text || o.option_text || '');
        const isSelected =
          stuOptionId != null
            ? String(oId) === String(stuOptionId)
            : stuAnsText != null && stuAnsText === oText;
        const isCorrect = Boolean(
          o.is_correct ||
          (correctOptionId != null && String(oId) === String(correctOptionId)) ||
          (correctAnsText != null && correctAnsText === oText)
        );

        return {
          id: oId,
          text: oText,
          isSelected,
          isCorrect,
        };
      });

      // Historical statistics (never fabricated)
      const historicalRate =
        q.historical_stats?.success_rate ??
        q.metadata?.historical_correct_rate ??
        q.success_rate ??
        null;

      return {
        questionId: qId,
        questionNumber: qNum,
        questionText: text,
        mediaUrl: q.media_url || q.image_url || null,
        questionType: q.question_type || q.type || undefined,
        points: pts,
        studentAnswer: stuAnsText,
        studentOptionId: stuOptionId,
        correctAnswer: correctAnsText,
        correctOptionId: correctOptionId,
        status: stuStatus,
        explanation: q.explanation || null,
        referenceSource: q.reference_source || q.reference || null,
        flagged: Boolean(q.flagged || q.is_flagged || stuAnsObj?.flagged),
        historicalCorrectRate: typeof historicalRate === 'number' ? historicalRate : null,
        courseName: q.academic_alignment?.course_name || q.course || null,
        topicName: q.academic_alignment?.topic_name || q.topic || null,
        places: Array.isArray(q.places) ? q.places : undefined,
        relatedNotes: Array.isArray(q.related_notes) ? q.related_notes : undefined,
        versionChanged: Boolean(q.version?.changed_since_answered),
        options,
      };
    });
  }, [rawQuestions]);

  // Counts and metrics
  const totalQuestions = questions.length > 0
    ? questions.length
    : Number(rawAttempt.total_questions || rawPerformance.total_questions || 0);

  const correctCount = questions.length > 0
    ? questions.filter((q) => q.status === 'correct').length
    : Number(rawPerformance.correct_count ?? rawAttempt.correct_answers ?? 0);

  const incorrectCount = questions.length > 0
    ? questions.filter((q) => q.status === 'incorrect').length
    : Number(rawPerformance.incorrect_count ?? rawAttempt.wrong_answers ?? 0);

  const unansweredCount = questions.length > 0
    ? questions.filter((q) => q.status === 'unanswered').length
    : Number(rawPerformance.skipped_count ?? rawAttempt.unanswered_questions ?? Math.max(0, totalQuestions - (correctCount + incorrectCount)));

  const earnedMarks = questions.length > 0
    ? questions.filter((q) => q.status === 'correct').reduce((sum, q) => sum + q.points, 0)
    : Number(rawAttempt.score ?? correctCount);

  const totalPossibleMarks = questions.length > 0
    ? questions.reduce((sum, q) => sum + q.points, 0)
    : Number(rawAttempt.max_score ?? totalQuestions);

  // Time metrics
  const durationSeconds = Number(
    rawPerformance.time_taken ||
    rawAttempt.duration_seconds ||
    rawAttempt.time_taken ||
    rawAttempt.time_used_seconds ||
    0
  );

  const allowedMinutes = Number(
    rawAttempt.allowed_duration_minutes ||
    rawAttempt.duration_minutes ||
    rawAttempt.exam?.duration ||
    rawAttempt.duration ||
    0
  );

  const formattedTimeTaken = useMemo(() => formatTimeTaken(durationSeconds), [durationSeconds]);
  const formattedTimeAllowed = useMemo(() => formatTimeAllowed(allowedMinutes), [allowedMinutes]);
  const avgTimePerQuestion = useMemo(
    () => calculateAverageTimePerQuestion(durationSeconds, correctCount + incorrectCount || totalQuestions),
    [durationSeconds, correctCount, incorrectCount, totalQuestions]
  );

  // 4. Module breakdown and recommendations
  const modules: ModulePerformance[] = useMemo(() => {
    return groupPerformanceByModule(questions, rawAcademic);
  }, [questions, rawAcademic]);

  const recommendations = useMemo(() => {
    return getRevisionRecommendations(modules);
  }, [modules]);

  // 5. Question review filters
  const filterCounts = useMemo(() => getFilterCounts(questions), [questions]);
  const defaultTab = filterCounts.incorrect > 0 ? 'incorrect' : 'all';
  const [activeFilter, setActiveFilter] = useState<'all' | 'incorrect' | 'flagged' | 'unanswered'>(defaultTab);

  const filteredQuestions = useMemo(() => {
    switch (activeFilter) {
      case 'incorrect':
        return questions.filter((q) => q.status === 'incorrect');
      case 'flagged':
        return questions.filter((q) => q.flagged);
      case 'unanswered':
        return questions.filter((q) => q.status === 'unanswered');
      case 'all':
      default:
        return questions;
    }
  }, [questions, activeFilter]);

  // Collapsible explanation toggles (keyed by questionId)
  const [expandedExplanations, setExpandedExplanations] = useState<Record<string | number, boolean>>({});
  const toggleExplanation = (id: number | string) => {
    setExpandedExplanations((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // 6. Practice Missed Questions workflow
  const [practicingMissed, setPracticingMissed] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);

  const missedCount = incorrectCount + unansweredCount;

  const handlePracticeMissedQuestions = async () => {
    if (practicingMissed) return;
    const attemptId = rawAttempt.id || rawAttempt.attempt_id;
    if (!attemptId) {
      setPracticeError('No attempt ID found to create practice session.');
      return;
    }

    if (missedCount === 0) {
      setPracticeError('Congratulations! You answered all questions correctly in this attempt.');
      return;
    }

    try {
      setPracticingMissed(true);
      setPracticeError(null);

      const res = await fetch('/api/practice/custom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
        body: JSON.stringify({ attemptId }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.sessionId) {
        router.push(`/practice/custom?session=${encodeURIComponent(data.sessionId)}`);
      } else {
        setPracticeError(data.message || 'Unable to create practice session.');
      }
    } catch (err: any) {
      setPracticeError(err.message || 'Network error while initializing practice session.');
    } finally {
      setPracticingMissed(false);
    }
  };

  // 7. Print Handler
  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16 print:bg-white print:p-0">
      {/* Print-specific style tag to ensure clean high-contrast page layout */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .no-print { display: none !important; }
          .print-card { break-inside: avoid; page-break-inside: avoid; margin-bottom: 1.5rem !important; border: 1px solid #e2e8f0 !important; }
          .print-header { border-bottom: 2px solid #594fb6 !important; }
        }
      `}} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
        {/* Navigation & Actions Top Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4 mb-6">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-[#594fb6] transition"
          >
            ← Back to Exams
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition shadow-sm"
              title="Print or Save as PDF"
            >
              <Printer className="w-4 h-4 text-[#594fb6]" /> Print / Save as PDF
            </button>
            <Link
              href="/student/performance"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#594fb6]/10 text-[#594fb6] text-sm font-bold rounded-xl hover:bg-[#594fb6]/20 transition"
            >
              <Compass className="w-4 h-4" /> Performance Center
            </Link>
          </div>
        </div>

        {/* Diagnostic Dashboard Header Card */}
        <header className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm mb-6 print-header">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full bg-[#594fb6] text-white text-[11px] font-extrabold uppercase tracking-wider">
                  Ofijan Exams
                </span>
                <span className="text-xs text-slate-400 font-medium">Your Exam Companion</span>
                {isDiagnostic ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 text-xs font-bold">
                    First diagnostic
                  </span>
                ) : isRealExam ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Restricted Real Exam
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                    Practice Exam
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                {isDiagnostic ? 'Your Exit Exam diagnostic' : examTitle}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs md:text-sm text-slate-500">
                <span><strong>Category:</strong> {displayCategory}</span>
                {department && <span><strong>Department:</strong> {department}</span>}
                {studentName && <span><strong>Student:</strong> {studentName}</span>}
                <span><strong>Submitted:</strong> {formattedDate}</span>
                <span className="capitalize">
                  <strong>Status:</strong> {attemptStatus === 'expired' ? 'Auto-submitted (time expired)' : attemptStatus}
                </span>
              </div>
            </div>

            {/* Score Ring Visual */}
            <div className="flex items-center gap-4 bg-slate-50/80 p-4 rounded-2xl border border-slate-100 flex-shrink-0 self-start">
              <div className="relative w-20 h-20 md:w-24 md:h-24">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#e2e8f0" strokeWidth="8" />
                  <circle
                    cx="50" cy="50" r="42" fill="none"
                    stroke={isDiagnostic ? "#594fb6" : outcome.passed ? "#10b981" : "#ef4444"}
                    strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={`${(Math.min(100, Math.max(0, finalPercentage)) / 100) * 263.9} 263.9`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl md:text-2xl font-black text-slate-900 tabular-nums">
                    {finalPercentage}%
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                    Score
                  </span>
                </div>
              </div>
              <div className="text-left">
                <div className="text-xs text-slate-400 font-semibold uppercase tracking-wide">Earned Marks</div>
                <div className="text-lg md:text-xl font-black text-slate-800 tabular-nums">
                  {earnedMarks} <span className="text-xs font-semibold text-slate-400">/ {totalPossibleMarks}</span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {isDiagnostic ? "Initial baseline · not a pass/fail exam" : <>Pass Mark: <strong>{passMarkText}</strong></>}
                </div>
              </div>
            </div>
          </div>

          {/* A diagnostic is a baseline, not an official pass/fail result. */}
          {isDiagnostic ? (
            <div className="mt-6 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 text-violet-950">
              <div className="font-extrabold text-sm md:text-base">Your learning baseline is ready</div>
              <p className="mt-1 text-xs leading-5 text-violet-900/80">
                This short assessment identifies where your preparation begins. It is not a pass/fail exam, and one question alone is not enough to label a course as mastered or weak.
              </p>
            </div>
          ) : (
            <div className={`mt-6 p-4 rounded-2xl border flex items-center justify-between gap-4 ${
              outcome.passed
                ? "bg-emerald-50/90 border-emerald-200 text-emerald-950"
                : "bg-rose-50/90 border-rose-200 text-rose-950"
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  outcome.passed ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"
                }`}>
                  {outcome.passed ? <CheckCircle2 className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                </div>
                <div>
                  <div className="font-extrabold text-sm md:text-base tracking-tight">{outcome.label}</div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {outcome.passed
                      ? `Your score of ${finalPercentage}% meets or exceeds the required benchmark of ${passMarkText}.`
                      : `Your score of ${finalPercentage}% is below the passing benchmark of ${passMarkText}. Targeted revision recommended.`}
                  </p>
                </div>
              </div>
              <div className="hidden sm:block text-right">
                <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
                  outcome.passed ? "bg-emerald-200/70 text-emerald-800" : "bg-rose-200/70 text-rose-800"
                }`}>
                  {outcome.passed ? "Benchmark Met" : "Revision Needed"}
                </span>
              </div>
            </div>
          )}
        </header>

        {isDiagnostic && diagnosticCoverage && (
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#594fb6]">Official blueprint coverage</p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900">
                  {Number(diagnosticCoverage.tested_courses || 0)} of {Number(diagnosticCoverage.total_courses || 0)} courses tested
                </h2>
                <p className="mt-1 text-sm text-slate-500">One question is selected per course where eligible approved questions are available.</p>
              </div>
              <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                {diagnosticCoverage.selection_mode === "manual" ? "CMS manual selection" : "Random selection"}
              </span>
            </div>

            {(Object.keys(difficultyDistribution).length > 0 || Object.keys(bloomDistribution).length > 0) && (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Question difficulty</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {Object.entries(difficultyDistribution).filter(([, count]) => Number(count) > 0).map(([level, count]) => (
                      <span key={level} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                        <strong className="capitalize">{level}</strong>: {String(count)}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Bloom cognitive levels</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {Object.entries(bloomDistribution).map(([level, count]) => (
                      <span key={level} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                        <strong>{level}</strong>: {String(count)}
                      </span>
                    ))}
                    {Object.keys(bloomDistribution).length === 0 && <span className="text-sm text-slate-500">No Bloom-level metadata on selected questions.</span>}
                  </div>
                </div>
              </div>
            )}

            {untestedCourses.length > 0 && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h3 className="text-sm font-bold text-amber-950">Courses not tested yet</h3>
                <p className="mt-1 text-xs text-amber-900/80">No eligible approved question was available. These courses were not replaced by questions from other courses.</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {untestedCourses.map((course: any) => (
                    <li key={course.course_id} className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-amber-950">
                      {course.course_name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* Key Performance Metrics Grid */}
        <section className="mb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200/80 shadow-sm print-card">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                {isDiagnostic ? "Baseline accuracy" : "Final Score"}
              </div>
              <div className="text-xl md:text-2xl font-black text-slate-900 tabular-nums">
                {earnedMarks} <span className="text-xs font-medium text-slate-400">/ {totalPossibleMarks} marks</span>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {totalPossibleMarks !== totalQuestions ? `${correctCount} of ${totalQuestions} questions` : 'Weighted grading'}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200/80 shadow-sm print-card">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                Time Taken
              </div>
              <div className="text-xl md:text-2xl font-black text-slate-900 tabular-nums">
                {formattedTimeTaken}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Allowed: {formattedTimeAllowed}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200/80 shadow-sm print-card">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                Avg Time / Question
              </div>
              <div className="text-xl md:text-2xl font-black text-slate-900 tabular-nums">
                {avgTimePerQuestion}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Based on attempted questions
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200/80 shadow-sm print-card">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
                Questions Breakdown
              </div>
              <div className="flex items-center gap-3 mt-1">
                <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {correctCount}
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2 py-1 rounded-md">
                  <XCircle className="w-3.5 h-3.5 text-rose-500" /> {incorrectCount}
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded-md">
                  <MinusCircle className="w-3.5 h-3.5 text-slate-400" /> {unansweredCount}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-2">
                Total: {totalQuestions} questions
              </div>
            </div>
          </div>
        </section>

        {/* Course / Competency Performance Breakdown & Revision Recommendations */}
        <section className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm mb-6 print-card">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
            <div>
              <h2 className="text-lg md:text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#594fb6]" />
                Course & Competency Performance
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Diagnostic breakdown of competencies tested in this assessment.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Mastered (≥75%)
              </span>
              <span className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-blue-500" /> Proficient (50-74%)
              </span>
              <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-rose-500" /> Revision (&lt;50%)
              </span>
            </div>
          </div>

          {/* Module List or Table */}
          {modules.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 text-[11px] font-extrabold uppercase tracking-wider">
                    <th className="pb-3 font-extrabold">Course / Module</th>
                    <th className="pb-3 text-center">Questions</th>
                    <th className="pb-3 text-center">Correct</th>
                    <th className="pb-3 text-center">Incorrect</th>
                    <th className="pb-3 text-center">Unanswered</th>
                    <th className="pb-3 text-center">Score</th>
                    <th className="pb-3 text-right">Diagnostic Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {modules.map((mod) => (
                    <tr key={mod.name} className="hover:bg-slate-50/50 transition">
                      <td className="py-3.5 pr-4 font-bold text-slate-800">
                        {mod.name}
                      </td>
                      <td className="py-3.5 text-center text-slate-600 font-semibold tabular-nums">
                        {mod.totalQuestions}
                      </td>
                      <td className="py-3.5 text-center text-emerald-600 font-bold tabular-nums">
                        {mod.correctAnswers}
                      </td>
                      <td className="py-3.5 text-center text-rose-500 font-bold tabular-nums">
                        {mod.incorrectAnswers}
                      </td>
                      <td className="py-3.5 text-center text-slate-400 font-medium tabular-nums">
                        {mod.unansweredQuestions}
                      </td>
                      <td className="py-3.5 text-center font-bold tabular-nums text-slate-900">
                        {mod.scorePercentage}%
                      </td>
                      <td className="py-3.5 text-right">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                          mod.tone === 'mastered'
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : mod.tone === 'proficient'
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : mod.tone === 'limited'
                            ? "bg-slate-100 text-slate-600 border border-slate-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}>
                          {mod.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 bg-slate-50 rounded-2xl text-center text-slate-500 text-sm">
              Competency breakdown is not available for this exam.
            </div>
          )}

          {/* Revision Recommendations Banner */}
          <div className="mt-6 p-4 md:p-5 bg-gradient-to-r from-purple-50 to-indigo-50/60 border border-purple-100 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#594fb6] text-white flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs uppercase font-extrabold tracking-wider text-[#594fb6]">
                  Diagnostic Recommendation
                </h3>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {recommendations.recommendationText}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Derived from your performance data to maximize study efficiency.
                </p>
              </div>
            </div>

            {recommendations.weakModules.length > 0 && (
              <div className="no-print flex-shrink-0">
                <Link
                  href={`/short-notes`}
                  className="inline-flex items-center gap-1 px-4 py-2 bg-white border border-purple-200 text-[#594fb6] text-xs font-bold rounded-xl hover:bg-purple-50 transition shadow-sm"
                >
                  Review Short Notes <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Retake Missed Questions Call-to-Action Bar */}
        <div className="no-print mb-6 p-5 md:p-6 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mb-1">
              Reinforce Learning
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Practice Missed Questions ({missedCount})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Launch an isolated practice session containing only questions you missed or skipped.
            </p>
            {practiceError && (
              <p className="text-xs font-semibold text-rose-600 mt-2 bg-rose-50 p-2 rounded-lg border border-rose-100">
                {practiceError}
              </p>
            )}
          </div>

          <div className="flex-shrink-0">
            <button
              onClick={handlePracticeMissedQuestions}
              disabled={practicingMissed || missedCount === 0}
              className="w-full sm:w-auto px-6 py-3.5 bg-[#594fb6] hover:bg-[#483ea3] text-white text-sm font-extrabold rounded-2xl shadow-lg shadow-[#594fb6]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {practicingMissed ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Preparing Practice...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Practice Missed Questions
                </>
              )}
            </button>
          </div>
        </div>

        {/* Detailed Question-by-Question Review Section */}
        <section className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm print-card">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg md:text-xl font-extrabold text-slate-900">
                Question-by-Question Review
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Inspect your answers, verified correct solutions, explanations, and references.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="no-print flex items-center gap-1.5 p-1 bg-slate-100 rounded-2xl overflow-x-auto scrollbar-none">
              <button
                onClick={() => setActiveFilter('incorrect')}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeFilter === 'incorrect'
                    ? "bg-rose-500 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <XCircle className="w-3.5 h-3.5" /> Incorrect ({filterCounts.incorrect})
              </button>
              <button
                onClick={() => setActiveFilter('unanswered')}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeFilter === 'unanswered'
                    ? "bg-slate-700 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <MinusCircle className="w-3.5 h-3.5" /> Unanswered ({filterCounts.unanswered})
              </button>
              <button
                onClick={() => setActiveFilter('flagged')}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeFilter === 'flagged'
                    ? "bg-amber-500 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Flag className="w-3.5 h-3.5" /> Flagged ({filterCounts.flagged})
              </button>
              <button
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition whitespace-nowrap flex items-center gap-1.5 ${
                  activeFilter === 'all'
                    ? "bg-[#594fb6] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All ({filterCounts.all})
              </button>
            </div>
          </div>

          {/* Questions Review List */}
          {filteredQuestions.length > 0 ? (
            <div className="space-y-5">
              {filteredQuestions.map((q) => {
                const isCorrect = q.status === 'correct';
                const isIncorrect = q.status === 'incorrect';
                const isUnanswered = q.status === 'unanswered';
                const isExpanded = Boolean(expandedExplanations[q.questionId]);

                return (
                  <div
                    key={q.questionId}
                    className={`rounded-2xl p-5 border transition print-card ${
                      isCorrect
                        ? "border-emerald-100 bg-emerald-50/20"
                        : isIncorrect
                        ? "border-rose-100 bg-rose-50/20"
                        : "border-slate-200 bg-slate-50/30"
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start gap-3 mb-3">
                      <span className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center flex-shrink-0 ${
                        isCorrect
                          ? "bg-emerald-100 text-emerald-800"
                          : isIncorrect
                          ? "bg-rose-100 text-rose-800"
                          : "bg-slate-200 text-slate-700"
                      }`}>
                        {q.questionNumber}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          {q.courseName && (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-semibold">
                              {q.courseName}
                            </span>
                          )}
                          {q.topicName && (
                            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 text-[11px] font-semibold">
                              {q.topicName}
                            </span>
                          )}
                          {q.points && (
                            <span className="text-[11px] text-slate-400 font-semibold">
                              {q.points} mark{q.points === 1 ? '' : 's'}
                            </span>
                          )}
                          {q.flagged && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                              <Flag className="w-3 h-3" /> Flagged
                            </span>
                          )}
                          {q.historicalCorrectRate !== null && q.historicalCorrectRate !== undefined && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                              <Gauge className="w-3 h-3 text-slate-400" /> {q.historicalCorrectRate}% of students answered correctly
                            </span>
                          )}
                        </div>

                        {/* Question Text */}
                        <div className="text-sm md:text-base font-bold text-slate-900 leading-relaxed mb-3">
                          <MathText>{q.questionText}</MathText>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div className="flex-shrink-0">
                        {isCorrect && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Correct
                          </span>
                        )}
                        {isIncorrect && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                            <XCircle className="w-3.5 h-3.5 text-rose-600" /> Incorrect
                          </span>
                        )}
                        {isUnanswered && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700">
                            <MinusCircle className="w-3.5 h-3.5 text-slate-500" /> Not answered
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Question Media if present */}
                    {q.mediaUrl && (
                      <div className="mb-4 rounded-xl overflow-hidden border border-slate-200 max-h-64 flex items-center justify-center bg-white">
                        <img src={q.mediaUrl} alt="Question Diagram" className="max-h-64 w-auto object-contain" />
                      </div>
                    )}

                    {/* Options Breakdown if present */}
                    {q.options && q.options.length > 0 ? (
                      <div className="space-y-2 mb-4">
                        {q.options.map((opt, optIdx) => {
                          const letter = String.fromCharCode(65 + optIdx);
                          const isStuSelected = Boolean(opt.isSelected);
                          const isOptCorrect = Boolean(opt.isCorrect);

                          let rowClass = "border-slate-100 bg-white text-slate-700";
                          if (isOptCorrect) {
                            rowClass = "border-emerald-200 bg-emerald-50 text-emerald-950 font-semibold";
                          } else if (isStuSelected && !isOptCorrect) {
                            rowClass = "border-rose-200 bg-rose-50 text-rose-950 font-semibold";
                          }

                          return (
                            <div
                              key={opt.id}
                              className={`p-3 rounded-xl border flex items-center gap-3 text-sm ${rowClass}`}
                            >
                              <span className={`w-6 h-6 rounded-lg text-xs font-extrabold flex items-center justify-center flex-shrink-0 ${
                                isOptCorrect
                                  ? "bg-emerald-600 text-white"
                                  : isStuSelected
                                  ? "bg-rose-600 text-white"
                                  : "bg-slate-100 text-slate-500"
                              }`}>
                                {letter}
                              </span>
                              <span className="flex-1">
                                <MathText>{opt.text}</MathText>
                              </span>
                              {isStuSelected && isOptCorrect && (
                                <span className="text-xs font-extrabold text-emerald-700 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Your Choice (Correct)
                                </span>
                              )}
                              {isStuSelected && !isOptCorrect && (
                                <span className="text-xs font-extrabold text-rose-700 flex items-center gap-1">
                                  <XCircle className="w-3.5 h-3.5 text-rose-600" /> Your Choice
                                </span>
                              )}
                              {!isStuSelected && isOptCorrect && (
                                <span className="text-xs font-extrabold text-emerald-700 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Correct Answer
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* Flat answer visualization if options list is absent */
                      <div className="space-y-2 mb-4 text-sm">
                        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                          <span className="text-xs font-bold text-slate-400 w-28 uppercase tracking-wide">
                            Your Answer:
                          </span>
                          <span className={`font-semibold ${isCorrect ? "text-emerald-700" : isIncorrect ? "text-rose-600" : "text-slate-400"}`}>
                            {q.studentAnswer ? <MathText>{q.studentAnswer}</MathText> : 'Not answered'}
                          </span>
                        </div>
                        {q.correctAnswer && (
                          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                            <span className="text-xs font-bold text-emerald-800 w-28 uppercase tracking-wide">
                              Correct Answer:
                            </span>
                            <span className="font-semibold text-emerald-900">
                              <MathText>{q.correctAnswer}</MathText>
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Collapsible Explanation Panel */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => toggleExplanation(q.questionId)}
                        className="no-print inline-flex items-center gap-1.5 text-xs font-bold text-[#594fb6] hover:text-[#483ea3] transition"
                        aria-expanded={isExpanded}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {isExpanded ? "Hide Explanation" : "View Explanation & Rationale"}
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {/* Always show explanation in print view, or when expanded */}
                      <div className={`${isExpanded ? "block" : "hidden print:block"} mt-3 p-4 bg-purple-50/40 border border-purple-100 rounded-2xl text-sm text-slate-800 leading-relaxed`}>
                        <div className="text-xs font-extrabold uppercase tracking-wider text-[#594fb6] mb-1">
                          Explanation
                        </div>
                        {q.explanation ? (
                          <MathText>{q.explanation}</MathText>
                        ) : (
                          <p className="text-xs text-slate-400 italic">No explanation provided for this question.</p>
                        )}
                        {q.referenceSource && (
                          <div className="mt-2 text-xs font-semibold text-slate-500 border-t border-purple-100/60 pt-2">
                            Source Reference: {q.referenceSource}
                          </div>
                        )}
                      </div>
                    </div>

                    <ReviewQuestionContext
                      places={q.places}
                      notes={q.relatedNotes}
                      versionChanged={q.versionChanged}
                      compact
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <p className="font-bold text-slate-700">No questions match this filter</p>
              <p className="text-xs text-slate-400 mt-0.5">Switch to "All Questions" to inspect the full exam review.</p>
            </div>
          )}
        </section>

        {/* Bottom Actions */}
        <div className="no-print flex flex-col sm:flex-row items-center justify-between gap-4 mt-8">
          <Link
            href={backHref}
            className="w-full sm:w-auto px-6 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-2xl hover:bg-slate-50 transition text-center text-sm shadow-sm"
          >
            ← Back to Exams
          </Link>
          <div className="w-full sm:w-auto flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex-1 sm:flex-none px-6 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-2xl hover:bg-slate-50 transition text-sm flex items-center justify-center gap-2 shadow-sm"
            >
              <Printer className="w-4 h-4 text-[#594fb6]" /> Print Report
            </button>
            <button
              onClick={handlePracticeMissedQuestions}
              disabled={practicingMissed || missedCount === 0}
              className="flex-1 sm:flex-none px-6 py-3 bg-[#594fb6] hover:bg-[#483ea3] text-white font-bold rounded-2xl shadow-lg shadow-[#594fb6]/25 transition text-sm flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {practicingMissed ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              Practice Missed ({missedCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
