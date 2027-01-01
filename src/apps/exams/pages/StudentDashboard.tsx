"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Building2,
  GraduationCap,
  Award,
  Target,
  FlaskConical,
  RefreshCw,
  TrendingUp,
  Trophy,
  Crown,
  Lock,
} from 'lucide-react';
import StudentLayout from '@shared/components/StudentLayout';
import { apiClient, fetchAPI } from '@shared/lib/apiClient';
import {
  examCategoryIconForSlug,
  isStudentFacingCategory,
  EXAM_CATEGORY_NAMES,
} from '@shared/lib/examCategories';
import { departmentsStore } from '@shared/hooks/useDepartments';
import { examCategoriesStore } from '@shared/hooks/useExamCategories';
import SearchBar from '@shared/components/SearchBar';
import { Skeleton } from '@shared/components/Skeleton';
import { useAuth } from '@shared/contexts/AuthContext';
import PersonalizedDashboard from './student/PersonalizedDashboard';
import { RealExamModal } from '@shared/components/RealExamModal';
import ProfileSetupBanner from '@shared/components/ProfileSetupBanner';
import BlueprintDiagnosticCard from '@apps/exams/components/BlueprintDiagnosticCard';
import PremiumSubscriptionModal from '@shared/components/PremiumSubscriptionModal';

const CATS_PER_PAGE = 9;
const DEPTS_PER_PAGE = 12;

export default function StudentDashboard() {
  const [categories, setCategories] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [featuredExams, setFeaturedExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [catPage, setCatPage] = useState(1);
  const [deptPage, setDeptPage] = useState(1);
  const [stats, setStats] = useState({ examsTaken: 0, averageScore: 0, quizzesCompleted: 0 });
  const [personalizedData, setPersonalizedData] = useState<any>(null);
  // Holds the pills on a shimmer until the performance overviews land, so
  // authed users never see the zeros that precede the real numbers.
  const [statsLoaded, setStatsLoaded] = useState(false);
  const [diagnosticStatus, setDiagnosticStatus] = useState<string | null>(null);

  const { user } = useAuth();

  const [attempts, setAttempts] = useState<any[]>([]);
  const [selectedRealExam, setSelectedRealExam] = useState<any>(null);
  const [selectedPremiumExam, setSelectedPremiumExam] = useState<any>(null);

  const fetch = async () => {
    try {
      const [catRes, deptRes, examRes] = await Promise.allSettled([
        examCategoriesStore.load(),
        departmentsStore.load(),
        apiClient.exam.listPublic(1),
      ]);

      if (catRes.status === 'fulfilled') {
        setCategories(catRes.value.filter((c) => isStudentFacingCategory(c.slug || c.name)));
      }

      if (deptRes.status === 'fulfilled') {
        setDepartments(deptRes.value || []);
      }

      if (examRes.status === 'fulfilled') {
        setFeaturedExams((examRes.value.data || []).slice(0, 8));
      }

      if (user) {
        const [overviewRes, quizRes, personalRes, attemptsRes, diagnosticRes] = await Promise.allSettled([
          apiClient.student.getPerformanceOverview(),
          apiClient.student.getPerformanceOverview('quiz'),
          apiClient.student.getFullDashboard(),
          apiClient.student.getExamAttempts(),
          fetchAPI<any>('/student/diagnostic/status'),
        ]);

        if (attemptsRes.status === 'fulfilled') {
          setAttempts(attemptsRes.value.data || []);
        }
        if (diagnosticRes.status === 'fulfilled') {
          setDiagnosticStatus(String(diagnosticRes.value?.status || 'not_started'));
        }

        if (personalRes.status === 'fulfilled') {
          setPersonalizedData(personalRes.value);
        }

        if (overviewRes.status === 'fulfilled' && overviewRes.value?.data?.overview) {
          const overview = overviewRes.value.data.overview;
          setStats((s) => ({
            ...s,
            examsTaken: overview.total_attempts || 0,
            averageScore: overview.overall_accuracy || 0,
          }));
        }
        if (quizRes.status === 'fulfilled' && quizRes.value?.data?.overview) {
          setStats((s) => ({
            ...s,
            quizzesCompleted: quizRes.value.data.overview.total_attempts || 0,
          }));
        }
      }
    } catch (e) {
      console.warn('Dashboard fetch error:', e);
    } finally {
      setLoading(false);
      setStatsLoaded(true);
    }
  };

  const hasAttempted = (examId: number) => {
    return attempts.some((a) => a.exam_id === examId && a.status !== 'abandoned');
  };

  useEffect(() => {
    fetch();
  }, [user]);

  const totalExams = categories.reduce((s: number, c: any) => s + Number(c.exam_count || c.exams_count || 0), 0);
  const totalQuestions = categories.reduce((s: number, c: any) => s + Number(c.total_questions || c.questions_count || 0), 0);
  const totalCatPages = Math.ceil(categories.length / CATS_PER_PAGE);
  const paginatedCats = categories.slice((catPage - 1) * CATS_PER_PAGE, catPage * CATS_PER_PAGE);
  const totalDeptPages = Math.ceil(departments.length / DEPTS_PER_PAGE);
  const paginatedDepts = departments.slice((deptPage - 1) * DEPTS_PER_PAGE, deptPage * DEPTS_PER_PAGE);

  // Category icons resolve through the shared metadata module (single source
  // of truth), falling back to BookOpen for unknown/new categories.
  const iconFor = (category: any): LucideIcon =>
    examCategoryIconForSlug(
      category?.slug || category?.name,
      BookOpen as LucideIcon,
    );

  const pager = (
    page: number,
    totalPages: number,
    setPage: (p: number) => void,
  ) => {
    if (totalPages <= 1) return null;
    return (
      <div className="flex items-center justify-center gap-2 mt-8">
        <button
          onClick={() => setPage(Math.max(1, page - 1))}
          disabled={page === 1}
          className="w-9 h-9 rounded-lg border border-line bg-white flex items-center justify-center text-ink-soft hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-line disabled:hover:text-ink-soft transition-colors"
          aria-label="Previous page"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
          <button
            key={p}
            onClick={() => setPage(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`w-9 h-9 rounded-lg border text-sm font-semibold transition-colors ${
              p === page
                ? 'bg-primary text-white border-primary'
                : 'border-line bg-white text-ink-soft hover:border-primary hover:text-primary'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => setPage(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="w-9 h-9 rounded-lg border border-line bg-white flex items-center justify-center text-ink-soft hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-line disabled:hover:text-ink-soft transition-colors"
          aria-label="Next page"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    );
  };

  return (
    <StudentLayout>
      <div className="min-h-screen bg-mist">
        {/* Hero — exam-paper grid on royal purple */}
        <section className="relative overflow-hidden bg-primary text-white">
          <div
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
              backgroundSize: "44px 44px",
            }}
            aria-hidden="true"
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <button
              onClick={() => {
                setLoading(true);
                fetch().finally(() => setLoading(false));
              }}
              className="mb-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
              Practice exams for your department
            </h1>
            <p className="text-base text-white/80 max-w-xl leading-relaxed">
              {totalExams} exams and {totalQuestions.toLocaleString()} questions, organized by field of study.
            </p>
          </div>
        </section>

        <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 max-w-7xl mx-auto">
          {/* Nudge if profile incomplete */}
          <ProfileSetupBanner />
          {user && <BlueprintDiagnosticCard />}

          {user && diagnosticStatus && diagnosticStatus !== 'completed' && (
            <section className="mb-6 flex flex-col gap-4 rounded-2xl border border-primary/20 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-semibold text-ink">Start with your Exit Exam diagnostic</h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-soft">
                    Answer one randomly selected question from each course in your official department blueprint. Your results help build your existing performance insights and study plan. Free for every student.
                  </p>
                </div>
              </div>
              <Link href="/student/diagnostic" className="inline-flex shrink-0 items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90">
                {diagnosticStatus === 'in_progress' ? 'Continue diagnostic' : 'Start diagnostic'}
              </Link>
            </section>
          )}

          {/* Personalized Section */}
          {user && personalizedData && (
            <PersonalizedDashboard data={personalizedData} user={user} />
          )}

          {/* Personal stats — only rendered for signed-in students. */}
          {user && (
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
                <TrendingUp className="w-4 h-4 text-primary" />
                {statsLoaded ? (
                  <span className="text-sm font-bold text-ink">{stats.examsTaken}</span>
                ) : (
                  <Skeleton className="w-6 h-4 rounded bg-line" />
                )}
                <span className="text-sm text-ink-soft">Exams taken</span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
                <Target className="w-4 h-4 text-primary" />
                {statsLoaded ? (
                  <span className="text-sm font-bold text-ink">{Math.round(stats.averageScore)}%</span>
                ) : (
                  <Skeleton className="w-10 h-4 rounded bg-line" />
                )}
                <span className="text-sm text-ink-soft">Avg score</span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
                <Trophy className="w-4 h-4 text-primary" />
                {statsLoaded ? (
                  <span className="text-sm font-bold text-ink">{stats.quizzesCompleted}</span>
                ) : (
                  <Skeleton className="w-6 h-4 rounded bg-line" />
                )}
                <span className="text-sm text-ink-soft">Quizzes done</span>
              </div>
            </div>
          )}

          {/* Quick stats */}
          <div className="flex flex-wrap items-center gap-3 mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
              <BookOpen className="w-4 h-4 text-primary" />
              {statsLoaded ? (
                <span className="text-sm font-bold text-ink">{totalExams}</span>
              ) : (
                <Skeleton className="w-10 h-4 rounded bg-line" />
              )}
              <span className="text-sm text-ink-soft">Exams</span>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
              <Target className="w-4 h-4 text-primary" />
              {statsLoaded ? (
                <span className="text-sm font-bold text-ink">{totalQuestions.toLocaleString()}</span>
              ) : (
                <Skeleton className="w-12 h-4 rounded bg-line" />
              )}
              <span className="text-sm text-ink-soft">Questions</span>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
              <Building2 className="w-4 h-4 text-primary" />
              {statsLoaded ? (
                <span className="text-sm font-bold text-ink">{departments.length}</span>
              ) : (
                <Skeleton className="w-8 h-4 rounded bg-line" />
              )}
              <span className="text-sm text-ink-soft">Departments</span>
            </div>
          </div>

          {/* Search */}
          <div className="max-w-2xl mb-12">
            <SearchBar />
          </div>

          {/* Categories */}
          {categories.length > 0 && (
            <div className="mb-16">
              <div className="flex items-baseline justify-between gap-4 mb-6">
                <h2 className="font-display text-2xl font-bold text-ink">Exam categories</h2>
                <p className="text-sm text-ink-soft">{categories.length} categories</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginatedCats.map((cat: any) => {
                  const slug = String(cat.slug || cat.name || '').toLowerCase().replace(/\s+/g, '-');
                  const Icon = iconFor(cat);
                  const examCount = Number(cat.exam_count || cat.exams_count || 0);
                  const questionCount = Number(cat.total_questions || cat.questions_count || 0);
                  return (
                    <Link
                      key={cat.id || cat.name}
                      href={`/student/exams/${slug}`}
                      className="group bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center shrink-0 text-primary">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-ink group-hover:text-primary transition-colors capitalize">{cat.name}</h3>
                          <p className="text-sm text-ink-soft mt-0.5 line-clamp-1">
                            {examCount > 0 ? `${examCount} exam${examCount !== 1 ? 's' : ''}` : 'Browse exams'}
                            {questionCount > 0 ? ` · ${questionCount.toLocaleString()} questions` : ''}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-ink-soft group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                      </div>
                    </Link>
                  );
                })}
              </div>
              {pager(catPage, totalCatPages, setCatPage)}
            </div>
          )}

          {/* Departments */}
          {departments.length > 0 && (
            <div className="mb-16">
              <div className="flex items-baseline justify-between gap-4 mb-6">
                <h2 className="font-display text-2xl font-bold text-ink">Departments</h2>
                <p className="text-sm text-ink-soft">{departments.length} fields of study</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {paginatedDepts.map((dept: any) => (
                  <Link
                    key={String(dept.id)}
                    href={`/student/exams/department/${dept.id}`}
                    className="group bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors"
                  >
                    <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center mb-4 text-primary">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <h3 className="font-semibold text-ink group-hover:text-primary transition-colors">{dept.name}</h3>
                    {/* Exam category the department belongs to (id → bundled name). */}
                    {EXAM_CATEGORY_NAMES[Number(dept.exam_category_id)] && (
                      <p className="text-xs text-ink-soft mt-0.5">{EXAM_CATEGORY_NAMES[Number(dept.exam_category_id)]}</p>
                    )}
                  </Link>
                ))}
              </div>
              {pager(deptPage, totalDeptPages, setDeptPage)}
            </div>
          )}

          {/* Practice modes */}
          <div className="mb-16">
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <h2 className="font-display text-2xl font-bold text-ink">Practice modes</h2>
              <p className="text-sm text-ink-soft">Pick how you want to study</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link href="/student/exam" className="group bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors">
                <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center mb-4 text-primary">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-ink group-hover:text-primary transition-colors">Test mode</h3>
                <p className="text-sm text-ink-soft mt-1">Simulate real exam conditions with timing</p>
              </Link>
              <Link href="/student/exam" className="group bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors">
                <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center mb-4 text-primary">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-ink group-hover:text-primary transition-colors">Study mode</h3>
                <p className="text-sm text-ink-soft mt-1">Learn at your own pace with instant feedback</p>
              </Link>
              <Link href="/student/leaderboard" className="group bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors">
                <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center mb-4 text-primary">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-ink group-hover:text-primary transition-colors">Leaderboard</h3>
                <p className="text-sm text-ink-soft mt-1">See how you rank against other students</p>
              </Link>
              <Link href="/student/blueprint" className="group bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors">
                <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center mb-4 text-primary">
                  <FlaskConical className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-ink group-hover:text-primary transition-colors">Blueprint</h3>
                <p className="text-sm text-ink-soft mt-1">See how questions are distributed per exam</p>
              </Link>
            </div>
          </div>

          {/* Featured exams */}
          {featuredExams.length > 0 && (
            <div className="mb-16">
              <div className="flex items-baseline justify-between gap-4 mb-6">
                <h2 className="font-display text-2xl font-bold text-ink">Featured exams</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {featuredExams.map((exam: any) => {
                  const isPremiumExam = Boolean(exam.is_premium || exam.audience === 'premium');
                  const isLocked = isPremiumExam && !user?.is_premium;

                  return (
                    <Link
                      key={exam.id}
                      href={isLocked ? '#' : `/student/exam/${exam.id}/select-mode`}
                      onClick={(e) => {
                        if (isLocked) {
                          e.preventDefault();
                          setSelectedPremiumExam(exam);
                        }
                      }}
                      className="group bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors flex flex-col"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        {isPremiumExam && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                            <Crown className="w-3.5 h-3.5 text-amber-500" />
                            <Lock className="w-3 h-3 text-amber-600" />
                            Premium
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-ink group-hover:text-primary transition-colors line-clamp-2 text-sm min-h-[2.5rem]">
                        {exam.name || exam.exam_title}
                      </h3>
                      <div className="flex items-center gap-2 text-ink-soft text-xs mt-2 mb-4">
                        <span>{exam.totalQuestions || exam.questions_count || 0} questions</span>
                        {Boolean(exam.duration) && <span>· {exam.duration} min</span>}
                      </div>
                      {hasAttempted(exam.id) ? (
                        <span className="mt-auto w-full py-2 rounded-lg border border-line bg-mist text-ink-soft text-sm font-semibold text-center cursor-not-allowed">
                          Attempted
                        </span>
                      ) : isLocked ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedPremiumExam(exam);
                          }}
                          className="mt-auto w-full py-2 rounded-lg bg-gradient-to-r from-[#594fb6] to-[#463c9b] text-white text-sm font-semibold text-center flex items-center justify-center gap-1.5 shadow-sm hover:opacity-95 transition-opacity"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Start Exam</span>
                          <Crown className="w-3.5 h-3.5 text-amber-300" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            if (exam.category?.slug === 'real-exam') {
                              setSelectedRealExam(exam);
                            } else {
                              window.location.href = `/student/exam/${exam.id}/select-mode`;
                            }
                          }}
                          className="mt-auto w-full py-2 rounded-lg border border-line text-ink text-sm font-semibold text-center group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors"
                        >
                          Start exam
                        </button>
                      )
                    }
                    </Link>
                  )
                  })
                  }
                )
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedPremiumExam && (
        <PremiumSubscriptionModal
          isOpen={!!selectedPremiumExam}
          onClose={() => setSelectedPremiumExam(null)}
          examName={selectedPremiumExam.name || selectedPremiumExam.exam_title}
          departmentName={selectedPremiumExam.department?.name}
        />
      )}

      {selectedRealExam && (
        <RealExamModal
          exam={selectedRealExam}
          onClose={() => setSelectedRealExam(null)}
          onStart={async (password) => {
            const res = await apiClient.student.startExamAttempt(selectedRealExam.id, { password });
            if (res.success) {
              window.location.href = `/student/real-exam/${res.attempt.id}`;
            } else {
              alert(res.message || 'Failed to start exam');
            }
          }}
        />
      )}
    </StudentLayout>
  );
}
