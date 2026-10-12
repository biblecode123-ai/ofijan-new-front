"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  BarChart3, TrendingUp, TrendingDown, Target, BookOpen, 
  Brain, Clock, Award, AlertCircle, ChevronRight, Activity 
} from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import RealExamPerformanceSection from '@apps/exams/components/RealExamPerformanceSection';
import CompleteHistorySection from '@apps/exams/components/CompleteHistorySection';

interface PerformanceData {
  overview: {
    total_attempts: number;
    total_questions_attempted: number;
    total_correct: number;
    total_incorrect: number;
    overall_accuracy: number;
    average_time_per_question: number;
    total_study_time_seconds: number;
    mastery: string;
  };
  by_course: Record<string, {
    total: number;
    correct: number;
    accuracy: number;
    mastery: string;
    avg_time_seconds?: number;
  }>;
  by_topic: Array<{
    course: string;
    topic: string;
    total: number;
    correct: number;
    accuracy: number;
    mastery: string;
  }>;
  by_bloom_level: Record<string, {
    total: number;
    correct: number;
    accuracy: number;
  }>;
  by_difficulty: Record<string, {
    total: number;
    correct: number;
    accuracy: number;
  }>;
  insights: {
    weak_courses: any[];
    strong_courses: any[];
    weak_topics: any[];
    strong_topics: any[];
  };
  recent_activity: Array<{
    date: string;
    exam_title: string;
    category: string;
    score: number;
    correct: number;
    total: number;
  }>;
  recommendations: Array<{
    type: string;
    priority: string;
    message: string;
    metric: number;
    target: string;
    target_name: string;
  }>;
}

type StudyPeriod = '7d' | '30d' | '90d';

const STUDY_PERIODS: Array<{ value: StudyPeriod; label: string }> = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '90d', label: '90D' },
];

const STUDY_PERIOD_LABELS: Record<StudyPeriod, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
};

interface StudyDay {
  date: string;
  active_seconds: number;
}

/** "2026-03-07" → "Mar 7" (falls back to the raw string when unparseable). */
const formatDayLabel = (date: string) => {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

/**
 * Lightweight SVG area sparkline for daily study time — no chart library.
 * Stretches full-width via a non-uniform viewBox; strokes stay crisp with
 * vectorEffect="non-scaling-stroke", and the peak-day marker is an HTML
 * overlay so it isn't distorted by the scaling.
 */
function StudyTimeSparkline({ days, formatValue }: { days: StudyDay[]; formatValue: (seconds: number) => string }) {
  const gradientId = `study-spark-${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const W = 100;
  const H = 40;
  const maxSeconds = Math.max(0, ...days.map((d) => d.active_seconds ?? 0));
  const hasActivity = maxSeconds > 0;

  const points = days.map((day, i) => ({
    x: days.length > 1 ? (i / (days.length - 1)) * W : W / 2,
    y: H - 2 - (maxSeconds > 0 ? ((day.active_seconds ?? 0) / maxSeconds) * (H - 4) : 0),
    day,
  }));
  // With fewer than 2 days, collapse to a full-width flat line at the same
  // height so the area+line paths stay valid.
  const fallbackY = points[0]?.y ?? H - 2;
  const plotted = points.length >= 2 ? points : [
    { x: 0, y: fallbackY, day: days[0] ?? { date: '', active_seconds: 0 } },
    { x: W, y: fallbackY, day: days[0] ?? { date: '', active_seconds: 0 } },
  ];

  const linePath = plotted.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
  const areaPath = `M 0 ${H} ${plotted.map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ')} L ${W} ${H} Z`;
  const peakPoint = hasActivity
    ? points.reduce((best, p) => ((p.day.active_seconds ?? 0) > (best.day.active_seconds ?? 0) ? p : best), points[0])
    : null;

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="block w-full h-24"
          role="img"
          aria-label="Daily study time trend"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path
            d={linePath}
            fill="none"
            stroke={hasActivity ? '#3b82f6' : '#d1d5db'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* Invisible per-day hover targets: native tooltips show date + time. */}
        <div className="absolute inset-0 flex">
          {points.map((p, i) => (
            <div
              key={i}
              className="flex-1 h-full"
              title={`${formatDayLabel(p.day.date)}: ${formatValue(p.day.active_seconds ?? 0)}`}
            />
          ))}
        </div>
        {peakPoint && (
          <div
            className="absolute w-2 h-2 -ml-1 -mt-1 rounded-full bg-blue-500 ring-2 ring-white pointer-events-none"
            style={{ left: `${(peakPoint.x / W) * 100}%`, top: `${(peakPoint.y / H) * 100}%` }}
            title={`Peak day: ${formatDayLabel(peakPoint.day.date)} (${formatValue(peakPoint.day.active_seconds ?? 0)})`
            }
          />
        )}
      </div>
      <div className="flex justify-between text-xs text-gray-400 mt-2">
        <span>{days[0] ? formatDayLabel(days[0].date) : ''}</span>
        <span>{days.length > 0 ? formatDayLabel(days[days.length - 1].date) : ''}</span>
      </div>
    </div>
  );
}

interface HeatmapDay {
  date: string; // YYYY-MM-DD (local, as served by the API)
  active_seconds: number;
}

/** GitHub-style 5-step intensity scale: 0, <30m, 30–59m, 1–2h, 2h+. */
const HEATMAP_COLORS = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];

const heatmapLevelFor = (seconds: number) => {
  if (seconds >= 7200) return 4;
  if (seconds >= 3600) return 3;
  if (seconds >= 1800) return 2;
  if (seconds >= 60) return 1;
  return 0;
};

/** Parses a "YYYY-MM-DD" key as a LOCAL date (new Date() would treat it as UTC and shift the day). */
const parseDateKey = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y || 1970, (m ?? 1) - 1, d ?? 1);
};

const isoDateOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * 12-week GitHub-style heatmap of daily study activity — columns are weeks
 * (Sun–Sat rows) ending today, future days in the current week render as
 * blanks. Colors are inline styles so no Tailwind class is needed per level.
 */
function StudyHeatmap({ days, formatValue }: { days: HeatmapDay[]; formatValue: (seconds: number) => string }) {
  const WEEKS = 12;

  /** Index of the hovered week column (null = none hovered). Drives both the
   *  column highlight and the floating tooltip — one shared hover state so a
   *  single `onMouseLeave` on the grid hides everything. */
  const [hoveredWeek, setHoveredWeek] = useState<number | null>(null);
  /** Tooltip position + content (only set while a cell is hovered). */
  const [tooltip, setTooltip] = useState<{ x: number; y: number; date: string; seconds: number } | null>(null);

  const handleCellEnter = (week: number, cell: { date: string; seconds: number }, e: React.MouseEvent<HTMLDivElement>) => {
    setHoveredWeek(week);
    const grid = e.currentTarget.closest('[data-heatmap-grid]') as HTMLElement | null;
    const rect = grid ? grid.getBoundingClientRect() : e.currentTarget.getBoundingClientRect();
    const cellRect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      // Anchor near the pointer (above the cell), relative to the grid so the
      // absolutely-positioned tooltip stays glued to the heatmap when scrolled.
      x: cellRect.left - rect.left + cellRect.width / 2,
      y: cellRect.top - rect.top,
      date: cell.date,
      seconds: cell.seconds,
    });
  };

  const handleCellLeave = () => {
    setHoveredWeek(null);
    setTooltip(null);
  };

  const handleGridLeave = () => {
    setHoveredWeek(null);
    setTooltip(null);
  };
  const byDate = new Map(days.map((d) => [d.date, d.active_seconds ?? 0]));

  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const firstSunday = new Date(end);
  firstSunday.setDate(firstSunday.getDate() - firstSunday.getDay() - (WEEKS - 1) * 7);

  const columns: Array<Array<{ date: string; seconds: number } | null>> = [];
  const monthLabels: string[] = [];
  let lastLabeledMonth = '';
  for (let w = 0; w < WEEKS; w++) {
    const col: Array<{ date: string; seconds: number } | null> = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(firstSunday);
      d.setDate(d.getDate() + w * 7 + i);
      if (d > end) {
        col.push(null);
      } else {
        const key = isoDateOf(d);
        col.push({ date: key, seconds: byDate.get(key) ?? 0 });
      }
    }
    // Label a column when its week opens a new month (GitHub-style). Compare
    // against the last LABELED month, not the previous column — consecutive
    // week-start Sundays often fall in the same month.
    const month = col[0] ? parseDateKey(col[0].date).toLocaleDateString(undefined, { month: 'short' }) : '';
    if (month && month !== lastLabeledMonth) {
      monthLabels.push(month);
      lastLabeledMonth = month;
    } else {
      monthLabels.push('');
    }
    columns.push(col);
  }

  const cells = columns.flat().filter((c): c is { date: string; seconds: number } => c !== null);
  const totalSeconds = cells.reduce((sum, c) => sum + c.seconds, 0);
  const activeDays = cells.filter((c) => c.seconds > 0).length;

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-max" role="img" aria-label="12-week study activity heatmap">
        {/* Weekday gutter — labels on Mon/Wed/Fri rows, spacer matches the month-label row height */}
        <div className="flex flex-col mr-1 w-7 shrink-0">
          <div className="h-4 mb-1" />
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
            <div key={d} className="h-3 mb-[3px] flex items-center text-[10px] leading-none text-gray-400">
              {i % 2 === 1 ? d : ''}
            </div>
          ))}
        </div>
        <div className="relative">
          <div className="flex gap-[3px] mb-1 h-4">
            {monthLabels.map((label, w) => (
              <div key={w} className="w-3 text-[10px] leading-4 text-gray-400 whitespace-nowrap">{label}</div>
            ))}
          </div>
          <div className="relative flex gap-[3px]" data-heatmap-grid onMouseLeave={handleGridLeave}>
            {/* Week-column highlight — a single absolutely-positioned band sits
                behind the hovered column (one element instead of 84 re-styled
                cells, so hovering repaints almost nothing). */}
            {hoveredWeek !== null && (
              <div
                aria-hidden
                className="absolute -top-[3px] -bottom-[3px] w-4 rounded-[3px] bg-primary/10 pointer-events-none"
                style={{ left: hoveredWeek * 15 - 2 }}
              />
            )}
            {columns.map((col, w) => (
              <div
                key={w}
                className={`relative flex flex-col gap-[3px] rounded-[3px] transition-colors ${
                  hoveredWeek === w ? 'bg-primary/10' : ''
                }`}
                onMouseEnter={(e) => {
                  // Only activate on the real cells (blanks shouldn't highlight).
                  if (col.some((c) => c !== null)) setHoveredWeek(w);
                }}
              >
                {col.map((cell, i) =>
                  cell === null ? (
                    <div key={i} className="w-3 h-3" />
                  ) : (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-[2px] cursor-pointer"
                      style={{ backgroundColor: HEATMAP_COLORS[heatmapLevelFor(cell.seconds)] }}
                      onMouseEnter={(e) => handleCellEnter(w, cell, e)}
                      onMouseLeave={handleCellLeave}
                    />
                  ),
                )}
              </div>
            ))}
            {/* Floating tooltip — replaces the native `title` so it can be
                styled, positioned above the hovered cell, and never lags. */}
            {tooltip && (
              <div
                role="tooltip"
                className="absolute z-20 pointer-events-none -translate-x-1/2 px-2.5 py-1.5 rounded-lg bg-gray-900 text-white text-xs whitespace-nowrap shadow-lg"
                style={{
                  left: tooltip.x,
                  top: tooltip.y - 8,
                  transform: 'translate(-50%, -100%)',
                }}
              >
                {formatDayLabel(tooltip.date)}:{' '}
                <span className="font-semibold">
                  {tooltip.seconds > 0 ? formatValue(tooltip.seconds) : 'No study activity'}
                </span>
                <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-gray-900" />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
        <p className="text-xs text-gray-500">
          Total: <span className="font-semibold text-gray-700">{formatValue(totalSeconds)}</span>
          <span className="mx-2 text-gray-300">•</span>
          Active days: <span className="font-semibold text-gray-700">{activeDays}/{cells.length}</span>
        </p>
        <div className="flex items-center gap-1 text-[10px] text-gray-400">
          Less
          {HEATMAP_COLORS.map((color) => (
            <span key={color} className="w-3 h-3 rounded-[2px] inline-block" style={{ backgroundColor: color }} />
          ))}
          More
        </div>
      </div>
    </div>
  );
}

const PerformancePage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'real_exams' ? 'real_exams' : 'overview';
  const [data, setData] = useState<PerformanceData | null>(null);
  const [trendsData, setTrendsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'real_exams' | 'complete_history' | 'courses' | 'topics' | 'cognitive' | 'insights' | 'trends' | 'study'>(initialTab);
  const [studyAnalytics, setStudyAnalytics] = useState<any>(null);
  const [studyPeriod, setStudyPeriod] = useState<StudyPeriod>('30d');
  const [studyAnalyticsLoading, setStudyAnalyticsLoading] = useState(true);
  // null = still loading; [] = loaded but no data (heatmap shows an empty note)
  const [heatmapData, setHeatmapData] = useState<HeatmapDay[] | null>(null);

  useEffect(() => {
    fetchPerformance();
    fetchTrends();
    fetchHeatmap();
  }, []);

  // Re-fetches whenever the selected study period changes (and on mount).
  useEffect(() => {
    fetchStudyAnalytics(studyPeriod);
  }, [studyPeriod]);

  const fetchPerformance = async () => {
    try {
      setLoading(true);
      const res = await apiClient.student.getPerformanceOverview();
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError('Failed to load performance data');
      }
    } catch (e) {
      console.error('Performance fetch error:', e);
      setError('Failed to load performance data');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudyAnalytics = async (period: StudyPeriod) => {
    try {
      setStudyAnalyticsLoading(true);
      const res = await apiClient.student.getStudyAnalytics(period);
      if (res.success && res.data) {
        setStudyAnalytics(res.data);
      }
    } catch (e) {
      console.error('Study analytics fetch error:', e);
    } finally {
      setStudyAnalyticsLoading(false);
    }
  };

  // The heatmap always spans the last 12 weeks — fetched once (90d is the
  // smallest period that covers it) and independent of the sparkline's
  // period selector so switching 7D/30D/90D never blanks the grid.
  const fetchHeatmap = async () => {
    try {
      const res = await apiClient.student.getStudyAnalytics('90d');
      if (res.success && Array.isArray(res.data?.daily)) {
        setHeatmapData(res.data.daily);
      } else {
        setHeatmapData([]);
      }
    } catch (e) {
      console.error('Study heatmap fetch error:', e);
      setHeatmapData([]);
    }
  };

  const fetchTrends = async () => {
    try {
      const res = await apiClient.student.getPerformanceTrends();
      if (res.success && res.data) {
        setTrendsData(res.data);
      }
    } catch (e) {
      console.error('Trends fetch error:', e);
    }
  };

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  };

  const getMasteryColor = (mastery: string) => {
    switch (mastery) {
      case 'mastery': return 'text-green-600 bg-green-100';
      case 'proficient': return 'text-blue-600 bg-blue-100';
      case 'developing': return 'text-yellow-600 bg-yellow-100';
      case 'emerging': return 'text-orange-600 bg-orange-100';
      case 'insufficient': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 80) return 'text-green-600';
    if (accuracy >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex justify-center items-center min-h-96">
          <Loader />
        </div>
      </StudentLayout>
    );
  }

  if (error) {
    return (
      <StudentLayout>
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Error</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={fetchPerformance}
              className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
            >
              Try Again
            </button>
          </div>
        </div>
      </StudentLayout>
    );
  }

  // Show study analytics or Real Exams even with no practice exam data
  if (!data || data.overview.total_attempts === 0) {
    if (activeTab === 'real_exams') {
      return (
        <StudentLayout>
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-1">My Performance</h1>
                <p className="text-gray-600 text-sm">Real Exam results and comprehensive question review</p>
              </div>
              <button
                onClick={() => setActiveTab('overview')}
                className="text-xs font-semibold px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 self-start sm:self-auto"
              >
                Practice Performance
              </button>
            </div>
            <RealExamPerformanceSection />
          </div>
        </StudentLayout>
      );
    }

    if (activeTab === 'complete_history') {
      return (
        <StudentLayout>
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-1">My Performance</h1>
                <p className="text-gray-600 text-sm">Complete history of all attempts — practice exams, quizzes, and Real Exams</p>
              </div>
              <button
                onClick={() => setActiveTab('overview')}
                className="text-xs font-semibold px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 self-start sm:self-auto"
              >
                Back to Overview
              </button>
            </div>
            <CompleteHistorySection />
          </div>
        </StudentLayout>
      );
    }

    return (
      <StudentLayout>
        <div className="max-w-4xl mx-auto px-4 py-8">
          {/* Study Activity section — always shown */}
          {studyAnalytics && studyAnalytics.summary && studyAnalytics.summary.total_sessions > 0 ? (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-6 border border-emerald-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
                  <BookOpen className="w-5 h-5 text-emerald-600" />
                  Active Study Time
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Total Active Time</div>
                    <div className="text-2xl font-bold text-emerald-700">{formatTime(studyAnalytics.summary.total_active_seconds)}</div>
                  </div>
                  <div className="bg-white rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Reading Sessions</div>
                    <div className="text-2xl font-bold text-emerald-700">{studyAnalytics.summary.total_sessions}</div>
                  </div>
                  <div className="bg-white rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Notes Completed</div>
                    <div className="text-2xl font-bold text-emerald-700">{studyAnalytics.summary.total_notes_completed}</div>
                  </div>
                  <div className="bg-white rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Avg Session</div>
                    <div className="text-2xl font-bold text-emerald-700">{formatTime(Math.round(studyAnalytics.summary.average_session_duration ?? 0))}</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm p-8 text-center">
              <BookOpen className="w-12 h-12 text-blue-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">No Performance Data Yet</h2>
              <p className="text-gray-600 mb-4">Take some exams or read short notes to see your analytics!</p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => router.push('/student/exam')}
                  className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
                >
                  Browse Exams
                </button>
                <button
                  onClick={() => setActiveTab('real_exams')}
                  className="px-6 py-2 border border-[#594fb6] text-[#594fb6] rounded-lg hover:bg-[#594fb6]/10 font-semibold"
                >
                  Real Exam Results
                </button>
                <button
                  onClick={() => setActiveTab('complete_history')}
                  className="px-6 py-2 border border-[#594fb6] text-[#594fb6] rounded-lg hover:bg-[#594fb6]/10 font-semibold"
                >
                  Complete History
                </button>
              </div>
            </div>
          )}
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Performance</h1>
          <p className="text-gray-600">Track your learning progress and identify areas for improvement</p>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600 text-sm">Overall Accuracy</span>
              <Target className="w-5 h-5 text-primary" />
            </div>
            <div className={`text-3xl font-bold ${getAccuracyColor(data.overview.overall_accuracy)}`}>
              {data.overview.overall_accuracy}%
            </div>
            <div className={`text-sm mt-1 ${getMasteryColor(data.overview.mastery)} px-2 py-0.5 rounded-full inline-block`}>
              {data.overview.mastery}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600 text-sm">Exams Taken</span>
              <Award className="w-5 h-5 text-yellow-500" />
            </div>
            <div className="text-3xl font-bold text-gray-900">{data.overview.total_attempts}</div>
            <div className="text-sm text-gray-500 mt-1">{data.overview.total_questions_attempted} questions</div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600 text-sm">Correct Answers</span>
              <TrendingUp className="w-5 h-5 text-green-500" />
            </div>
            <div className="text-3xl font-bold text-green-600">{data.overview.total_correct}</div>
            <div className="text-sm text-gray-500 mt-1">
              {data.overview.total_incorrect} incorrect
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-600 text-sm">Avg. Time/Question</span>
              <Clock className="w-5 h-5 text-blue-500" />
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {data.overview.average_time_per_question}s
            </div>
            <div className="text-sm text-gray-500 mt-1">
              Total: {formatTime(data.overview.total_study_time_seconds)}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm mb-6">
          {/* flex-wrap keeps all 7 tabs reachable on narrow viewports —
            without it the Insights tab fell into an invisible horizontal
            scroll area of the tab strip. */}
        <div className="flex flex-wrap border-b">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'complete_history', label: 'Complete History', icon: BookOpen },
              { id: 'real_exams', label: 'Real Exam Results', icon: Award },
              { id: 'courses', label: 'By Course', icon: BookOpen },
              { id: 'topics', label: 'By Topic', icon: Target },
              { id: 'cognitive', label: 'Cognitive', icon: Brain },
              { id: 'trends', label: 'Trends', icon: TrendingUp },
              { id: 'study', label: 'Study Time', icon: Activity },
              { id: 'insights', label: 'Insights', icon: AlertCircle },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
                {data.recent_activity.length > 0 ? (
                  <div className="space-y-3">
                    {data.recent_activity.map((activity, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <div className="font-medium text-gray-900">{activity.exam_title}</div>
                          <div className="text-sm text-gray-600">{activity.category} • {activity.date}</div>
                        </div>
                        <div className="text-right">
                          <div className={`text-lg font-bold ${getAccuracyColor((activity.correct / activity.total) * 100)}`}>
                            {activity.score}%
                          </div>
                          <div className="text-sm text-gray-600">
                            {activity.correct}/{activity.total}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No recent activity</p>
                )}
              </div>
            )}

            {/* Real Exam Results Tab */}
            {activeTab === 'real_exams' && (
              <RealExamPerformanceSection />
            )}

            {/* Complete History Tab */}
            {activeTab === 'complete_history' && (
              <CompleteHistorySection />
            )}

            {/* Study Time Tab */}
            {activeTab === 'study' && (
              <div className="space-y-6">
                {studyAnalytics ? (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-blue-50 rounded-xl p-4">
                        <div className="text-sm text-blue-800">Total Active Time</div>
                        <div className="text-2xl font-bold text-blue-900">{formatTime(studyAnalytics.summary.total_active_seconds)}</div>
                      </div>
                      <div className="bg-green-50 rounded-xl p-4">
                        <div className="text-sm text-green-800">Reading Sessions</div>
                        <div className="text-2xl font-bold text-green-900">{studyAnalytics.summary.total_sessions}</div>
                      </div>
                      <div className="bg-purple-50 rounded-xl p-4">
                        <div className="text-sm text-purple-800">Notes Completed</div>
                        <div className="text-2xl font-bold text-purple-900">{studyAnalytics.summary.total_notes_completed}</div>
                      </div>
                      <div className="bg-orange-50 rounded-xl p-4">
                        <div className="text-sm text-orange-800">Avg. Session</div>
                        <div className="text-2xl font-bold text-orange-900">{formatTime(Math.round(studyAnalytics.summary.average_session_duration))}</div>
                      </div>
                    </div>
                    {/* Daily trend sparkline */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Daily Trend — {STUDY_PERIOD_LABELS[studyPeriod]}</h3>
                        <div className="inline-flex rounded-lg border border-gray-200 overflow-hidden">
                          {STUDY_PERIODS.map((p) => (
                <button
                              key={p.value}
                              onClick={() => setStudyPeriod(p.value)}
                              className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                                studyPeriod === p.value
                                  ? 'bg-primary text-white'
                                  : 'bg-white text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      {studyAnalyticsLoading ? (
                        <div className="h-24 flex items-center justify-center">
                          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                      ) : (studyAnalytics.daily?.length ?? 0) > 0 ? (
                        <StudyTimeSparkline
                          days={studyAnalytics.daily}
                          formatValue={formatTime}
                        />
                      ) : (
                        <div className="h-24 flex items-center justify-center text-sm text-gray-500">
                          No study-time data for this period
                        </div>
                      )}
                      {/* Compact per-day reference list */}
                      {(studyAnalytics.daily?.length ?? 0) > 0 && !studyAnalyticsLoading && (
                        <div className="mt-6 max-h-56 overflow-y-auto space-y-2">
                          {studyAnalytics.daily.map((day: StudyDay, idx: number) => (
                            <div key={idx} className="flex items-center gap-4">
                              <div className="w-24 text-sm text-gray-600">{formatDayLabel(day.date)}</div>
                              <div className="flex-1 flex items-center gap-3">
                                <div className="flex-1 bg-gray-200 rounded-full h-2">
                                  <div
                                    className="h-2 rounded-full bg-blue-500"
                                    style={{ width: `${Math.min(((day.active_seconds ?? 0) / Math.max(1, ...studyAnalytics.daily.map((d: StudyDay) => d.active_seconds ?? 0))) * 100, 100)}%` }}
                                  />
                                </div>
                                <div className="w-20 text-right text-sm font-medium">{formatTime(day.active_seconds ?? 0)}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 12-week study activity heatmap */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Study Activity (Last 12 Weeks)</h3>
                      {heatmapData === null ? (
                        <div className="h-28 flex items-center justify-center">
                          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                      ) : heatmapData.length > 0 ? (
                        <StudyHeatmap days={heatmapData} formatValue={formatTime} />
                      ) : (
                        <div className="h-28 flex items-center justify-center text-sm text-gray-500">
                          No study activity recorded in the last 12 weeks
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8">
                    <Loader />
                    <p className="mt-4 text-gray-600">Loading study analytics...</p>
                  </div>
                )}
              </div>
            )}

            {/* Courses Tab */}
            {activeTab === 'courses' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance by Course</h3>
                <div className="space-y-3">
                  {Object.entries(data.by_course)
                    .sort(([, a], [, b]) => b.accuracy - a.accuracy)
                    .map(([course, stats]) => (
                      <div key={course} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-gray-900">{course}</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs ${getMasteryColor(stats.mastery)}`}>
                            {stats.mastery}
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex-1">
                            <div className="flex justify-between text-sm text-gray-600 mb-1">
                              <span>Accuracy</span>
                              <span>{stats.accuracy}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${
                                  stats.accuracy >= 80 ? 'bg-green-500' :
                                  stats.accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${stats.accuracy}%` }}
                              />
                            </div>
                          </div>
                          <div className="text-sm text-gray-600">
                            {stats.correct}/{stats.total}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Topics Tab */}
            {activeTab === 'topics' && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance by Topic</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {data.by_topic
                    .sort((a, b) => a.accuracy - b.accuracy)
                    .slice(0, 30)
                    .map((topic, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{topic.topic}</div>
                          <div className="text-sm text-gray-600">{topic.course}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-24 bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                topic.accuracy >= 80 ? 'bg-green-500' :
                                topic.accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${topic.accuracy}%` }}
                            />
                          </div>
                          <span className={`text-sm font-medium w-12 text-right ${getAccuracyColor(topic.accuracy)}`}>
                            {topic.accuracy}%
                          </span>
                          <span className={`px-2 py-0.5 rounded text-xs ${getMasteryColor(topic.mastery)}`}>
                            {topic.mastery}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Cognitive Tab */}
            {activeTab === 'cognitive' && (
              <div className="grid md:grid-cols-2 gap-6">
                {/* Bloom Levels */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Cognitive Levels (Bloom's)</h3>
                  <div className="space-y-3">
                    {Object.entries(data.by_bloom_level)
                      .filter(([level]) => level !== 'Unknown' && level !== 'Unspecified')
                      .sort(([, a], [, b]) => b.accuracy - a.accuracy)
                      .map(([level, stats]) => (
                        <div key={level} className="p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-gray-900">{level}</span>
                            <span className={`font-bold ${getAccuracyColor(stats.accuracy)}`}>
                              {stats.accuracy}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                stats.accuracy >= 80 ? 'bg-green-500' :
                                stats.accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${stats.accuracy}%` }}
                            />
                          </div>
                          <div className="text-sm text-gray-600 mt-1">
                            {stats.correct}/{stats.total} correct
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Difficulty */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance by Difficulty</h3>
                  <div className="space-y-3">
                    {Object.entries(data.by_difficulty)
                      .filter(([level]) => level !== 'Unknown' && level !== 'Unspecified')
                      .map(([level, stats]) => (
                        <div key={level} className="p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-gray-900">{level}</span>
                            <span className={`font-bold ${getAccuracyColor(stats.accuracy)}`}>
                              {stats.accuracy}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                stats.accuracy >= 80 ? 'bg-green-500' :
                                stats.accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${stats.accuracy}%` }}
                            />
                          </div>
                          <div className="text-sm text-gray-600 mt-1">
                            {stats.correct}/{stats.total} correct
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* Trends Tab */}
            {activeTab === 'trends' && (
              <div className="space-y-6">
                {trendsData ? (
                  <>
                    {/* Summary Card */}
                    <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-bold mb-2">Performance Trend</h3>
                          <p className="text-blue-100">
                            {trendsData.summary?.improving 
                              ? '📈 You\'re improving!' 
                              : '📊 Keep practicing to improve!'}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-3xl font-bold">
                            {trendsData.summary?.overall_change > 0 ? '+' : ''}
                            {trendsData.summary?.overall_change}%
                          </div>
                          <div className="text-blue-100 text-sm">Overall Change</div>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-4">
                        <div className="bg-white/10 rounded-lg p-3">
                          <div className="text-2xl font-bold">{trendsData.summary?.total_months || 0}</div>
                          <div className="text-blue-100 text-sm">Months Active</div>
                        </div>
                        <div className="bg-white/10 rounded-lg p-3">
                          <div className="text-2xl font-bold">{trendsData.summary?.current_streak || 0}</div>
                          <div className="text-blue-100 text-sm">Month Streak</div>
                        </div>
                        <div className="bg-white/10 rounded-lg p-3">
                          <div className="text-2xl font-bold">{trendsData.weekly_trends?.length || 0}</div>
                          <div className="text-blue-100 text-sm">Weeks Tracked</div>
                        </div>
                      </div>
                    </div>

                    {/* Monthly Trend Chart (Simplified) */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Accuracy</h3>
                      <div className="space-y-2">
                        {trendsData.trends?.map((trend: any, idx: number) => (
                          <div key={idx} className="flex items-center gap-4">
                            <div className="w-20 text-sm text-gray-600">{trend.month_label}</div>
                            <div className="flex-1 bg-gray-200 rounded-full h-4">
                              <div
                                className={`h-4 rounded-full transition-all duration-500 ${
                                  trend.accuracy >= 80 ? 'bg-green-500' :
                                  trend.accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(trend.accuracy, 100)}%` }}
                              />
                            </div>
                            <div className="w-16 text-right font-medium">
                              {trend.accuracy}%
                            </div>
                            <div className="w-20 text-right text-sm text-gray-500">
                              {trend.total_attempts} exams
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Weekly Trends */}
                    {trendsData.weekly_trends && trendsData.weekly_trends.length > 0 && (
                      <div className="bg-gray-50 rounded-xl p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Weekly Activity</h3>
                        <div className="grid grid-cols-4 gap-4">
                          {trendsData.weekly_trends.map((week: any, idx: number) => (
                            <div key={idx} className="text-center p-3 bg-white rounded-lg">
                              <div className="text-sm text-gray-600 mb-1">{week.week}</div>
                              <div className="text-2xl font-bold text-gray-900">{week.accuracy}%</div>
                              <div className="text-xs text-gray-500">{week.total_attempts} exams</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Subject Trends */}
                    {trendsData.subject_trends && Object.keys(trendsData.subject_trends).length > 0 && (
                      <div className="bg-gray-50 rounded-xl p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Subject Trends (Last 3 Months)</h3>
                        <div className="space-y-3">
                          {Object.entries(trendsData.subject_trends)
                            .sort(([, a]: [string, any], [, b]: [string, any]) => b.accuracy - a.accuracy)
                            .map(([subject, data]: [string, any]) => (
                              <div key={subject} className="flex items-center justify-between p-3 bg-white rounded-lg">
                                <div className="font-medium text-gray-900">{subject}</div>
                                <div className="flex items-center gap-3">
                                  <div className="w-32 bg-gray-200 rounded-full h-2">
                                    <div
                                      className={`h-2 rounded-full ${
                                        data.accuracy >= 80 ? 'bg-green-500' :
                                        data.accuracy >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                                      }`}
                                      style={{ width: `${data.accuracy}%` }}
                                    />
                <button
                  onClick={() => setActiveTab('complete_history')}
                  className="px-6 py-2 border border-[#594fb6] text-[#594fb6] rounded-lg hover:bg-[#594fb6]/10 font-semibold"
                >
                  Complete History
                </button>
              </div>
                                  <span className="text-sm font-medium w-12 text-right">{data.accuracy}%</span>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-8">
                    <Loader />
                    <p className="mt-4 text-gray-600">Loading trends data...</p>
                  </div>
                )}
              </div>
            )}

            {/* Insights Tab */}
            {activeTab === 'insights' && (
              <div className="space-y-6">
                {/* Recommendations */}
                {data.recommendations.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Study Recommendations</h3>
                    <div className="space-y-3">
                      {data.recommendations.map((rec, idx) => (
                        <div 
                          key={idx}
                          className={`p-4 rounded-lg border-l-4 ${
                            rec.priority === 'high' ? 'border-red-500 bg-red-50' :
                            rec.priority === 'medium' ? 'border-yellow-500 bg-yellow-50' :
                            'border-blue-500 bg-blue-50'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <AlertCircle className={`w-5 h-5 mt-0.5 ${
                              rec.priority === 'high' ? 'text-red-500' :
                              rec.priority === 'medium' ? 'text-yellow-500' : 'text-blue-500'
                            }`} />
                            <div>
                              <p className="text-gray-800">{rec.message}</p>
                              <p className="text-sm text-gray-600 mt-1">
                                Current: {rec.metric}% • Target: 70%
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Strong & Weak Areas */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-green-600 mb-4">💪 Strong Areas</h3>
                    {data.insights.strong_courses.length > 0 ? (
                      <div className="space-y-2">
                        {data.insights.strong_courses.map((course, idx) => (
                          <div key={idx} className="p-3 bg-green-50 rounded-lg">
                            <div className="font-medium text-green-800">{course.course_name || 'Course'}</div>
                            <div className="text-sm text-green-600">{course.accuracy}% accuracy</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500">Keep practicing to build strong areas!</p>
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-orange-600 mb-4">📚 Areas to Improve</h3>
                    {data.insights.weak_courses.length > 0 ? (
                      <div className="space-y-2">
                        {data.insights.weak_courses.map((course, idx) => (
                          <div key={idx} className="p-3 bg-orange-50 rounded-lg">
                            <div className="font-medium text-orange-800">{course.course_name || 'Course'}</div>
                            <div className="text-sm text-orange-600">{course.accuracy}% accuracy</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500">Great job! No weak areas detected.</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
};

export default PerformancePage;
