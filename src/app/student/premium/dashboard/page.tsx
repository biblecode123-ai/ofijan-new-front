"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Crown,
  BookOpen,
  Search,
  ArrowLeft,
  GraduationCap,
  Building2,
  PenTool,
  Briefcase,
  Globe,
  FileText,
  Trophy,
  Target,
  Zap,
  Hash,
  Clock,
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
  { name: "Grade 6 Exams", description: "Comprehensive exams for Grade 6 students", icon: <GraduationCap className="w-10 h-10" />, exam_count: 4 },
  { name: "Grade 8 Exams", description: "Advanced exams for Grade 8 students", icon: <GraduationCap className="w-10 h-10" />, exam_count: 4 },
  { name: "Grade 12 Exams", description: "Final year exams for Grade 12 students", icon: <GraduationCap className="w-10 h-10" />, exam_count: 4 },
  { name: "COC Exams", description: "Certificate of Competency exams", icon: <Building2 className="w-10 h-10" />, exam_count: 4 },
  { name: "Exit Exams", description: "National exit exams including EUEE", icon: <PenTool className="w-10 h-10" />, exam_count: 4 },
  { name: "Job Exams", description: "Employment and placement exams", icon: <Briefcase className="w-10 h-10" />, exam_count: 4 },
  { name: "GAT Exams", description: "General Aptitude Test exams", icon: <Globe className="w-10 h-10" />, exam_count: 4 },
];

function getCategoryIcon(name: string) {
  const l = name.toLowerCase();
  if (l.includes("grade 6") || l.includes("grade 8") || l.includes("grade 12")) return <GraduationCap className="w-10 h-10" />;
  if (l.includes("coc")) return <Building2 className="w-10 h-10" />;
  if (l.includes("exit")) return <PenTool className="w-10 h-10" />;
  if (l.includes("job")) return <Briefcase className="w-10 h-10" />;
  if (l.includes("gat")) return <Globe className="w-10 h-10" />;
  return <BookOpen className="w-10 h-10" />;
}

function getDifficulty(name: string) {
  const l = name.toLowerCase();
  if (l.includes("grade 6")) return { label: "Beginner", color: "bg-green-100 text-green-700", level: 1 };
  if (l.includes("grade 8")) return { label: "Intermediate", color: "bg-blue-100 text-blue-700", level: 2 };
  if (l.includes("grade 12")) return { label: "Advanced", color: "bg-orange-100 text-orange-700", level: 3 };
  if (l.includes("exit") || l.includes("euee")) return { label: "Expert", color: "bg-red-100 text-red-700", level: 4 };
  if (l.includes("gat")) return { label: "Aptitude", color: "bg-purple-100 text-purple-700", level: 4 };
  if (l.includes("job")) return { label: "Professional", color: "bg-indigo-100 text-indigo-700", level: 3 };
  if (l.includes("coc")) return { label: "Certificate", color: "bg-amber-100 text-amber-700", level: 2 };
  return { label: "Mixed", color: "bg-gray-100 text-gray-700", level: 2 };
}

export default function PremiumStudentDashboard() {
  const { user, isLoggedIn } = useAuth();
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [exams, setExams] = useState<any[]>([]);
  const [examsLoading, setExamsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [leaderboard, setLeaderboard] = useState<any[]>([]);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        const [catsRes, lbRes] = await Promise.allSettled([
          apiClient.index.getCategories(),
          apiClient.leaderboard.getAllTime(),
        ]);
        // Categories
        if (catsRes.status === "fulfilled") {
          const data = (catsRes.value as any)?.data || catsRes.value;
          if (Array.isArray(data) && data.length > 0) {
            setCategories(data.map((cat: any) => ({ ...cat, icon: getCategoryIcon(cat.name || "") })));
          } else {
            setCategories(FALLBACK_CATEGORIES);
          }
        } else {
          setCategories(FALLBACK_CATEGORIES);
        }
        // Leaderboard
        if (lbRes.status === "fulfilled") {
          const lbData = (lbRes.value as any)?.data || lbRes.value;
          setLeaderboard(Array.isArray(lbData) ? lbData.slice(0, 5) : []);
        }
      } catch {
        setCategories(FALLBACK_CATEGORIES);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  useEffect(() => {
    if (!selectedCategory) { setExams([]); return; }
    const fetchExams = async () => {
      try {
        setExamsLoading(true);
        const slug = selectedCategory.toLowerCase().replace(/\s+/g, "-").replace(/exams?$/, "").replace(/-$/, "");
        const res = await apiClient.student.getExamsByCategory(slug);
        const data = (res as any)?.data || (res as any)?.exams || [];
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
    (exam) => !searchTerm || exam.name?.toLowerCase().includes(searchTerm.toLowerCase()) || exam.exam_title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar isLoggedIn={isLoggedIn} />
      <div className="flex-1 pt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Welcome Header */}
          <div className="bg-gradient-to-r from-[#594fb6] to-[#463c9b] rounded-2xl p-8 mb-8 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Crown className="w-8 h-8 text-yellow-300" />
              <h1 className="text-3xl font-bold">Welcome back, {user?.name}!</h1>
            </div>
            <p className="text-white/80">You have unlimited access to all exams and features</p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Link href="/quizzes" className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md border border-gray-200 hover:border-[#594fb6] transition">
              <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center"><Zap className="w-5 h-5 text-yellow-600" /></div>
              <div><div className="font-semibold text-gray-900 text-sm">Quizzes</div><div className="text-xs text-gray-500">Daily challenges</div></div>
            </Link>
            <Link href="/student/performance" className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md border border-gray-200 hover:border-[#594fb6] transition">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><Target className="w-5 h-5 text-green-600" /></div>
              <div><div className="font-semibold text-gray-900 text-sm">Performance</div><div className="text-xs text-gray-500">Your analytics</div></div>
            </Link>
            <Link href="/short-notes" className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md border border-gray-200 hover:border-[#594fb6] transition">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><FileText className="w-5 h-5 text-blue-600" /></div>
              <div><div className="font-semibold text-gray-900 text-sm">Notes</div><div className="text-xs text-gray-500">Study materials</div></div>
            </Link>
            <Link href="/student/study-plan" className="flex items-center gap-3 p-4 bg-white rounded-xl shadow-sm hover:shadow-md border border-gray-200 hover:border-[#594fb6] transition">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center"><BookOpen className="w-5 h-5 text-purple-600" /></div>
              <div><div className="font-semibold text-gray-900 text-sm">Study Plan</div><div className="text-xs text-gray-500">Your schedule</div></div>
            </Link>
          </div>

          {/* Main Content + Sidebar */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Left: Categories or Exams */}
            <div className="lg:col-span-3">
              {!selectedCategory ? (
                <>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Exam Categories</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {categories.map((category) => {
                      const diff = getDifficulty(category.name);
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
                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${diff.color}`}>
                              {diff.label}
                            </span>
                          </div>
                          <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-[#594fb6] transition-colors">{category.name}</h3>
                          <p className="text-gray-600 text-sm mb-4 leading-relaxed line-clamp-2">{category.description}</p>
                          <div className="flex items-center gap-4 mb-4 text-xs text-gray-500">
                            {category.exam_count && (
                              <div className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /><span>{category.exam_count} exams</span></div>
                            )}
                            {category.total_questions && (
                              <div className="flex items-center gap-1"><Hash className="w-3.5 h-3.5" /><span>{category.total_questions} questions</span></div>
                            )}
                            {category.avg_duration && (
                              <div className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /><span>{category.avg_duration} min avg</span></div>
                            )}
                          </div>
                          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                            <div className="flex items-center gap-1 text-[#594fb6] group-hover:translate-x-2 transition-transform">
                              <span className="text-sm font-medium">Explore</span>
                              <ArrowLeft className="w-4 h-4 rotate-180" />
                            </div>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((dot) => (
                                <div key={dot} className={`w-1.5 h-1.5 rounded-full ${dot <= diff.level ? "bg-[#594fb6]" : "bg-gray-200"}`} />
                              ))}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-6">
                    <button onClick={() => { setSelectedCategory(null); setSearchTerm(""); }} className="flex items-center gap-2 text-[#594fb6] hover:text-[#463c9b] font-medium">
                      <ArrowLeft className="w-5 h-5" />Back to Categories
                    </button>
                    <div className="flex-1 w-full sm:w-auto relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input type="text" placeholder="Search exams..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/50 focus:border-[#594fb6]" />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">{selectedCategory}</h2>
                  {examsLoading ? (
                    <div className="flex justify-center py-12"><Loader /></div>
                  ) : filteredExams.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {filteredExams.map((exam) => (
                        <Link key={exam.id} href={`/student/exam/${exam.id}/select-mode`}
                          className="block bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg border border-gray-200 hover:border-[#594fb6] transition group">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-[#594fb6]/10 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition">
                              <BookOpen className="w-6 h-6 text-[#594fb6]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-bold text-gray-900 mb-1 group-hover:text-[#594fb6] transition truncate">{exam.name || exam.exam_title || "Untitled Exam"}</h3>
                              {exam.description && <p className="text-sm text-gray-600 line-clamp-2 mb-3">{exam.description}</p>}
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                {exam.question_count && <span>{exam.question_count} questions</span>}
                                {exam.duration && <span>{exam.duration} min</span>}
                                {exam.difficulty && <span className="px-2 py-0.5 bg-[#594fb6]/10 text-[#594fb6] rounded-full">{exam.difficulty}</span>}
                              </div>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">{searchTerm ? "No exams match your search" : "No exams available in this category yet"}</p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Right Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-6">
                {/* Leaderboard Widget */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="bg-gradient-to-r from-[#594fb6] to-[#463c9b] p-4">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-yellow-300" />
                      <h3 className="font-bold text-white">Leaderboard</h3>
                    </div>
                  </div>
                  <div className="p-4">
                    {leaderboard.length > 0 ? (
                      <div className="space-y-3">
                        {leaderboard.map((entry: any, index: number) => {
                          const name = entry.name || entry.user?.name || "Student";
                          const points = entry.points || entry.score || entry.total_points || 0;
                          const isMe = entry.user?.id === user?.id || entry.user_id === user?.id;
                          return (
                            <div key={entry.id || index} className={`flex items-center gap-3 p-3 rounded-xl transition ${isMe ? "bg-[#594fb6]/10 border border-[#594fb6]/20" : "bg-gray-50 hover:bg-gray-100"}`}>
                              <span className="text-lg w-8 text-center">{index < 3 ? medals[index] : `${index + 1}`}</span>
                              <div className="flex-1 min-w-0">
                                <p className={`text-sm font-semibold truncate ${isMe ? "text-[#594fb6]" : "text-gray-900"}`}>
                                  {name.split(" ")[0]}{isMe && <span className="text-xs text-[#594fb6]/70 ml-1">(You)</span>}
                                </p>
                              </div>
                              <span className="text-sm font-bold text-[#594fb6] whitespace-nowrap">{Number(points).toLocaleString()} pts</span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-sm text-center py-4">No leaderboard data yet</p>
                    )}
                    <Link href="/student/leaderboard" className="block mt-4 text-center text-sm font-semibold text-[#594fb6] hover:text-[#463c9b] transition">
                      View Full Leaderboard →
                    </Link>
                  </div>
                </div>

                {/* Quick Links Widget */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
                  <h3 className="font-bold text-gray-900 mb-3">Quick Links</h3>
                  <div className="space-y-2">
                    <Link href="/quizzes" className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition text-sm text-gray-700">
                      <Zap className="w-4 h-4 text-yellow-500" /><span>Daily Quizzes</span>
                    </Link>
                    <Link href="/student/performance" className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition text-sm text-gray-700">
                      <Target className="w-4 h-4 text-green-500" /><span>My Performance</span>
                    </Link>
                    <Link href="/short-notes" className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition text-sm text-gray-700">
                      <FileText className="w-4 h-4 text-blue-500" /><span>Study Notes</span>
                    </Link>
                    <Link href="/student/profile" className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition text-sm text-gray-700">
                      <Crown className="w-4 h-4 text-purple-500" /><span>My Profile</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
