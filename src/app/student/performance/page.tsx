"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BookOpen, Clock, Award, AlertCircle, RefreshCw, Target, TrendingUp
} from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import RealExamPerformanceSection from '@apps/exams/components/RealExamPerformanceSection';
import CompleteHistorySection from '@apps/exams/components/CompleteHistorySection';
import {
  PERFORMANCE_TABS, CARD, masteryPill, accuracyText, accuracyBar, formatTime,
  AccuracyRing, PanelHeading, EmptyNote, ProgressBar, AccuracyRow,
  type PerformanceData, type PerformanceTabId, type StudyPeriod
} from './performanceParts';
import StudyPanel from './StudyPanel';
import { TrendsPanel, InsightsPanel } from './TrendsInsightsPanel';

interface HeatmapDay { date: string; active_seconds: number }

const PerformancePage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'real_exams' ? 'real_exams' : 'overview';
  const [data, setData] = useState<PerformanceData | null>(null);
  const [trendsData, setTrendsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PerformanceTabId>(initialTab);
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = PERFORMANCE_TABS.length - 1;
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next === null) return;
    event.preventDefault();
    setActiveTab(PERFORMANCE_TABS[next].id);
    tabRefs.current[next]?.focus();
  };
  const [studyAnalytics, setStudyAnalytics] = useState<any>(null);
  const [studyPeriod, setStudyPeriod] = useState<StudyPeriod>('30d');
  const [studyAnalyticsLoading, setStudyAnalyticsLoading] = useState(true);
  const [heatmapData, setHeatmapData] = useState<HeatmapDay[] | null>(null);

  useEffect(() => { fetchPerformance(); fetchTrends(); fetchHeatmap(); }, []);
  useEffect(() => { fetchStudyAnalytics(studyPeriod); }, [studyPeriod]);

  const fetchPerformance = async () => {
    try {
      setLoading(true);
      const res = await apiClient.student.getPerformanceOverview();
      if (res.success && res.data) setData(res.data);
      else setError('Failed to load performance data');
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
      if (res.success && res.data) setStudyAnalytics(res.data);
    } catch (e) {
      console.error('Study analytics fetch error:', e);
    } finally {
      setStudyAnalyticsLoading(false);
    }
  };

  // The heatmap always spans the last 12 weeks — fetched once with the 90d period.
  const fetchHeatmap = async () => {
    try {
      const res = await apiClient.student.getStudyAnalytics('90d');
      setHeatmapData(res.success && Array.isArray(res.data?.daily) ? res.data.daily : []);
    } catch (e) {
      console.error('Study heatmap fetch error:', e);
      setHeatmapData([]);
    }
  };

  const fetchTrends = async () => {
    try {
      const res = await apiClient.student.getPerformanceTrends();
      if (res.success && res.data) setTrendsData(res.data);
    } catch (e) {
      console.error('Trends fetch error:', e);
    }
  };

  if (loading) {
    return <StudentLayout><div className="flex justify-center items-center min-h-96"><Loader /></div></StudentLayout>;
  }

  if (error) {
    return (
      <StudentLayout>
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className={`${CARD} p-8 text-center`}>
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <AlertCircle className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="font-display text-2xl font-bold text-ink mb-2">Error</h2>
            <p className="text-ink-soft mb-5">{error}</p>
            <button onClick={fetchPerformance} className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary-dark transition">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try Again
            </button>
          </div>
        </div>
      </StudentLayout>
    );
  }

  const defaultPerformanceData: PerformanceData = {
    overview: {
      total_attempts: 0, total_questions_attempted: 0, total_correct: 0, total_incorrect: 0,
      overall_accuracy: 0, average_time_per_question: 0, total_study_time_seconds: 0, mastery: 'Beginner',
    },
    by_course: {}, by_topic: [], by_bloom_level: {}, by_difficulty: {},
    insights: { weak_courses: [], strong_courses: [], weak_topics: [], strong_topics: [] },
    recent_activity: [], recommendations: [],
  };

  const perfData: PerformanceData = data || defaultPerformanceData;
  const overviewStats = perfData.overview;
  const sortedCourses = Object.entries(perfData.by_course).sort(([, a], [, b]) => b.accuracy - a.accuracy);
  const sortedTopics = [...perfData.by_topic].sort((a, b) => a.accuracy - b.accuracy).slice(0, 30);
  const bloomEntries = Object.entries(perfData.by_bloom_level)
    .filter(([level]) => level !== 'Unknown' && level !== 'Unspecified')
    .sort(([, a], [, b]) => b.accuracy - a.accuracy);
  const difficultyEntries = Object.entries(perfData.by_difficulty)
    .filter(([level]) => level !== 'Unknown' && level !== 'Unspecified');

  const statCards = [
    {
      label: 'Overall Accuracy',
      value: `${overviewStats.overall_accuracy}%`,
      hint: <span className={`inline-flex mt-1 items-center rounded-full border px-2 py-0.5 text-xs font-semibold capitalize ${masteryPill(overviewStats.mastery)}`}>{overviewStats.mastery}</span>,
      icon: Target, iconTone: 'bg-primary/10 text-primary', valueTone: accuracyText(overviewStats.overall_accuracy),
    },
    {
      label: 'Exams Taken',
      value: String(overviewStats.total_attempts),
      hint: <span className="text-sm text-ink-soft">{overviewStats.total_questions_attempted} questions</span>,
      icon: Award, iconTone: 'bg-gold/15 text-gold-deep', valueTone: 'text-ink',
    },
    {
      label: 'Correct Answers',
      value: String(overviewStats.total_correct),
      hint: <span className="text-sm text-ink-soft">{overviewStats.total_incorrect} incorrect</span>,
      icon: TrendingUp, iconTone: 'bg-emerald-50 text-emerald-600', valueTone: 'text-emerald-600',
    },
    {
      label: 'Avg. Time / Question',
      value: `${overviewStats.average_time_per_question}s`,
      hint: <span className="text-sm text-ink-soft">Total: {formatTime(overviewStats.total_study_time_seconds)}</span>,
      icon: Clock, iconTone: 'bg-primary/10 text-primary', valueTone: 'text-ink',
    },
  ];

  return (
    <StudentLayout>
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <header className="relative mb-7 overflow-hidden rounded-[1.75rem] bg-ink px-6 py-7 text-white sm:px-9 sm:py-9">
          <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-primary/50 blur-3xl" />
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-gold via-gold/40 to-transparent" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                <span className="h-px w-7 bg-gold" aria-hidden="true" />
                Performance
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold leading-[1.08] tracking-[-0.02em] sm:text-4xl">My Performance</h1>
              <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">Track your learning progress and identify areas for improvement</p>
              <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white/85">
                  <Award className="h-3.5 w-3.5 text-gold" aria-hidden="true" />{overviewStats.mastery}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white/85">
                  <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />{formatTime(overviewStats.total_study_time_seconds)} studied
                </span>
              </div>
            </div>
            <AccuracyRing value={overviewStats.overall_accuracy} />
          </div>
        </header>

        {/* Overview Cards */}
        <div className="grid grid-cols-2 gap-4 mb-7 lg:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label} className={`${CARD} p-5 sm:p-6 transition-colors duration-200 hover:border-primary/30`}>
              <div className="mb-3 flex items-start justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-soft sm:text-sm sm:normal-case sm:tracking-normal">{card.label}</span>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconTone}`}>
                  <card.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
              </div>
              <div className={`font-display text-3xl font-bold leading-none tracking-[-0.02em] ${card.valueTone}`}>{card.value}</div>
              <div className="mt-2">{card.hint}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className={`${CARD} overflow-hidden mb-6`}>
          <div className="flex flex-wrap gap-1 border-b border-line bg-mist/60 p-2" role="tablist" aria-label="Performance sections">
            {PERFORMANCE_TABS.map((tab, index) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => { tabRefs.current[index] = el; }}
                  type="button"
                  role="tab"
                  id={`performance-tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={selected ? `performance-panel-${tab.id}` : undefined}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                    selected ? 'bg-primary text-white shadow-sm' : 'text-ink-soft hover:bg-white hover:text-ink'
                  }`}
                >
                  <tab.icon className="w-4 h-4" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-7" role="tabpanel" id={`performance-panel-${activeTab}`} aria-labelledby={`performance-tab-${activeTab}`} tabIndex={0}>
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              !data || overviewStats.total_attempts === 0 ? (
                <div className="rounded-2xl border border-dashed border-primary/30 bg-mist/70 p-8 sm:p-10 text-center">
                  <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <BookOpen className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-2xl font-bold text-ink mb-2">No Practice Exam Data Yet</h2>
                  <p className="text-ink-soft mb-6 max-w-md mx-auto">Take practice exams or check your Real Exam performance to see your detailed analytics!</p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <button onClick={() => router.push('/student/exam')} className="px-6 py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary-dark transition shadow-sm">
                      Browse Practice Exams
                    </button>
                    <button onClick={() => setActiveTab('real_exams')} className="px-6 py-2.5 border border-primary text-primary rounded-xl hover:bg-primary/5 font-semibold transition">
                      Real Exam Results
                    </button>
                    <button onClick={() => setActiveTab('complete_history')} className="px-6 py-2.5 border border-primary text-primary rounded-xl hover:bg-primary/5 font-semibold transition">
                      Complete History
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <PanelHeading title="Recent Activity" hint={`${perfData.recent_activity.length} recent attempt${perfData.recent_activity.length === 1 ? '' : 's'}`} />
                  {perfData.recent_activity.length > 0 ? (
                    <div className="space-y-3">
                      {perfData.recent_activity.map((activity, idx) => {
                        const pct = activity.total > 0 ? (activity.correct / activity.total) * 100 : 0;
                        const tone = pct >= 80
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : pct >= 60
                            ? 'border-gold/30 bg-gold/10 text-gold-deep'
                            : 'border-rose-200 bg-rose-50 text-rose-700';
                        return (
                          <div key={idx} className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white p-4 transition-colors hover:border-primary/30">
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-ink">{activity.exam_title}</div>
                              <div className="mt-0.5 truncate text-sm text-ink-soft">
                                {activity.category} <span className="text-line">•</span> {activity.date}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-4">
                              <div className="hidden text-right sm:block">
                                <div className="text-sm text-ink-soft">Correct</div>
                                <div className="text-sm font-semibold text-ink">{activity.correct}/{activity.total}</div>
                              </div>
                              <div className={`flex h-12 min-w-16 items-center justify-center rounded-xl border px-2 font-display text-lg font-bold ${tone}`}>
                                {activity.score}%
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyNote>No recent activity.</EmptyNote>
                  )}
                </div>
              )
            )}

            {activeTab === 'real_exams' && <RealExamPerformanceSection />}
            {activeTab === 'complete_history' && <CompleteHistorySection />}

            {activeTab === 'study' && (
              <StudyPanel
                studyAnalytics={studyAnalytics}
                studyPeriod={studyPeriod}
                setStudyPeriod={setStudyPeriod}
                studyAnalyticsLoading={studyAnalyticsLoading}
                heatmapData={heatmapData}
              />
            )}

            {/* Courses Tab */}
            {activeTab === 'courses' && (
              <div>
                <PanelHeading title="Performance by Course" hint={sortedCourses.length > 0 ? 'Sorted by accuracy' : undefined} />
                {sortedCourses.length > 0 ? (
                  <div className="space-y-3">
                    {sortedCourses.map(([course, stats]) => (
                      <div key={course} className="rounded-xl border border-line bg-white p-4 transition-colors hover:border-primary/30 sm:p-5">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-ink">{course}</span>
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${masteryPill(stats.mastery)}`}>{stats.mastery}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex-1">
                            <div className="mb-1.5 flex justify-between text-xs text-ink-soft">
                              <span>Accuracy</span>
                              <span className={`font-semibold ${accuracyText(stats.accuracy)}`}>{stats.accuracy}%</span>
                            </div>
                            <ProgressBar value={stats.accuracy} />
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="text-sm font-semibold text-ink">{stats.correct}/{stats.total}</div>
                            {typeof stats.avg_time_seconds === 'number' && (
                              <div className="text-xs text-ink-soft">{formatTime(Math.round(stats.avg_time_seconds))} avg</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyNote>No course data yet. Take a practice exam to see your course breakdown.</EmptyNote>
                )}
              </div>
            )}

            {/* Topics Tab */}
            {activeTab === 'topics' && (
              <div>
                <PanelHeading title="Performance by Topic" hint={sortedTopics.length > 0 ? 'Lowest accuracy first' : undefined} />
                {sortedTopics.length > 0 ? (
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {sortedTopics.map((topic, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-3.5 transition-colors hover:border-primary/30">
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-ink">{topic.topic}</div>
                          <div className="truncate text-sm text-ink-soft">{topic.course}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="w-24 bg-mist border border-line/60 rounded-full h-2">
                            <div className={`h-full rounded-full ${accuracyBar(topic.accuracy)}`} style={{ width: `${topic.accuracy}%` }} />
                          </div>
                          <span className={`w-12 text-right text-sm font-semibold ${accuracyText(topic.accuracy)}`}>{topic.accuracy}%</span>
                          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold capitalize ${masteryPill(topic.mastery)}`}>{topic.mastery}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyNote>No topic data yet. Take a practice exam to see your topic breakdown.</EmptyNote>
                )}
              </div>
            )}

            {/* Cognitive Tab */}
            {activeTab === 'cognitive' && (
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <PanelHeading title="Cognitive Levels (Bloom's)" />
                  {bloomEntries.length > 0 ? (
                    <div className="space-y-3">
                      {bloomEntries.map(([level, stats]) => (
                        <div key={level} className="rounded-xl border border-line bg-white p-4">
                          <AccuracyRow label={level} accuracy={stats.accuracy} detail={`${stats.correct}/${stats.total} correct`} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyNote>No cognitive level data yet.</EmptyNote>
                  )}
                </div>
                <div>
                  <PanelHeading title="Performance by Difficulty" />
                  {difficultyEntries.length > 0 ? (
                    <div className="space-y-3">
                      {difficultyEntries.map(([level, stats]) => (
                        <div key={level} className="rounded-xl border border-line bg-white p-4">
                          <AccuracyRow label={level.charAt(0).toUpperCase() + level.slice(1)} accuracy={stats.accuracy} detail={`${stats.correct}/${stats.total} correct`} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyNote>No difficulty data yet.</EmptyNote>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'trends' && <TrendsPanel trendsData={trendsData} />}
            {activeTab === 'insights' && <InsightsPanel perfData={perfData} setActiveTab={setActiveTab} />}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
};

export default function PerformanceRoute() {
  return (
    <React.Suspense fallback={null}>
      <PerformancePage />
    </React.Suspense>
  );
}
