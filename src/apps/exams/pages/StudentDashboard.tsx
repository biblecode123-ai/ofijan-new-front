"use client";

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, BookOpen, Building2, GraduationCap, Award, Target, Briefcase, Star, Gamepad2, FlaskConical, MessageSquare, User as UserIcon } from 'lucide-react';
import StudentLayout from '@shared/components/StudentLayout';
import { apiClient } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';
import SearchBar from '@shared/components/SearchBar';

const CATS_PER_PAGE = 9;
const DEPTS_PER_PAGE = 12;

export default function StudentDashboard() {
  const { user } = useAuth();

  const [categories, setCategories] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [featuredExams, setFeaturedExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [catPage, setCatPage] = useState(1);
  const [deptPage, setDeptPage] = useState(1);

  // SWR for testimonials
  const { data: testimonialsData } = useSWR('testimonials', () => apiClient.index.getTestimonials(3), {
    fallbackData: { data: [
      { id: 1, name: 'Abebe Kebede', student_name: 'Abebe Kebede', content: 'Ofijan helped me improve my math scores from 65% to 92%! The gaming mode made studying fun.', title: 'Grade 12 Student', rating: 5, grade: 'Grade 12' },
      { id: 2, name: 'Sara Tesfaye', student_name: 'Sara Tesfaye', content: 'The daily quizzes kept me consistent and the progress tracking helped me see my improvement week by week.', title: 'Grade 8 Student', rating: 5, grade: 'Grade 8' },
      { id: 3, name: 'Mekdes Bekele', student_name: 'Mekdes Bekele', content: 'I was nervous about exams but Ofijan made it so easy. The practice questions were exactly like the real exam!', title: 'Grade 6 Student', rating: 5, grade: 'Grade 6' },
    ]}
  });
  const testimonials = (testimonialsData?.data || []).map((t: any) => ({
      id: t.id,
      name: t.name || t.student_name || 'Student',
      student_name: t.name || t.student_name || 'Student',
      content: t.content || t.message || t.testimonial || t.testimony || t.feedback || '',
      message: t.content || t.message || t.testimonial || t.testimony || t.feedback || '',
      testimony: t.testimony || t.testimonial || t.content || t.message || '',
      title: t.title || t.course_or_exam || 'Happy Student',
      rating: t.rating || 5,
      grade: t.grade || t.course_or_exam || 'Student',
      avatar: t.avatar || t.student_avatar || null,
  }));

  useEffect(() => {
    const fetch = async () => {
      try {
        const [catRes, deptRes, examRes] = await Promise.allSettled([
          apiClient.index.getCategories(),
          apiClient.index.getDepartments(),
          apiClient.exam.listPublic(1),
        ]);

        if (catRes.status === 'fulfilled') {
          const data = (catRes.value.data || []).filter((c: any) => {
            const slug = (c.slug || c.name?.toLowerCase().replace(/\s+/g, '-')).toLowerCase();
            return !['real-exam', 'daily-quiz', 'weekly-quiz', 'monthly-quiz'].includes(slug);
          });
          setCategories(data);
        }

        if (deptRes.status === 'fulfilled') {
          setDepartments(deptRes.value.data || []);
        }

        if (examRes.status === 'fulfilled') {
          setFeaturedExams((examRes.value.data || []).slice(0, 8));
        }
      } catch (e) {
        // Dashboard fetch failed - UI will show empty state
      } finally {
        setLoading(false);
      }
    };

    fetch();
  }, []);

  const totalCatPages = Math.ceil(categories.length / CATS_PER_PAGE);
  const paginatedCats = categories.slice((catPage - 1) * CATS_PER_PAGE, catPage * CATS_PER_PAGE);
  const totalDeptPages = Math.ceil(departments.length / DEPTS_PER_PAGE);
  const paginatedDepts = departments.slice((deptPage - 1) * DEPTS_PER_PAGE, deptPage * DEPTS_PER_PAGE);

  const iconMap: Record<string, any> = {
    'exit-exam': GraduationCap, 'grade-6': BookOpen, 'grade-8': BookOpen,
    'grade-12': Award, 'grade-12-natural': Award, 'grade-12-social': Award,
    'coc': Building2, 'gat': Target, 'job-exam': Briefcase, 'quiz': Gamepad2, 'real-exam': Star,
  };

  return (
    <StudentLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
        <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 md:py-12 lg:py-16">
          {/* Hero */}
          <div className="text-center mb-8 sm:mb-12 md:mb-16 lg:mb-20">
            <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-gray-900 mb-6 sm:mb-8 bg-gradient-to-r from-gray-900 via-[#594fb6] to-gray-900 bg-clip-text text-transparent leading-tight">
              Browse by Department
            </h1>
            <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl text-gray-600 max-w-4xl sm:max-w-5xl lg:max-w-6xl mx-auto leading-relaxed px-4 font-normal">
              Find exams tailored to your field of study
            </p>
          </div>

          {/* Quick Stats */}
          <div className="flex flex-wrap items-center justify-center gap-4 mb-10">
            <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-100 shadow-sm">
              <BookOpen className="w-4 h-4 text-[#594fb6]" />
              <span className="text-sm font-semibold text-gray-900">
                {categories.reduce((s: number, c: any) => s + Number(c.exam_count || c.exams_count || 0), 0)}
              </span>
              <span className="text-sm text-gray-500">Exams</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-100 shadow-sm">
              <Target className="w-4 h-4 text-green-600" />
              <span className="text-sm font-semibold text-gray-900">
                {categories.reduce((s: number, c: any) => s + Number(c.total_questions || c.questions_count || 0), 0).toLocaleString()}
              </span>
              <span className="text-sm text-gray-500">Questions</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-gray-100 shadow-sm">
              <Building2 className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-semibold text-gray-900">{departments.length}</span>
              <span className="text-sm text-gray-500">Departments</span>
            </div>
          </div>

          {/* Search */}
          <div className="max-w-2xl mx-auto mb-10">
            <SearchBar />
          </div>

          {/* Categories with Stats */}
          {categories.length > 0 && (
            <div className="mb-20">
              <div className="text-center mb-10">
                <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent mb-2">
                  Exam Categories
                </h2>
                <p className="text-gray-600 text-lg">
                  {categories.reduce((s: number, c: any) => s + Number(c.exam_count || c.exams_count || 0), 0)} exams with{' '}
                  {categories.reduce((s: number, c: any) => s + Number(c.total_questions || c.questions_count || 0), 0).toLocaleString()} questions across{' '}
                  {categories.length} categories
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedCats.map((cat: any) => {
                  const slug = String(cat.slug || cat.name || '').toLowerCase().replace(/\s+/g, '-');
                  const Icon = iconMap[slug] || BookOpen;
                  const examCount = Number(cat.exam_count || cat.exams_count || 0);
                  const questionCount = Number(cat.total_questions || cat.questions_count || 0);
                  return (
                      <Link
                        key={cat.id || cat.name}
                        href={`/student/exams/${slug}`}
                        className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all border border-gray-100 hover:border-[#594fb6] group relative overflow-hidden"
                      >
                        <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" style={{ boxShadow: 'inset 0 0 20px rgba(89,79,182,0.15), 0 0 20px rgba(89,79,182,0.1)' }} />
                        <div className="flex items-start gap-4 relative">
                          <div className="w-12 h-12 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform text-[#594fb6]">
                            <Icon className="w-7 h-7" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-lg font-bold text-gray-900 group-hover:text-[#594fb6] capitalize">{cat.name}</h3>
                            <p className="text-sm text-gray-500 mt-1 line-clamp-1">{cat.description || `${cat.name} category`}</p>
                            {(examCount > 0 || questionCount > 0) && (
                              <div className="flex items-center gap-2 mt-2.5">
                                {examCount > 0 && (
                                  <span className="text-xs font-medium text-[#594fb6] bg-[#594fb6]/10 px-2 py-0.5 rounded-full">
                                    {examCount} exam{examCount !== 1 ? 's' : ''}
                                  </span>
                                )}
                                {questionCount > 0 && (
                                  <span className="text-xs font-medium text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">
                                    {questionCount.toLocaleString()} Q
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </Link>
                  );
                })}
              </div>
              {totalCatPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button onClick={() => setCatPage(p => Math.max(1, p - 1))} disabled={catPage === 1}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm">
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  {Array.from({ length: totalCatPages }, (_, i) => i + 1).map(p => (
                    <button key={p} onClick={() => setCatPage(p)}
                      className={`w-9 h-9 rounded-lg border text-sm font-medium transition-all ${p === catPage ? 'bg-[#594fb6] text-white border-[#594fb6]' : 'border-gray-200 text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6]'}`}>
                      {p}
                    </button>
                  ))}
                  <button onClick={() => setCatPage(p => Math.min(totalCatPages, p + 1))} disabled={catPage === totalCatPages}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Departments */}
          {departments.length > 0 && (
            <div className="mb-20">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Departments</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {paginatedDepts.map((dept: any) => (
                  <Link
                    key={String(dept.id)}
                    href={`/student/exams/department/${dept.id}`}
                    className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] relative overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-[#594fb6]/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="relative z-10">
                      <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Building2 className="w-7 h-7 text-[#594fb6]" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-[#594fb6]">{dept.name}</h3>
                      {dept.college?.name && (
                        <p className="text-xs text-gray-500 mb-2">{dept.college.name}</p>
                      )}
                      <div className="flex items-center justify-end pt-4 border-t border-gray-100">
                        <span className="text-[#594fb6] text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                          Browse <ChevronRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              {totalDeptPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button onClick={() => setDeptPage(p => Math.max(1, p - 1))} disabled={deptPage === 1}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm">
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  {Array.from({ length: totalDeptPages }, (_, i) => i + 1).map(p => (
                    <button key={p} onClick={() => setDeptPage(p)}
                      className={`w-9 h-9 rounded-lg border text-sm font-medium transition-all ${p === deptPage ? 'bg-[#594fb6] text-white border-[#594fb6]' : 'border-gray-200 text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6]'}`}>
                      {p}
                    </button>
                  ))}
                  <button onClick={() => setDeptPage(p => Math.min(totalDeptPages, p + 1))} disabled={deptPage === totalDeptPages}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Study Mode Cards */}
          <div className="mb-20">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">Practice Modes</h2>
              <p className="text-gray-600 mt-1 text-lg font-medium">Choose how you want to study</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <Link href="/student/exam" className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all border border-gray-100 hover:border-[#594fb6] text-center">
                <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <BookOpen className="w-7 h-7 text-[#594fb6]" />
                </div>
                <h3 className="font-bold text-gray-900 mb-1 group-hover:text-[#594fb6]">Test Mode</h3>
                <p className="text-gray-500 text-sm">Simulate real exam conditions with timing</p>
              </Link>
              <Link href="/student/exam" className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all border border-gray-100 hover:border-[#594fb6] text-center">
                <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <GraduationCap className="w-7 h-7 text-[#594fb6]" />
                </div>
                <h3 className="font-bold text-gray-900 mb-1 group-hover:text-[#594fb6]">Study Mode</h3>
                <p className="text-gray-500 text-sm">Learn at your own pace with instant feedback</p>
              </Link>
              <Link href="/student/leaderboard" className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all border border-gray-100 hover:border-[#594fb6] text-center">
                <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <Award className="w-7 h-7 text-[#594fb6]" />
                </div>
                <h3 className="font-bold text-gray-900 mb-1 group-hover:text-[#594fb6]">Leaderboard</h3>
                <p className="text-gray-500 text-sm">Compete with other students and track rankings</p>
              </Link>
              <Link href="/student/blueprint" className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all border border-gray-100 hover:border-[#594fb6] text-center">
                <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <FlaskConical className="w-7 h-7 text-[#594fb6]" />
                </div>
                <h3 className="font-bold text-gray-900 mb-1 group-hover:text-[#594fb6]">Blueprint</h3>
                <p className="text-gray-500 text-sm">View exam blueprints and question distribution</p>
              </Link>
            </div>
          </div>

          {/* Featured Exams */}
          {featuredExams.length > 0 && (
            <div className="mb-20">
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-900">Featured Exams</h2>
                <p className="text-gray-500 mt-1">Most attempted and recommended for your level</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {featuredExams.map((exam: any) => (
                  <Link
                    key={exam.id}
                    href={`/student/exam/${exam.id}/select-mode`}
                    className="bg-white rounded-2xl p-5 shadow-sm hover:shadow-lg transition-all border border-gray-100 group"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-10 h-10 bg-[#594fb6]/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <BookOpen className="w-5 h-5 text-[#594fb6]" />
                      </div>
                      {exam.is_premium && (
                        <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">Premium</span>
                      )}
                    </div>
                    <h3 className="font-bold text-gray-900 mb-2 line-clamp-2 text-sm group-hover:text-[#594fb6]">{exam.name || exam.exam_title}</h3>
                    <div className="flex items-center gap-3 text-gray-500 text-xs mb-4">
                      <span>{exam.totalQuestions || exam.questions_count || 0} Q</span>
                      <span>•</span>
                      <span>{exam.duration || 60} min</span>
                    </div>
                    <span className="w-full py-2 bg-gray-900 group-hover:bg-[#594fb6] text-white rounded-xl font-semibold text-xs transition text-center block">
                      Start Exam
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Why Section */}
          <div className="mb-20">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">Why Choose Ofijan?</h2>
              <p className="text-gray-600 mt-1 text-lg font-medium">Everything you need to ace your exams</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <Target className="w-8 h-8 text-[#594fb6]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Quality Questions</h3>
                <p className="text-gray-500">Expertly crafted questions that match your exam standards</p>
              </div>
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <GraduationCap className="w-8 h-8 text-[#594fb6]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Smart Learning</h3>
                <p className="text-gray-500">AI-powered explanations help you understand concepts deeply</p>
              </div>
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <Award className="w-8 h-8 text-[#594fb6]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Track Progress</h3>
                <p className="text-gray-500">Monitor your improvement with detailed performance analytics</p>
              </div>
            </div>
          </div>

          {/* Testimonials */}
          {testimonials.length > 0 && (
            <div className="mt-20">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">What Our Students Say</h2>
                <p className="text-gray-600 mt-1 text-lg font-medium">Join thousands of students who have improved their grades</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {testimonials.map((t: any) => (
                  <div key={t.id} className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
                    <div className="flex items-center gap-1 mb-4">
                      {[1, 2, 3, 4, 5].map(star => (
                        <Star key={star} className={`w-4 h-4 ${star <= (t.rating || 5) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
                      ))}
                    </div>
                    <p className="text-gray-700 mb-4">{t.content || t.message || t.feedback}</p>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#594fb6]/10 flex items-center justify-center">
                        <UserIcon className="w-5 h-5 text-[#594fb6]" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">{t.name || t.student_name || 'Student'}</p>
                        <p className="text-gray-500 text-sm">{t.grade || t.category || 'Student'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
