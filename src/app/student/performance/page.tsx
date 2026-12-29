"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import RealExamPerformanceSection from '@apps/exams/components/RealExamPerformanceSection';
import CompleteHistorySection from '@apps/exams/components/CompleteHistorySection';
import {
  answerSplit, courseExtremes, performanceHeadline, performanceSubline, masteryLabel,
} from '@shared/lib/performanceSummary';
import {
  PERFORMANCE_TABS, LEDGER, LEDGER_ROW, accuracyText, formatTime, formatCount,
  PanelHeading, EmptyNote, ProgressBar, AccuracyRow, MasteryTag,
  type PerformanceData, type PerformanceTabId, type StudyPeriod
} from './performanceParts';
import StudyPanel from './StudyPanel';
import { TrendsPanel, InsightsPanel } from './TrendsInsightsPanel';

interface HeatmapDay { date: string; active_seconds: number }

const PerformancePage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const initialTab: PerformanceTabId = PERFORMANCE_TABS.some((tab) => tab.id === requestedTab)
    ? requestedTab as PerformanceTabId
    : 'overview';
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
  const studyRequestId = React.useRef(0);
  const [studyAnalyticsError, setStudyAnalyticsError] = useState<string | null>(null);
  const [heatmapData, setHeatmapData] = useState<HeatmapDay[] | null>(null);
  const [heatmapError, setHeatmapError] = useState<string | null>(null);
  const [trendsError, setTrendsError] = useState<string | null>(null);

  useEffect(() => { fetchPerformance(); fetchTrends(); fetchHeatmap(); }, []);
  useEffect(() => { fetchStudyAnalytics(studyPeriod); }, [studyPeriod]);

  const fetchPerformance = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.student.getPerformanceOverview();
      if (res.success && res.data) setData(res.data);
      else setError('Your results could not be loaded.');
    } catch (e) {
      console.error('Performance fetch error:', e);
      setError('Your results could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudyAnalytics = async (period: StudyPeriod) => {
    const requestId = ++studyRequestId.current;
    try {
      setStudyAnalyticsLoading(true);
      setStudyAnalyticsError(null);
      const res = await apiClient.student.getStudyAnalytics(period);
      if (requestId !== studyRequestId.current) return;
      if (res.success && res.data) {
        setStudyAnalytics(res.data);
      } else {
        setStudyAnalyticsError('Study activity could not be loaded. Please try again.');
      }
    } catch (e) {
      if (requestId !== studyRequestId.current) return;
      console.error('Study analytics fetch error:', e);
      setStudyAnalyticsError('Study activity could not be loaded. Check your connection and try again.');
    } finally {
      if (requestId === studyRequestId.current) setStudyAnalyticsLoading(false);
    }
  };

  // The heatmap always spans the last 12 weeks — fetched once with the 90d period.
  const fetchHeatmap = async () => {
    try {
      const res = await apiClient.student.getStudyAnalytics('90d');
      if (res.success && Array.isArray(res.data?.daily)) {
        setHeatmapData(res.data.daily);
        setHeatmapError(null);
      } else {
        setHeatmapData(null);
        setHeatmapError('Your activity heatmap could not be loaded.');
      }
    } catch (e) {
      console.error('Study heatmap fetch error:', e);
      setHeatmapData(null);
      setHeatmapError('Your activity heatmap could not be loaded. Check your connection and try again.');
    }
  };

  const fetchTrends = async () => {
    try {
      const res = await apiClient.student.getPerformanceTrends();
      if (res.success && res.data) {
        setTrendsData(res.data);
        setTrendsError(null);
      } else {
        setTrendsError('Performance trends could not be loaded. Please try again.');
      }
    } catch (e) {
      console.error('Trends fetch error:', e);
      setTrendsError('Performance trends could not be loaded. Check your connection and try again.');
    }
  };

  if (loading) {
    return <StudentLayout><div className="flex min-h-96 items-center justify-center bg-mist"><Loader /></div></StudentLayout>;
  }

  if (error) {
    return (
      <StudentLayout>
        <div className="min-h-[60vh] bg-mist px-4 py-12">
          <div className="mx-auto max-w-xl border border-line border-l-4 border-l-rose-500 bg-white p-6 sm:p-8" role="alert">
            <p className="flex items-center gap-2 text-sm font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4" aria-hidden="true" /> {error}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">Check your connection, then try again.</p>
            <button
              onClick={fetchPerformance}
              className="mt-5 inline-flex items-center gap-2 bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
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
  const hasAttempts = Boolean(data) && overviewStats.total_attempts > 0;
  const split = answerSplit(overviewStats);
  const { strongest, weakest } = courseExtremes(perfData.by_course);
  const sortedCourses = Object.entries(perfData.by_course).sort(([, a], [, b]) => b.accuracy - a.accuracy);
  const sortedTopics = [...perfData.by_topic].sort((a, b) => a.accuracy - b.accuracy).slice(0, 30);
  const bloomEntries = Object.entries(perfData.by_bloom_level)
    .filter(([level]) => level !== 'Unknown' && level !== 'Unspecified')
    .sort(([, a], [, b]) => b.accuracy - a.accuracy);
  const difficultyEntries = Object.entries(perfData.by_difficulty)
    .filter(([level]) => level !== 'Unknown' && level !== 'Unspecified');

  const stageFigures: Array<{ label: string; value: React.ReactNode }> = [
    { label: 'Practice exams taken', value: formatCount(overviewStats.total_attempts) },
    { label: 'Time per question', value: <>{overviewStats.average_time_per_question}<span className="ml-0.5 text-lg font-semibold text-white/60">s</span></> },
    { label: 'Time in exams', value: formatTime(overviewStats.total_study_time_seconds) },
  ];

  return (
    <StudentLayout>
      <div className="min-h-screen bg-mist pb-16">
        {/* Stage: the student's standing, in the same ink-and-gold look as the Quiz Hub and Blueprint pages. */}
        <section className="relative overflow-hidden bg-ink text-white" aria-labelledby="performance-headline">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-1 bg-gold" />
          <div className={`relative mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8 lg:pt-14 ${strongest ? 'pb-24 lg:pb-28' : 'pb-12 lg:pb-16'}`}>
            <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-end">
              <div>
                <p className="text-sm font-medium text-white/60">My performance</p>
                <h1
                  id="performance-headline"
                  className="font-display mt-3 max-w-2xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl"
                  data-testid="performance-headline"
                >
                  {performanceHeadline(hasAttempts ? overviewStats : null)}
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-white/75">
                  {performanceSubline(hasAttempts ? overviewStats : null)}
                  {hasAttempts && <> Overall level: <span className="font-semibold text-white">{masteryLabel(overviewStats.mastery)}</span>.</>}
                </p>

                {hasAttempts && overviewStats.total_questions_attempted > 0 && (
                  <figure className="mt-8 max-w-xl" data-testid="answer-split">
                    <div
                      className="flex h-2.5 w-full overflow-hidden bg-white/10"
                      role="img"
                      aria-label={`${formatCount(overviewStats.total_correct)} correct, ${formatCount(overviewStats.total_incorrect)} wrong${split.blankCount ? `, ${formatCount(split.blankCount)} left blank` : ''}`}
                    >
                      <span className="h-full bg-gold" style={{ width: `${split.correct}%` }} />
                      <span className="h-full bg-white/45" style={{ width: `${split.incorrect}%` }} />
                    </div>
                    <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/70">
                      <span className="inline-flex items-center gap-2">
                        <span aria-hidden="true" className="h-2.5 w-2.5 bg-gold" />
                        <span className="tabular-nums font-semibold text-white">{formatCount(overviewStats.total_correct)}</span> correct
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span aria-hidden="true" className="h-2.5 w-2.5 bg-white/45" />
                        <span className="tabular-nums font-semibold text-white">{formatCount(overviewStats.total_incorrect)}</span> wrong
                      </span>
                      {split.blankCount > 0 && (
                        <span className="inline-flex items-center gap-2">
                          <span aria-hidden="true" className="h-2.5 w-2.5 border border-white/30" />
                          <span className="tabular-nums font-semibold text-white">{formatCount(split.blankCount)}</span> left blank
                        </span>
                      )}
                    </figcaption>
                  </figure>
                )}
              </div>

              <dl className="grid grid-cols-3 border-t border-white/15 lg:grid-cols-1 lg:border-l lg:border-t-0" data-testid="performance-stats">
                {stageFigures.map((figure) => (
                  <div key={figure.label} className="border-r border-white/15 px-3 py-4 last:border-r-0 sm:px-5 lg:border-b lg:border-r-0 lg:px-6 lg:last:border-b-0">
                    <dt className="text-xs leading-snug text-white/60">{figure.label}</dt>
                    <dd className="font-display mt-1 text-2xl font-bold tabular-nums sm:text-3xl">{figure.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* Best and weakest course, lifted onto the stage's edge. */}
        {strongest && (
          <section aria-label="Your strongest and weakest course" className="relative z-10 mx-auto -mt-14 max-w-6xl px-4 sm:px-6 lg:px-8">
            <div
              className={`grid grid-cols-1 border border-line bg-white shadow-[0_18px_40px_-24px_rgba(33,28,70,0.45)] ${weakest ? 'sm:grid-cols-2' : ''}`}
              data-testid="course-extremes"
            >
              <CourseCallout title="Your strongest course" name={strongest.name} stats={strongest.stats} />
              {weakest && (
                <CourseCallout
                  title="Needs the most work"
                  name={weakest.name}
                  stats={weakest.stats}
                  className="border-t border-line sm:border-l sm:border-t-0"
                  action={{ label: 'See topics', onClick: () => setActiveTab('topics') }}
                />
              )}
            </div>
          </section>
        )}

        <div className="mx-auto mt-10 max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Tabs: underlined like the Quiz Hub's leaderboard periods; they scroll sideways on phones. */}
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div className="flex min-w-max gap-6 border-b border-line" role="tablist" aria-label="Performance sections">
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
                    className={`-mb-px whitespace-nowrap border-b-2 pb-3 pt-1 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      selected ? 'border-gold text-ink' : 'border-transparent text-ink-soft hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="pt-8 focus-visible:outline-none"
            role="tabpanel"
            id={`performance-panel-${activeTab}`}
            aria-labelledby={`performance-tab-${activeTab}`}
            tabIndex={0}
          >
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              !hasAttempts ? (
                <div className="border border-dashed border-line bg-white p-6 sm:p-8">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-ink">No practice exam results yet</h2>
                  <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-soft">
                    Take a practice exam and this page fills in with your accuracy, courses, topics and trends. Results from the real exam are on their own tab.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      onClick={() => router.push('/student/exam')}
                      className="inline-flex items-center gap-2 bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      Browse practice exams
                    </button>
                    <button
                      onClick={() => setActiveTab('real_exams')}
                      className="border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      Real exam results
                    </button>
                    <button
                      onClick={() => setActiveTab('complete_history')}
                      className="border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      Complete history
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <PanelHeading
                    title="Recent practice exams"
                    hint={`${perfData.recent_activity.length} recent ${perfData.recent_activity.length === 1 ? 'attempt' : 'attempts'}`}
                  />
                  {perfData.recent_activity.length > 0 ? (
                    <ul className={LEDGER} data-testid="recent-activity">
                      {perfData.recent_activity.map((activity, idx) => (
                        <li key={idx} className={`${LEDGER_ROW} flex items-center justify-between gap-4 px-4 py-4 sm:px-6`}>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{activity.exam_title}</p>
                            <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-ink-soft">
                              <span className="truncate">{activity.category}</span>
                              <span>{activity.date}</span>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-baseline gap-5">
                            <span className="hidden text-sm text-ink-soft sm:inline">
                              <span className="tabular-nums font-semibold text-ink">{activity.correct}</span> of {activity.total} correct
                            </span>
                            <span className={`font-display w-16 text-right text-2xl font-bold tabular-nums ${accuracyText(activity.score)}`}>
                              {activity.score}%
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyNote>No recent practice exams.</EmptyNote>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('complete_history')}
                    className="mt-5 inline-flex items-center gap-2 border-b border-primary pb-0.5 text-sm font-semibold text-primary hover:border-ink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    See your complete history
                  </button>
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
                studyAnalyticsError={studyAnalyticsError}
                heatmapError={heatmapError}
                onRetryStudy={() => fetchStudyAnalytics(studyPeriod)}
                onRetryHeatmap={fetchHeatmap}
              />
            )}

            {/* Courses Tab */}
            {activeTab === 'courses' && (
              <div>
                <PanelHeading title="Accuracy by course" hint={sortedCourses.length > 0 ? 'Highest first' : undefined} />
                {sortedCourses.length > 0 ? (
                  <ul className={LEDGER} data-testid="course-list">
                    {sortedCourses.map(([course, stats]) => (
                      <li key={course} className={`${LEDGER_ROW} grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_14rem_7rem] sm:items-center sm:gap-6 sm:px-6`}>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{course}</p>
                          <MasteryTag mastery={stats.mastery} className="mt-1" />
                        </div>
                        <div className="flex items-center gap-3">
                          <ProgressBar value={stats.accuracy} />
                          <span className={`font-display w-12 shrink-0 text-right text-lg font-bold tabular-nums ${accuracyText(stats.accuracy)}`}>{stats.accuracy}%</span>
                        </div>
                        <div className="text-sm text-ink-soft sm:text-right">
                          <span className="tabular-nums font-semibold text-ink">{stats.correct}</span> of {stats.total}
                          {typeof stats.avg_time_seconds === 'number' && (
                            <span className="block text-xs">{formatTime(Math.round(stats.avg_time_seconds))} a question</span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyNote>No course results yet. Take a practice exam to see how each course is going.</EmptyNote>
                )}
              </div>
            )}

            {/* Topics Tab */}
            {activeTab === 'topics' && (
              <div>
                <PanelHeading title="Accuracy by topic" hint={sortedTopics.length > 0 ? 'Weakest first, up to 30 topics' : undefined} />
                {sortedTopics.length > 0 ? (
                  <ul className={`${LEDGER} max-h-[32rem] overflow-y-auto`} data-testid="topic-list">
                    {sortedTopics.map((topic, idx) => (
                      <li key={idx} className={`${LEDGER_ROW} grid gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_12rem_9rem] sm:items-center sm:gap-6 sm:px-6`}>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{topic.topic}</p>
                          <p className="truncate text-sm text-ink-soft">{topic.course}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <ProgressBar value={topic.accuracy} />
                          <span className={`w-12 shrink-0 text-right text-sm font-bold tabular-nums ${accuracyText(topic.accuracy)}`}>{topic.accuracy}%</span>
                        </div>
                        <MasteryTag mastery={topic.mastery} className="sm:justify-end" />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyNote>No topic results yet. Take a practice exam to see which topics need work.</EmptyNote>
                )}
              </div>
            )}

            {/* Cognitive Tab */}
            {activeTab === 'cognitive' && (
              <div className="grid gap-10 md:grid-cols-2">
                <div>
                  <PanelHeading title="Thinking skills" hint="Bloom's levels" />
                  {bloomEntries.length > 0 ? (
                    <ul className={LEDGER}>
                      {bloomEntries.map(([level, stats]) => (
                        <li key={level} className={`${LEDGER_ROW} px-4 py-4 sm:px-5`}>
                          <AccuracyRow label={level} accuracy={stats.accuracy} detail={`${stats.correct} of ${stats.total} correct`} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyNote>No thinking-skill results yet.</EmptyNote>
                  )}
                </div>
                <div>
                  <PanelHeading title="Question difficulty" />
                  {difficultyEntries.length > 0 ? (
                    <ul className={LEDGER}>
                      {difficultyEntries.map(([level, stats]) => (
                        <li key={level} className={`${LEDGER_ROW} px-4 py-4 sm:px-5`}>
                          <AccuracyRow label={level.charAt(0).toUpperCase() + level.slice(1)} accuracy={stats.accuracy} detail={`${stats.correct} of ${stats.total} correct`} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyNote>No difficulty results yet.</EmptyNote>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'trends' && <TrendsPanel trendsData={trendsData} error={trendsError} onRetry={fetchTrends} />}
            {activeTab === 'insights' && <InsightsPanel perfData={perfData} setActiveTab={setActiveTab} />}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
};

/** One half of the strongest / weakest course panel. */
function CourseCallout({
  title, name, stats, className = '', action,
}: {
  title: string;
  name: string;
  stats: { total: number; correct: number; accuracy: number; mastery?: string };
  className?: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className={`flex min-w-0 items-end justify-between gap-4 p-5 sm:p-6 ${className}`}>
      <div className="min-w-0">
        <p className="text-sm text-ink-soft">{title}</p>
        <p className="font-display mt-1 text-xl font-bold leading-tight tracking-tight text-ink [overflow-wrap:anywhere] sm:text-2xl">{name}</p>
        <p className="mt-1 text-sm text-ink-soft">
          <span className="tabular-nums font-semibold text-ink">{stats.correct}</span> of {stats.total} correct
          {action && (
            <button
              type="button"
              onClick={action.onClick}
              className="ml-3 inline-flex items-center gap-1 font-semibold text-primary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {action.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </p>
      </div>
      <p className={`font-display shrink-0 text-3xl font-bold leading-none tabular-nums sm:text-4xl ${accuracyText(stats.accuracy)}`}>{stats.accuracy}%</p>
    </div>
  );
}

export default function PerformanceRoute() {
  return (
    <React.Suspense fallback={null}>
      <PerformancePage />
    </React.Suspense>
  );
}
