"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import {
  answerSplit, courseExtremes, performanceHeadline, performanceSubline, masteryLabel,
} from '@shared/lib/performanceSummary';
import DifficultyAnalysisTab from './DifficultyAnalysisTab';
import DepartmentQuestionDistribution from './DepartmentQuestionDistribution';
import { BloomAnalysisTab } from './performanceParts';
import { CoursePerformancePanel, TopicPerformancePanel, PracticeCoveragePanel, RecommendationsPanel } from './TrendsInsightsPanel';
import {
  PERFORMANCE_TABS, accuracyText, formatTime, formatCount,
  
  type PerformanceData, type PerformanceTabId, type StudyPeriod
} from './performanceParts';

const CompleteHistorySection = dynamic(() => import('@apps/exams/components/CompleteHistorySection'));
const StudyPanel = dynamic(() => import('./StudyPanel'));
const QuestionBankTabs = dynamic(() => import('./QuestionBankTabs'));
const TrendsPanel = dynamic(() => import('./TrendsInsightsPanel').then((module) => module.TrendsPanel));
const InsightsPanel = dynamic(() => import('./TrendsInsightsPanel').then((module) => module.InsightsPanel));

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
  const [questionBankData, setQuestionBankData] = useState<any>(null);
  const [questionBankLoading, setQuestionBankLoading] = useState(false);
  const questionBankRequested = React.useRef(false);
  const trendsRequested = React.useRef(false);
  const heatmapRequested = React.useRef(false);
  const [questionBankError, setQuestionBankError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PerformanceTabId>(initialTab);
  const [shouldLoadHistory, setShouldLoadHistory] = useState(false);
  const historyContainerRef = React.useRef<HTMLDivElement | null>(null);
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
  const [studyAnalyticsLoading, setStudyAnalyticsLoading] = useState(false);
  const studyRequestId = React.useRef(0);
  const [studyAnalyticsError, setStudyAnalyticsError] = useState<string | null>(null);
  const [heatmapData, setHeatmapData] = useState<HeatmapDay[] | null>(null);
  const [heatmapError, setHeatmapError] = useState<string | null>(null);
  const [trendsError, setTrendsError] = useState<string | null>(null);
  const [readinessData, setReadinessData] = useState<any>(null);
  const [readinessLoading, setReadinessLoading] = useState(false);
  const [readinessError, setReadinessError] = useState<string | null>(null);
  const readinessRequested = React.useRef(false);
  const [coverageData, setCoverageData] = useState<any>(null);
  const [coverageLoading, setCoverageLoading] = useState(false);
  const [coverageError, setCoverageError] = useState<string | null>(null);
  const coverageRequested = React.useRef(false);
  const [recommendationsData, setRecommendationsData] = useState<any>(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const [recommendationsError, setRecommendationsError] = useState<string | null>(null);
  const recommendationsRequested = React.useRef(false);

  // Load only the data needed for the visible section. Trends, study analytics,
  // heatmap and question-bank aggregations can be expensive and are not needed
  // for the initial Overview render.
  useEffect(() => {
    if (loading || error || activeTab !== 'overview' || shouldLoadHistory) return;
    const target = historyContainerRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setShouldLoadHistory(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShouldLoadHistory(true);
        observer.disconnect();
      }
    }, { rootMargin: '400px 0px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [activeTab, shouldLoadHistory, loading, error]);

  useEffect(() => { fetchPerformance(); }, []);

  useEffect(() => {
    if (activeTab === 'study') {
      if (!studyAnalytics) fetchStudyAnalytics(studyPeriod);
      if (!heatmapRequested.current) fetchHeatmap();
    } else if (activeTab === 'trends' && !trendsRequested.current) {
      fetchTrends();
    }
  }, [activeTab]);

  // Load the department inventory after the main performance response so
  // the visible department total is populated without requiring a modal click.
  useEffect(() => {
    if (data && !questionBankRequested.current) fetchQuestionBank();
  }, [data]);

  useEffect(() => {
    if (['courses', 'topics', 'difficulty', 'bloom'].includes(activeTab) && !questionBankRequested.current) {
      fetchQuestionBank();
    }
  }, [activeTab]);

  useEffect(() => {
    if (data && activeTab === 'overview' && !readinessRequested.current) fetchReadiness();
    if (activeTab === 'coverage' && !coverageRequested.current) fetchPracticeCoverage();
    if (activeTab === 'insights' && !recommendationsRequested.current) fetchRecommendations();
  }, [data, activeTab]);

  useEffect(() => {
    if (activeTab === 'study' && studyAnalytics) fetchStudyAnalytics(studyPeriod);
  }, [studyPeriod]);

  const fetchPerformance = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.student.getPerformanceOverview();
      if (res.success && res.data) {
        setData(res.data);
      } else {
        // Do not tell students to check their connection when the API has
        // explicitly returned a server error. Keep the technical detail in
        // the console for support while showing a truthful, safe message.
        if (res.status >= 500) {
          console.error('Performance overview API returned a server error:', {
            status: res.status,
            error: res.error,
          });
          setError('The performance service is temporarily unavailable. Your exam results are safe. Please try again shortly.');
        } else {
          setError('Your results could not be loaded. Please try again.');
        }
      }
    } catch (e) {
      console.error('Performance fetch error:', e);
      setError('Your results could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  const fetchReadiness = async () => {
    if (readinessRequested.current) return;
    readinessRequested.current = true;
    setReadinessLoading(true);
    setReadinessError(null);
    try {
      const res = await apiClient.student.getStudentReadiness();
      if (res?.success && res?.data) setReadinessData(res.data);
      else {
        readinessRequested.current = false;
        setReadinessError(res?.message || res?.error || 'Blueprint readiness could not be calculated.');
      }
    } catch {
      readinessRequested.current = false;
      setReadinessError('Blueprint readiness could not be loaded. Check your connection and try again.');
    } finally {
      setReadinessLoading(false);
    }
  };

  const fetchPracticeCoverage = async () => {
    if (coverageRequested.current) return;
    coverageRequested.current = true;
    setCoverageLoading(true);
    setCoverageError(null);
    try {
      const res = await apiClient.student.getStudentPracticeCoverage();
      if (res?.success && res?.data) setCoverageData(res.data);
      else {
        coverageRequested.current = false;
        setCoverageError(res?.message || res?.error || 'Practice coverage could not be calculated.');
      }
    } catch {
      coverageRequested.current = false;
      setCoverageError('Practice coverage could not be loaded. Check your connection and try again.');
    } finally {
      setCoverageLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    if (recommendationsRequested.current) return;
    recommendationsRequested.current = true;
    setRecommendationsLoading(true);
    setRecommendationsError(null);
    try {
      const res = await apiClient.student.getStudentRecommendations();
      if (res?.success && Array.isArray(res?.data)) setRecommendationsData(res.data);
      else {
        recommendationsRequested.current = false;
        setRecommendationsError(res?.message || res?.error || 'Study recommendations could not be loaded.');
      }
    } catch {
      recommendationsRequested.current = false;
      setRecommendationsError('Study recommendations could not be loaded. Check your connection and try again.');
    } finally {
      setRecommendationsLoading(false);
    }
  };

  const fetchQuestionBank = async () => {
    if (questionBankRequested.current) return;
    questionBankRequested.current = true;
    try {
      setQuestionBankLoading(true);
      setQuestionBankError(null);
      const res = await apiClient.student.getDepartmentQuestionBank();
      if (res?.success && res?.data) {
        setQuestionBankData(res.data);
      } else {
        questionBankRequested.current = false;
        setQuestionBankError(res?.message || res?.error || 'Department question counts could not be loaded.');
      }
    } catch (e) {
      questionBankRequested.current = false;
      console.error('Department question bank fetch error:', e);
      setQuestionBankError('Department question counts could not be loaded. Check your connection and try again.');
    } finally {
      setQuestionBankLoading(false);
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
    if (heatmapRequested.current) return;
    heatmapRequested.current = true;
    try {
      const res = await apiClient.student.getStudyAnalytics('90d');
      if (res.success && Array.isArray(res.data?.daily)) {
        setHeatmapData(res.data.daily);
        setHeatmapError(null);
      } else {
        heatmapRequested.current = false;
        setHeatmapData(null);
        setHeatmapError('Your activity heatmap could not be loaded.');
      }
    } catch (e) {
      heatmapRequested.current = false;
      console.error('Study heatmap fetch error:', e);
      setHeatmapData(null);
      setHeatmapError('Your activity heatmap could not be loaded. Check your connection and try again.');
    }
  };

  const fetchTrends = async () => {
    if (trendsRequested.current) return;
    trendsRequested.current = true;
    try {
      const res = await apiClient.student.getPerformanceTrends();
      if (res.success && res.data) {
        setTrendsData(res.data);
        setTrendsError(null);
      } else {
        trendsRequested.current = false;
        setTrendsError('Performance trends could not be loaded. Please try again.');
      }
    } catch (e) {
      trendsRequested.current = false;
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

  const stageFigures: Array<{ label: string; value: React.ReactNode }> = [
    { label: 'Practice exams completed', value: formatCount(overviewStats.total_attempts) },
    {
      label: 'Time per question',
      value: overviewStats.average_time_per_question > 0
        ? <>{formatCount(overviewStats.average_time_per_question)}<span className="ml-0.5 text-lg font-semibold text-white/60">s</span></>
        : 'Not recorded',
    },
    {
      label: 'Time in exams',
      value: overviewStats.total_study_time_seconds > 0
        ? formatTime(overviewStats.total_study_time_seconds)
        : 'Not recorded',
    },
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

                <Link href="/student/weekly-reports" className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10">View weekly reports <ArrowRight size={15} /></Link>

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
              {overviewStats.average_time_per_question_source === 'estimated' && (
                <p className="mt-2 text-xs leading-relaxed text-white/55">Average time is estimated from total exam duration because individual question timing was not recorded.</p>
              )}
              {overviewStats.average_time_per_question_source === 'measured' && (
                <p className="mt-2 text-xs leading-relaxed text-white/55">Based on recorded question response times.</p>
              )}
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
          <QuestionBankTabs data={questionBankData} loading={questionBankLoading} error={questionBankError} onOpen={fetchQuestionBank} onRetry={() => { questionBankRequested.current = false; fetchQuestionBank(); }} />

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
            {activeTab === 'overview' && <ReadinessEvidenceCard perfData={perfData} hasAttempts={hasAttempts} readinessData={readinessData} loading={readinessLoading} error={readinessError} onRetry={() => { readinessRequested.current = false; fetchReadiness(); }} />}

            {/* The complete attempt analytics live in Overview so students do not need a separate history tab. */}
            {activeTab === 'overview' && (
              <div ref={historyContainerRef}>
                {shouldLoadHistory ? (
                  <CompleteHistorySection />
                ) : (
                  <div className="border border-line bg-white px-5 py-6 text-sm text-ink-soft" role="status">
                    Attempt history will load as you reach this section.
                  </div>
                )}
              </div>
            )}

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

            {/* Department question-bank inventory is separate from answer history.
                These counts include every eligible question, including unassigned tags. */}
            {activeTab === 'courses' && (
              <div className="space-y-8">
                <DepartmentQuestionDistribution dimension="courses" data={questionBankData} loading={questionBankLoading} error={questionBankError} onRetry={() => { questionBankRequested.current = false; fetchQuestionBank(); }} />
                <CoursePerformancePanel perfData={perfData} />
              </div>
            )}
            {activeTab === 'topics' && (
              <div className="space-y-8">
                <DepartmentQuestionDistribution dimension="topics" data={questionBankData} loading={questionBankLoading} error={questionBankError} onRetry={() => { questionBankRequested.current = false; fetchQuestionBank(); }} />
                <TopicPerformancePanel perfData={perfData} />
              </div>
            )}
            {activeTab === 'bloom' && (
              <div className="space-y-8">
                <DepartmentQuestionDistribution dimension="bloom" data={questionBankData} loading={questionBankLoading} error={questionBankError} onRetry={() => { questionBankRequested.current = false; fetchQuestionBank(); }} />
                <BloomAnalysisTab data={perfData.by_bloom_level} />
              </div>
            )}
            {activeTab === 'difficulty' && (
              <div className="space-y-8">
                <DepartmentQuestionDistribution dimension="difficulty" data={questionBankData} loading={questionBankLoading} error={questionBankError} onRetry={() => { questionBankRequested.current = false; fetchQuestionBank(); }} />
                <DifficultyAnalysisTab data={perfData.by_difficulty} />
              </div>
            )}
            {activeTab === 'coverage' && <PracticeCoveragePanel data={coverageData} loading={coverageLoading} error={coverageError} onRetry={() => { coverageRequested.current = false; fetchPracticeCoverage(); }} />}

            {activeTab === 'trends' && <TrendsPanel trendsData={trendsData} error={trendsError} onRetry={fetchTrends} />}
            {activeTab === 'insights' && (
              <div className="space-y-8">
                <RecommendationsPanel data={recommendationsData} loading={recommendationsLoading} error={recommendationsError} onRetry={() => { recommendationsRequested.current = false; fetchRecommendations(); }} />
                <InsightsPanel perfData={perfData} setActiveTab={setActiveTab} />
              </div>
            )}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
};

function ReadinessEvidenceCard({
  perfData, hasAttempts, readinessData, loading, error, onRetry,
}: {
  perfData: PerformanceData;
  hasAttempts: boolean;
  readinessData: any;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const available = readinessData?.available === true && readinessData?.readiness !== null && readinessData?.readiness !== undefined && Number.isFinite(Number(readinessData.readiness));
  const score = available ? Number(readinessData.readiness) : null;
  const coverage = readinessData?.coverage !== null && readinessData?.coverage !== undefined && Number.isFinite(Number(readinessData.coverage)) ? Number(readinessData.coverage) : null;
  const insufficient = Array.isArray(readinessData?.insufficient_evidence_courses) ? readinessData.insufficient_evidence_courses.length : 0;
  return (
    <section className="mb-8 border border-line bg-white p-5 sm:p-6" aria-labelledby="readiness-evidence-title" data-testid="readiness-evidence">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Exit Exam preparation</p>
          <h2 id="readiness-evidence-title" className="font-display mt-1 text-2xl font-bold tracking-tight text-ink">Blueprint-weighted practice indicator</h2>
        </div>
        <span className="border border-line bg-mist px-3 py-1 text-xs font-semibold text-ink-soft">
          {loading ? 'Calculating' : available ? 'Available' : 'Insufficient evidence'}
        </span>
      </div>
      {loading ? (
        <p className="mt-3 text-sm text-ink-soft" role="status">Checking your department blueprint and practice evidence…</p>
      ) : error ? (
        <div className="mt-3 text-sm text-rose-700" role="alert">{error} <button type="button" onClick={onRetry} className="ml-2 font-semibold underline">Retry</button></div>
      ) : available ? (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="border border-line p-4"><p className="text-xs text-ink-soft">Weighted practice indicator</p><p className="font-display mt-1 text-3xl font-bold tabular-nums text-ink">{score?.toFixed(1)}%</p></div>
            <div className="border border-line p-4"><p className="text-xs text-ink-soft">Question coverage</p><p className="font-display mt-1 text-3xl font-bold tabular-nums text-ink">{coverage === null ? '—' : coverage.toFixed(1) + '%'}</p></div>
            <div className="border border-line p-4"><p className="text-xs text-ink-soft">Courses needing more evidence</p><p className="font-display mt-1 text-3xl font-bold tabular-nums text-ink">{formatCount(insufficient)}</p></div>
          </div>
          <p className="mt-4 text-sm text-ink-soft">{readinessData.reason || 'Calculated from the active department blueprint and measured course mastery.'}</p>
        </>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          {readinessData?.reason || (hasAttempts
            ? 'Your practice results are available, but Ofijan cannot calculate a blueprint-weighted indicator until your department blueprint and evidence are sufficient.'
            : 'Complete practice questions to build evidence for a department-specific assessment.')}
          {readinessData?.available === false && readinessData?.coverage !== null && readinessData?.coverage !== undefined
            ? ' Current question coverage: ' + Number(readinessData.coverage).toFixed(1) + '%.'
            : ''}
        </p>
      )}
      <p className="mt-4 text-xs leading-relaxed text-ink-soft">
        This is a practice indicator based on blueprint course weights and available mastery evidence. It is not a pass probability, a guaranteed result, or a substitute for a representative timed mock exam.
      </p>
    </section>
  );
}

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
