"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  BarChart3, TrendingUp, TrendingDown, Target, BookOpen, 
  Brain, Clock, Award, AlertCircle, ChevronRight, Activity 
} from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';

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

const PerformancePage = () => {
  const router = useRouter();
  const [data, setData] = useState<PerformanceData | null>(null);
  const [trendsData, setTrendsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'courses' | 'topics' | 'cognitive' | 'insights' | 'trends' | 'study'>('overview');
  const [studyAnalytics, setStudyAnalytics] = useState<any>(null);

  useEffect(() => {
    fetchPerformance();
    fetchTrends();
    fetchStudyAnalytics();
  }, []);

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

  const fetchStudyAnalytics = async () => {
    try {
      const res = await apiClient.student.getStudyAnalytics();
      if (res.success && res.data) {
        setStudyAnalytics(res.data);
      }
    } catch (e) {
      console.error('Study analytics fetch error:', e);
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

  // Show study analytics even with no exam data
  if (!data || data.overview.total_attempts === 0) {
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
                    <div className="text-2xl font-bold text-emerald-700">{studyAnalytics.summary.completed_sessions}</div>
                  </div>
                  <div className="bg-white rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Avg Session</div>
                    <div className="text-2xl font-bold text-emerald-700">{formatTime(studyAnalytics.summary.avg_session_seconds)}</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm p-8 text-center">
              <BookOpen className="w-12 h-12 text-blue-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">No Performance Data Yet</h2>
              <p className="text-gray-600 mb-4">Take some exams or read short notes to see your analytics!</p>
              <button
                onClick={() => router.push('/student/exam')}
                className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
              >
                Browse Exams
              </button>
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
          <div className="flex border-b">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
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
                    {/* Simplified Daily Chart */}
                    <div className="bg-gray-50 rounded-xl p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Study Time (Last 30 days)</h3>
                      <div className="space-y-2">
                        {studyAnalytics.daily.map((day: any, idx: number) => (
                          <div key={idx} className="flex items-center gap-4">
                            <div className="w-24 text-sm text-gray-600">{day.date}</div>
                            <div className="flex-1 bg-gray-200 rounded-full h-4">
                              <div
                                className="h-4 rounded-full bg-blue-500"
                                style={{ width: `${Math.min((day.active_seconds / 3600) * 100, 100)}%` }}
                              />
                            </div>
                            <div className="w-20 text-right font-medium">{formatTime(day.active_seconds)}</div>
                          </div>
                        ))}
                      </div>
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
