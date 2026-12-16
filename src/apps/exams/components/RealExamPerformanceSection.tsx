"use client";

import React, { useState, useEffect, useCallback } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Search,
  Filter,
  FileText,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  HelpCircle,
  Sparkles,
  BookOpen,
  Calendar,
  Building,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';
import { apiClient } from '@shared/lib/apiClient';
import Loader from '@shared/components/Loader';
import { useAuth } from '@shared/contexts/AuthContext';
import {
  formatDuration,
  type RealExamAttemptRow,
  type RealExamSummaryOverview,
  type DetailedRealExamReport,
} from '@shared/lib/realExamReportService';

export default function RealExamPerformanceSection() {
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<RealExamSummaryOverview>({
    total_attempted: 0,
    total_completed: 0,
    total_passed: 0,
    total_failed: 0,
    average_score: 0,
    total_correct: 0,
    total_incorrect: 0,
    total_unanswered: 0,
  });

  const [history, setHistory] = useState<RealExamAttemptRow[]>([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    per_page: 10,
    total: 0,
    total_pages: 1,
  });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Detail Modal
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | number | null>(null);
  const [detailedReport, setDetailedReport] = useState<DetailedRealExamReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.realExamPerformance.getOverview({
        search: search.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        department: departmentFilter.trim() || undefined,
        page: currentPage,
        per_page: 10,
      });

      if (res?.success && res?.data) {
        setOverview(res.data.overview || {
          total_attempted: 0,
          total_completed: 0,
          total_passed: 0,
          total_failed: 0,
          average_score: 0,
          total_correct: 0,
          total_incorrect: 0,
          total_unanswered: 0,
        });
        setHistory(res.data.history || []);
        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }
      } else {
        // Empty fallback if endpoint returned no rows
        setHistory([]);
      }
    } catch (err: any) {
      console.error('Real exam performance fetch error:', err);
      const isAuthError = err?.status === 401 || /unauthorized|authentication/i.test(err?.message || '');
      setError(
        isAuthError
          ? 'Please log in to view your Real Exam performance.'
          : 'Unable to load Real Exam performance records.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, departmentFilter, currentPage]);

  useEffect(() => {
    if (!authLoading) {
      fetchData();
    }
  }, [fetchData, authLoading]);

  // Load detailed report when selected
  const handleOpenReport = async (attemptId: string | number) => {
    setSelectedAttemptId(attemptId);
    setReportLoading(true);
    setReportError(null);
    try {
      const res = await apiClient.realExamPerformance.getAttemptReport(attemptId);
      if (res?.success && res?.data) {
        setDetailedReport(res.data);
      } else {
        setReportError('Could not load detailed attempt report.');
      }
    } catch {
      setReportError('Network error while loading report.');
    } finally {
      setReportLoading(false);
    }
  };

  const handleCloseReport = () => {
    setSelectedAttemptId(null);
    setDetailedReport(null);
    setReportError(null);
  };

  return (
    <div className="space-y-8">
      {/* ── 1. REAL EXAM RESULTS OVERVIEW CARDS ────────────────────────────── */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-[#594fb6]" />
          <h2 className="text-xl font-bold text-gray-900">Real Exam Performance Overview</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Total Attempted
            </span>
            <div className="text-2xl font-bold text-gray-900 mt-1">{overview.total_attempted}</div>
            <span className="text-xs text-gray-400 mt-0.5 block">
              {overview.total_completed} Completed
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-green-100 shadow-sm bg-green-50/20">
            <span className="text-xs font-semibold text-green-700 uppercase tracking-wider block">
              Passed Exams
            </span>
            <div className="text-2xl font-bold text-green-700 mt-1">{overview.total_passed}</div>
            <span className="text-xs text-green-600 mt-0.5 block">
              {overview.total_failed} Failed
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-purple-100 shadow-sm bg-purple-50/20">
            <span className="text-xs font-semibold text-[#594fb6] uppercase tracking-wider block">
              Average Score
            </span>
            <div className="text-2xl font-bold text-[#594fb6] mt-1">
              {overview.average_score}%
            </div>
            <span className="text-xs text-purple-600 mt-0.5 block">Across completed</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Questions Breakdown
            </span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-bold text-green-600" title="Correct">
                {overview.total_correct} ✓
              </span>
              <span className="text-gray-300">•</span>
              <span className="text-sm font-bold text-red-500" title="Incorrect">
                {overview.total_incorrect} ✗
              </span>
              <span className="text-gray-300">•</span>
              <span className="text-sm font-bold text-amber-500" title="Unanswered">
                {overview.total_unanswered} —
              </span>
            </div>
            <span className="text-xs text-gray-400 mt-0.5 block">Correct / Wrong / Missed</span>
          </div>
        </div>
      </div>

      {/* ── 2. REAL EXAM RESULTS HISTORY & FILTERS ─────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Controls header */}
        <div className="p-5 border-b border-gray-100 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Real Exam Results History</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Verified official attempts and detailed question review reports.
            </p>
          </div>

          {/* Filters & Search */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] flex-1 sm:flex-none">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search exam title..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400 shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
              >
                <option value="all">All Results</option>
                <option value="passed">Passed</option>
                <option value="failed">Failed</option>
                <option value="expired">Expired</option>
                <option value="in_progress">In Progress</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content Table / States */}
        {loading ? (
          <div className="py-16 text-center">
            <Loader />
            <p className="text-xs text-gray-500 mt-3">Loading Real Exam records...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-800">{error}</p>
            {error.includes('Please log in') || !isLoggedIn ? (
              <Link
                href="/login?redirect=/student/performance?tab=real_exams"
                className="inline-block mt-3 px-5 py-2 bg-[#594fb6] hover:bg-[#4a419c] text-white text-xs font-semibold rounded-xl transition"
              >
                Log In to Your Account
              </Link>
            ) : (
              <button
                onClick={fetchData}
                className="mt-3 px-4 py-2 bg-[#594fb6] hover:bg-[#4a419c] text-white text-xs font-semibold rounded-xl transition"
              >
                Try Again
              </button>
            )}
          </div>
        ) : history.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 bg-[#594fb6]/10 text-[#594fb6] rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Award className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-gray-900 mb-1">No Real Exam Attempts Found</h4>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
              You haven&apos;t taken any Real Exams yet, or none match your search criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-gray-50/70 border-b border-gray-100 text-gray-500 uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-4">Exam Name</th>
                  <th className="py-3 px-3">Dept / Univ</th>
                  <th className="py-3 px-3">Date & Duration</th>
                  <th className="py-3 px-3">Questions</th>
                  <th className="py-3 px-3">Score & Pass Mark</th>
                  <th className="py-3 px-3">Result</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {history.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-gray-900 leading-tight">{row.exam_title}</div>
                      <span className="text-[11px] text-[#594fb6] font-medium bg-[#594fb6]/10 px-2 py-0.5 rounded-full inline-block mt-0.5">
                        Real Exam
                      </span>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="text-gray-800 font-medium">{row.department || '—'}</div>
                      <div className="text-[11px] text-gray-400">{row.university || 'General'}</div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="text-gray-800">
                        {new Date(row.start_time).toLocaleDateString()}
                      </div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-gray-400" />
                        {formatDuration(row.duration_seconds)}
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-gray-900">
                        {row.answered_questions} / {row.total_questions}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        <span className="text-green-600 font-medium">{row.correct_answers}✓</span>{' '}
                        <span className="text-red-500 font-medium">{row.incorrect_answers}✗</span>{' '}
                        <span className="text-amber-500 font-medium">
                          {row.unanswered_questions}—
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3">
                      <div className="font-bold text-gray-900">
                        {row.percentage}%{' '}
                        <span className="text-xs font-normal text-gray-500">
                          ({row.score}/{row.max_score})
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-500">Pass mark: {row.pass_mark}%</div>
                    </td>

                    <td className="py-3.5 px-3">
                      {row.result === 'Passed' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Passed
                        </span>
                      )}
                      {row.result === 'Failed' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                          <XCircle className="w-3.5 h-3.5" /> Failed
                        </span>
                      )}
                      {row.result === 'In Progress' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700">
                          <Clock className="w-3.5 h-3.5" /> In Progress
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-3">
                      <span className="capitalize text-xs text-gray-600 font-medium bg-gray-100 px-2 py-0.5 rounded-md">
                        {row.status === 'completed' ? 'Submitted' : row.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleOpenReport(row.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#594fb6] hover:bg-[#4a409d] text-white text-xs font-semibold rounded-xl transition shadow-sm"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Detailed Report
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination Controls */}
            {pagination.total_pages > 1 && (
              <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>
                  Showing page {pagination.current_page} of {pagination.total_pages} (
                  {pagination.total} records)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50 transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={currentPage >= pagination.total_pages}
                    onClick={() => setCurrentPage((p) => Math.min(pagination.total_pages, p + 1))}
                    className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50 transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── 3. DETAILED EXAM RESULT REPORT MODAL ───────────────────────────── */}
      {selectedAttemptId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm overflow-y-auto"
        >
          <div className="relative w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-gray-100 overflow-hidden my-8 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#594fb6] to-[#43399e] px-6 py-5 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold leading-tight">
                    {detailedReport?.exam_title || 'Real Exam Result Report'}
                  </h3>
                  <p className="text-xs text-white/80">
                    Official Exam Attempt #{selectedAttemptId} Detailed Breakdown
                  </p>
                </div>
              </div>

              <button
                onClick={handleCloseReport}
                aria-label="Close report"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition focus:outline-none"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto grow space-y-6">
              {reportLoading ? (
                <div className="py-20 text-center">
                  <Loader />
                  <p className="text-xs text-gray-500 mt-3">Compiling detailed report...</p>
                </div>
              ) : reportError ? (
                <div className="p-8 text-center text-red-600 space-y-3">
                  <AlertTriangle className="w-10 h-10 mx-auto text-red-500" />
                  <p className="text-sm font-semibold">{reportError}</p>
                </div>
              ) : detailedReport ? (
                <>
                  {/* ── SECTION A: EXAM INFORMATION ─────────────────────────── */}
                  <div className="bg-gray-50/80 rounded-2xl p-5 border border-gray-200">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5" /> Exam Information
                    </h4>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-gray-400 block">Department</span>
                        <span className="font-semibold text-gray-800">
                          {detailedReport.department || 'Not specified'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block">University</span>
                        <span className="font-semibold text-gray-800">
                          {detailedReport.university || 'Not specified'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block">Attempt Date</span>
                        <span className="font-semibold text-gray-800">
                          {new Date(detailedReport.attempt_date).toLocaleDateString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block">Duration Spent</span>
                        <span className="font-semibold text-gray-800">
                          {formatDuration(detailedReport.actual_duration_seconds)} /{' '}
                          {detailedReport.allowed_duration_minutes}m allowed
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500">Attempt Status:</span>
                        <span className="font-bold text-gray-800 uppercase tracking-wider">
                          {detailedReport.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500">Configured Pass Mark:</span>
                        <span className="font-bold text-[#594fb6]">
                          {detailedReport.pass_mark}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500">Official Result:</span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded-full text-xs ${
                            detailedReport.result === 'Passed'
                              ? 'bg-green-100 text-green-700'
                              : detailedReport.result === 'Failed'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {detailedReport.result}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ── SECTION B: PERFORMANCE SUMMARY ─────────────────────── */}
                  <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5" /> Performance Summary
                    </h4>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="p-3 bg-gray-50 rounded-xl">
                        <span className="text-[11px] text-gray-500 block">Total Questions</span>
                        <span className="text-xl font-bold text-gray-900">
                          {detailedReport.summary.total_questions}
                        </span>
                      </div>
                      <div className="p-3 bg-green-50 rounded-xl text-green-700">
                        <span className="text-[11px] block">Correct Answers</span>
                        <span className="text-xl font-bold">
                          {detailedReport.summary.correct}
                        </span>
                      </div>
                      <div className="p-3 bg-red-50 rounded-xl text-red-700">
                        <span className="text-[11px] block">Incorrect Answers</span>
                        <span className="text-xl font-bold">
                          {detailedReport.summary.incorrect}
                        </span>
                      </div>
                      <div className="p-3 bg-amber-50 rounded-xl text-amber-700">
                        <span className="text-[11px] block">Unanswered / Missed</span>
                        <span className="text-xl font-bold">
                          {detailedReport.summary.unanswered}
                        </span>
                      </div>
                    </div>

                    {/* Progress bar visual */}
                    <div className="mt-4">
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>Score: {detailedReport.score} / {detailedReport.max_score} marks</span>
                        <span className="font-bold text-gray-900">{detailedReport.percentage}%</span>
                      </div>
                      <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden flex">
                        <div
                          style={{
                            width: `${(detailedReport.summary.correct / (detailedReport.summary.total_questions || 1)) * 100}%`,
                          }}
                          className="bg-green-500 h-full"
                          title="Correct"
                        />
                        <div
                          style={{
                            width: `${(detailedReport.summary.incorrect / (detailedReport.summary.total_questions || 1)) * 100}%`,
                          }}
                          className="bg-red-500 h-full"
                          title="Incorrect"
                        />
                        <div
                          style={{
                            width: `${(detailedReport.summary.unanswered / (detailedReport.summary.total_questions || 1)) * 100}%`,
                          }}
                          className="bg-amber-400 h-full"
                          title="Unanswered"
                        />
                      </div>
                    </div>
                  </div>

                  {/* ── SECTION C: QUESTION-BY-QUESTION REVIEW ──────────────── */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" /> Question-by-Question Review
                    </h4>

                    {detailedReport.questions.length === 0 ? (
                      <p className="text-xs text-gray-400 italic">No questions stored for this attempt.</p>
                    ) : (
                      <div className="space-y-4">
                        {detailedReport.questions.map((q) => (
                          <div
                            key={q.id}
                            className={`p-4 rounded-2xl border transition ${
                              q.status === 'correct'
                                ? 'border-green-200 bg-green-50/10'
                                : q.status === 'incorrect'
                                ? 'border-red-200 bg-red-50/10'
                                : 'border-amber-200 bg-amber-50/10'
                            }`}
                          >
                            {/* Question Header */}
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-gray-700">
                                Question {q.question_number}
                              </span>

                              <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500">
                                  {q.marks_awarded} / {q.max_marks} marks
                                </span>
                                {q.status === 'correct' && (
                                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700 flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" /> Correct
                                  </span>
                                )}
                                {q.status === 'incorrect' && (
                                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 flex items-center gap-1">
                                    <XCircle className="w-3 h-3" /> Incorrect
                                  </span>
                                )}
                                {q.status === 'unanswered' && (
                                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 flex items-center gap-1">
                                    <HelpCircle className="w-3 h-3" /> Unanswered
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Question Text */}
                            <p className="text-sm font-semibold text-gray-900 leading-relaxed mb-3">
                              {q.question_text}
                            </p>

                            {/* Optional Question Media */}
                            {q.media_url && (
                              <div className="mb-3">
                                <img
                                  src={q.media_url}
                                  alt={`Question ${q.question_number} media`}
                                  className="max-h-60 rounded-xl border border-gray-200"
                                />
                              </div>
                            )}

                            {/* Options List */}
                            <div className="space-y-1.5 text-xs">
                              {q.options.map((opt, optIdx) => {
                                const isSelected = opt.is_selected;
                                const isCorrect = opt.is_correct;
                                return (
                                  <div
                                    key={optIdx}
                                    className={`p-2.5 rounded-xl border flex items-center justify-between ${
                                      isCorrect
                                        ? 'bg-green-50 border-green-300 text-green-900 font-medium'
                                        : isSelected
                                        ? 'bg-red-50 border-red-300 text-red-900'
                                        : 'bg-white border-gray-100 text-gray-700'
                                    }`}
                                  >
                                    <span className="leading-snug">{opt.text}</span>
                                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                      {isSelected && (
                                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-gray-200 text-gray-700">
                                          Your Choice
                                        </span>
                                      )}
                                      {isCorrect && (
                                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-green-200 text-green-800">
                                          Correct
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Unanswered Notice */}
                            {q.status === 'unanswered' && (
                              <p className="text-xs text-amber-700 font-medium mt-2 bg-amber-50 p-2 rounded-lg border border-amber-200">
                                You did not submit an answer for this question.
                              </p>
                            )}

                            {/* Explanation */}
                            {q.explanation && (
                              <div className="mt-3 p-3 bg-purple-50/50 rounded-xl border border-purple-100 text-xs">
                                <span className="font-bold text-[#594fb6] block mb-0.5">
                                  Explanation:
                                </span>
                                <p className="text-gray-700 leading-relaxed">{q.explanation}</p>
                              </div>
                            )}

                            {/* Topic / Course Metadata */}
                            {(q.topic || q.course) && (
                              <div className="mt-2 text-[11px] text-gray-400 flex items-center gap-2">
                                {q.course && <span>Course: {q.course}</span>}
                                {q.topic && <span>• Topic: {q.topic}</span>}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end shrink-0">
              <button
                onClick={handleCloseReport}
                className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-semibold rounded-xl transition"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
