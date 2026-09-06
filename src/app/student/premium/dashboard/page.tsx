"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Crown,
  BookOpen,
  Search,
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Building2,
  PenTool,
  Briefcase,
  Globe,
  Gamepad2,
  FileText,
  Trophy,
  Target,
  Zap,
  Hash,
  Clock,
  BarChart3,
} from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import Navbar from "@shared/components/Navbar";
import Footer from "@shared/components/Footer";
import Loader from "@shared/components/Loader";
import { apiClient } from "@shared/lib/apiClient";

interface Category {
  id?: string | number;
  name: string;
  slug?: string;
  description?: string;
  icon?: React.ReactNode;
  exam_count?: number;
  total_questions?: number;
  avg_duration?: number;
}

const FALLBACK_CATEGORIES: Category[] = [
  {
    name: "Grade 6 Exams",
    description: "Comprehensive exams for Grade 6 students",
    icon: <GraduationCap className="w-10 h-10" />,
    exam_count: 4,
  },
  {
    name: "Grade 8 Exams",
    description: "Advanced exams for Grade 8 students",
    icon: <GraduationCap className="w-10 h-10" />,
    exam_count: 4,
  },
  {
    name: "Grade 12 Exams",
    description: "Final year exams for Grade 12 students",
    icon: <GraduationCap className="w-10 h-10" />,
    exam_count: 4,
  },
  {
    name: "COC Exams",
    description: "Certificate of Competency exams",
    icon: <Building2 className="w-10 h-10" />,
    exam_count: 4,
  },
  {
    name: "Exit Exams",
    description: "National exit exams including EUEE",
    icon: <PenTool className="w-10 h-10" />,
    exam_count: 4,
  },
  {
    name: "Job Exams",
    description: "Employment and placement exams",
    icon: <Briefcase className="w-10 h-10" />,
    exam_count: 4,
  },
  {
    name: "GAT Exams",
    description: "General Aptitude Test exams",
    icon: <Globe className="w-10 h-10" />,
    exam_count: 4,
  },
];

function getCategoryIcon(categoryName: string) {
  const lower = categoryName.toLowerCase();
  if (lower.includes("grade 6") || lower.includes("grade 8") || lower.includes("grade 12"))
    return <GraduationCap className="w-10 h-10" />;
  if (lower.includes("coc")) return <Building2 className="w-10 h-10" />;
  if (lower.includes("exit")) return <PenTool className="w-10 h-10" />;
  if (lower.includes("job")) return <Briefcase className="w-10 h-10" />;
  if (lower.includes("gat")) return <Globe className="w-10 h-10" />;
  return <BookOpen className="w-10 h-10" />;
}

export default function PremiumStudentDashboard() {
  const { user, isLoggedIn } = useAuth();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [exams, setExams] = useState<any[]>([]);
  const [examsLoading, setExamsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const res = await apiClient.index.getCategories();
        const data = (res as any)?.data || res;
        if (Array.isArray(data) && data.length > 0) {
          setCategories(
            data.map((cat: any) => ({
              ...cat,
              icon: getCategoryIcon(cat.name || ""),
            }))
          );
        } else {
          setCategories(FALLBACK_CATEGORIES);
        }
      } catch {
        setCategories(FALLBACK_CATEGORIES);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, []);

  // Fetch exams when a category is selected
  useEffect(() => {
    if (!selectedCategory) {
      setExams([]);
      return;
    }
    const fetchExams = async () => {
      try {
        setExamsLoading(true);
        const slug = selectedCategory.toLowerCase().replace(/\s+/g, "-").replace(/exams?$/, "").replace(/-$/, "");
        const res = await apiClient.student.getExamsByCategory(slug);
        const data = (res as any)?.data || res?.exams || [];
        setExams(Array.isArray(data) ? data : []);
      } catch {
        setExams([]);
      } finally {
        setExamsLoading(false);
      }
    };
    fetchExams();
  }, [selectedCategory]);

  const filteredExams = exams.filter(
    (exam) =>
      !searchTerm ||
      exam.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.exam_title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getCategorySlug = (name: string) => {
    const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/exams?$/, "").replace(/-$/, "");
    return slug;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar isLoggedIn={isLoggedIn} />
        <div className="flex-1 pt-16 flex justify-center items-center min-h-96">
          <Loader />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar isLoggedIn={isLoggedIn} />
      <div className="flex-1 pt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Welcome Header */}
          <div className="bg-gradient-to-r from-[#594fb6] to-[#463c9b] rounded-2xl p-8 mb-8 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Crown className="w-8 h-8 text-yellow-300" />
                  <h1 className="text-3xl font-bold">Welcome back, {user?.name}!</h1>
                </div>
                <p className="text-white/80">You have unlimited access to all exams and features</p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Link
              href="/quizzes"
              className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md border border-gray-200 hover:border-[#594fb6] transition"
            >
              <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <div className="font-semibold text-gray-900 text-sm">Quizzes</div>
                <div className="text-xs text-gray-500">Daily challenges</div>
              </div>
            </Link>
            <Link
              href="/student/performance"
              className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md border border-gray-200 hover:border-[#594fb6] transition"
            >
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Target className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <div className="font-semibold text-gray-900 text-sm">Performance</div>
                <div className="text-xs text-gray-500">Your analytics</div>
              </div>
            </Link>
            <Link
              href="/short-notes"
              className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md border border-gray-200 hover:border-[#594fb6] transition"
            >
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <div className="font-semibold text-gray-900 text-sm">Notes</div>
                <div className="text-xs text-gray-500">Study materials</div>
              </div>
            </Link>
            <Link
              href="/student/study-plan"
              className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md border border-gray-200 hover:border-[#594fb6] transition"
            >
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <div className="font-semibold text-gray-900 text-sm">Study Plan</div>
                <div className="text-xs text-gray-500">Your schedule</div>
              </div>
            </Link>
          </div>

          {/* Exam Categories or Exam List */}
          {!selectedCategory ? (
            <>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Exam Categories</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {categories.map((category) => {
                  // Determine difficulty level based on category name
                  const getCategoryDifficulty = (name: string) => {
                    const lower = name.toLowerCase();
                    if (lower.includes('grade 6')) return { label: 'Beginner', color: 'bg-green-100 text-green-700' };
                    if (lower.includes('grade 8')) return { label: 'Intermediate', color: 'bg-blue-100 text-blue-700' };
                    if (lower.includes('grade 12')) return { label: 'Advanced', color: 'bg-orange-100 text-orange-700' };
                    if (lower.includes('exit') || lower.includes('euee')) return { label: 'Expert', color: 'bg-red-100 text-red-700' };
                    if (lower.includes('gat')) return { label: 'Aptitude', color: 'bg-purple-100 text-purple-700' };
                    if (lower.includes('job')) return { label: 'Professional', color: 'bg-indigo-100 text-indigo-700' };
                    if (lower.includes('coc')) return { label: 'Certificate', color: 'bg-amber-100 text-amber-700' };
                    return { label: 'Mixed', color: 'bg-gray-100 text-gray-700' };
                  };
                  const difficulty = getCategoryDifficulty(category.name);

                  return (
                    <button
                      key={category.id || category.name}
                      onClick={() => setSelectedCategory(category.name)}
                      className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all border border-gray-200 hover:border-[#594fb6] hover:scale-105 duration-300 text-left"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                          <div className="w-8 h-8 text-[#594fb6] flex items-center justify-center">
                            {category.icon && (category.icon as React.ReactNode)}
                          </div>
                        </div>
                        {/* Difficulty Badge */}
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${difficulty.color}`}>
                          {difficulty.label}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-[#594fb6] transition-colors">
                        {category.name}
                      </h3>

                      <p className="text-gray-600 text-sm mb-4 leading-relaxed line-clamp-2">
                        {category.description}
                      </p>

                      {/* Stats Row */}
                      <div className="flex items-center gap-4 mb-4 text-xs text-gray-500">
                        {category.exam_count && (
                          <div className="flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>{category.exam_count} exams</span>
                          </div>
                        )}
                        {category.total_questions && (
                          <div className="flex items-center gap-1">
                            <Hash className="w-3.5 h-3.5" />
                            <span>{category.total_questions} questions</span>
                          </div>
                        )}
                        {category.avg_duration && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{category.avg_duration} min avg</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <div className="flex items-center gap-1 text-[#594fb6] group-hover:translate-x-2 transition-transform">
                          <span className="text-sm font-medium">Explore</span>
                          <ArrowLeft className="w-4 h-4 rotate-180" />
                        </div>
                        {/* Difficulty indicator dots */}
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((dot) => {
                            const diffLevel = (() => {
                              const l = category.name.toLowerCase();
                              if (l.includes('grade 6')) return 1;
                              if (l.includes('grade 8')) return 2;
                              if (l.includes('grade 12')) return 3;
                              if (l.includes('exit') || l.includes('euee')) return 4;
                              if (l.includes('gat')) return 4;
                              if (l.includes('job')) return 3;
                              if (l.includes('coc')) return 2;
                              return 2;
                            })();
                            return (
                              <div
                                key={dot}
                                className={`w-1.5 h-1.5 rounded-full ${dot <= diffLevel ? 'bg-[#594fb6]' : 'bg-gray-200'}`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {/* Back button + Search */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-6">
                <button
                  onClick={() => {
                    setSelectedCategory(null);
                    setSearchTerm("");
                  }}
                  className="flex items-center gap-2 text-[#594fb6] hover:text-[#463c9b] font-medium"
                >
                  <ArrowLeft className="w-5 h-5" />
                  Back to Categories
                </button>
                <div className="flex-1 w-full sm:w-auto relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search exams..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/50 focus:border-[#594fb6]"
                  />
                </div>
              </div>

              <h2 className="text-2xl font-bold text-gray-900 mb-6">{selectedCategory}</h2>

              {examsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader />
                </div>
              ) : filteredExams.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredExams.map((exam) => (
                    <Link
                      key={exam.id}
                      href={`/student/exam/${exam.id}/select-mode`}
                      className="block bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg border border-gray-200 hover:border-[#594fb6] transition group"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-[#594fb6]/10 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition">
                          <BookOpen className="w-6 h-6 text-[#594fb6]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-gray-900 mb-1 group-hover:text-[#594fb6] transition truncate">
                            {exam.name || exam.exam_title || "Untitled Exam"}
                          </h3>
                          {exam.description && (
                            <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                              {exam.description}
                            </p>
                          )}
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            {exam.question_count && (
                              <span>{exam.question_count} questions</span>
                            )}
                            {exam.duration && <span>{exam.duration} min</span>}
                            {exam.difficulty && (
                              <span className="px-2 py-0.5 bg-[#594fb6]/10 text-[#594fb6] rounded-full">
                                {exam.difficulty}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">
                    {searchTerm
                      ? "No exams match your search"
                      : "No exams available in this category yet"}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
