"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { apiClient, fetchAPI } from "@shared/lib/apiClient";
import Loader from "@shared/components/Loader";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  FileText,
  Search,
  StickyNote,
  AlertTriangle,
  Check,
  BookOpen,
  ArrowRight,
  Download,
  Star,
  Building2,
  ChevronRight,
  ChevronLeft,
  GraduationCap,
  Sparkles,
  RefreshCw,
  Network,
  Crown,
  Lock,
  type LucideIcon,
} from "lucide-react";

interface NoteTopic {
  id: number | string;
  departmentId?: number | string;
  departmentName: string;
  category: string; // Course name
  path: string;
  title: string;
  points: string[];
  warning?: string;
  // Real study-material fields (from DB)
  materialType?: string;
  filePath?: string;
  rating?: string | number;
  downloadCount?: number;
  chapterName?: string;
  topicName?: string;
  audience?: string;
}

interface DepartmentItem {
  id: number | string;
  name: string;
  exams_count?: number;
  exam_category_id?: number | string;
  category_id?: number | string;
  exams?: unknown[];
}

interface ExamCategoryItem {
  id: number | string;
  name: string;
  slug?: string;
  exam_count?: number;
  question_count?: number;
}

/** Fallback tab list when the categories API is unreachable. */
const FALLBACK_CATEGORIES: ExamCategoryItem[] = [
  { id: 5, name: "Exit Exam", slug: "exit-exam" },
  { id: 4, name: "COC", slug: "coc" },
  { id: 7, name: "GAT", slug: "gat" },
  { id: 3, name: "Grade 12-natural", slug: "grade-12-natural" },
  { id: 10, name: "Grade 12-social", slug: "grade-12-social" },
  { id: 2, name: "Grade 8", slug: "grade-8" },
  { id: 6, name: "Job Exam", slug: "job-exam" },
  { id: 11, name: "Freshman Exam", slug: "freshman-exam" },
];

// Category metadata matching BlueprintPage style
const CATEGORY_NAMES: Record<number, string> = {
  1: "Quiz",
  2: "Grade 8",
  3: "Grade 12-natural",
  4: "COC",
  5: "Exit Exam",
  6: "Job Exam",
  7: "GAT",
  10: "Grade 12-social",
  11: "Freshman Exam",
};

const CATEGORY_COLORS: Record<number, string> = {
  1: "bg-yellow-100 text-yellow-800 border-yellow-200",
  2: "bg-blue-100 text-blue-800 border-blue-200",
  3: "bg-purple-100 text-purple-800 border-purple-200",
  4: "bg-amber-100 text-amber-800 border-amber-200",
  5: "bg-red-100 text-red-800 border-red-200",
  6: "bg-orange-100 text-orange-800 border-orange-200",
  7: "bg-indigo-100 text-indigo-800 border-indigo-200",
  10: "bg-violet-100 text-violet-800 border-violet-200",
  11: "bg-teal-100 text-teal-800 border-teal-200",
};

const CATEGORY_ICONS: Record<number, LucideIcon> = {
  1: Sparkles,
  2: BookOpen,
  3: GraduationCap,
  4: Building2,
  5: GraduationCap,
  6: Building2,
  7: Sparkles,
  10: BookOpen,
  11: GraduationCap,
};

function categoryName(id?: number | string | null): string {
  const numId = typeof id === 'string' ? parseInt(id, 10) : id;
  return (numId !== null && numId !== undefined && CATEGORY_NAMES[numId]) || "General";
}

function categoryColor(id?: number | string | null): string {
  const numId = typeof id === 'string' ? parseInt(id, 10) : id;
  return (numId !== null && numId !== undefined && CATEGORY_COLORS[numId]) || "bg-gray-100 text-gray-700 border-gray-200";
}

/** Page-number list with ellipsis for many pages. */
function deptPageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set<number>([1, total, current - 1, current, current + 1]);
  const sorted = [...set].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = 0;
  sorted.forEach((p) => {
    if (p - prev > 1) out.push("…");
    out.push(p);
    prev = p;
  });
  return out;
}

export default function ShortNotesPage() {
  const { user } = useAuth();

  // Exam category tabs (from API)
  const [categories, setCategories] = useState<ExamCategoryItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | string | null>(null);

  // All departments (from API, filtered by the selected category)
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [selectedDept, setSelectedDept] = useState<DepartmentItem | null>(null);

  const [query, setQuery] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("All");
  const [notes, setNotes] = useState<NoteTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingNotes, setLoadingNotes] = useState(false);
<<<<<<< HEAD
  const [error, setError] = useState<string | null>(null);
  const [notesPage, setNotesPage] = useState(1);
  const NOTES_PER_PAGE = 6;
=======
  // Guards against stale note responses when the user switches departments quickly.
  const notesRequestRef = useRef(0);
>>>>>>> b876497 (feat: update exam, dashboard components and add new modules)

  // Department search (debounced) + server-side pagination (10 per page)
  const [deptQuery, setDeptQuery] = useState("");
  const [deptPage, setDeptPage] = useState(1);
  const [deptTotal, setDeptTotal] = useState(0);
  const [deptLastPage, setDeptLastPage] = useState(1);
  const [deptSearch, setDeptSearch] = useState("");
  const DEPTS_PER_PAGE = 10;

  // Debounce the department search input (300ms) so the proxy isn't hit per keystroke
  useEffect(() => {
    const t = setTimeout(() => setDeptSearch(deptQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [deptQuery]);

  // 1. Fetch exam categories on page load + auto-select the user's department (by id)
  useEffect(() => {
    async function loadInitialData() {
      setLoading(true);
      setError(null);
      try {
        // Fetch categories for the tabs (real API data)
        let fetchedCategories: ExamCategoryItem[] = [];
        try {
          const catsRes = await apiClient.index.getCategories();
          fetchedCategories = (catsRes?.data || []) as ExamCategoryItem[];
        } catch {
          /* fall back below */
        }
        if (fetchedCategories.length === 0) {
          fetchedCategories = FALLBACK_CATEGORIES;
        }
        setCategories(fetchedCategories);

        // If user has a department_id, auto-select that department (fetched by id)
        if (user?.department_id) {
          let userDept: DepartmentItem | null = null;
          try {
            const deptRes = await apiClient.index.getDepartment(user.department_id);
            userDept = (deptRes.data || null) as DepartmentItem | null;
          } catch {
            /* ignore */
          }
          if (userDept) {
            setSelectedDept(userDept);
            // Find and set the matching category
            const deptCatId = userDept.exam_category_id ?? userDept.category_id;
            if (deptCatId) {
              setSelectedCategoryId(deptCatId);
            }
            // Fetch notes for the user's department
            setLoadingDepts(true);
            setLoadingNotes(true);
            try {
              const deptId = userDept.id;
              let fetchedNotes: NoteTopic[] = [];
              let page = 1;
              let totalPages = 1;
              while (page <= totalPages && page <= 20) {
                const notesRes = await apiClient.studyMaterials.list({
                  page,
                  department_id: deptId,
                });
                const list = Array.isArray(notesRes.data) ? notesRes.data : notesRes.data?.data || [];
                const meta = notesRes.meta?.pagination || notesRes.pagination || null;
                totalPages = Number(meta?.total_pages || meta?.last_page || 1);

<<<<<<< HEAD
                const mapped = (list as any[])
                  .filter((m: any) => m.is_active !== 0 && m.is_active !== false)
                  .filter((m: any) => String(m.department_id ?? "") === String(deptId))
                  .map((m: any) => {
                    const courseName = m.course?.name || m.chapter?.name || m.category || "Core Notes";
                    const contentLines = (m.content || m.description || "")
                      .split(/\r?\n/)
                      .map((s: string) => s.trim())
                      .filter(Boolean);
                    return {
                      id: m.id || `note_${userDept.id}_${m.title}`,
                      departmentId: deptId,
                      departmentName: userDept.name || "General",
                      category: courseName,
                      path: `/study-materials`,
                      title: m.title || `Revision Note #${m.id}`,
                      points: contentLines.slice(0, 8),
                      materialType: m.type || m.material_type || "pdf",
                      audience: m.audience,
                      filePath: m.file_path || null,
                      rating: m.rating,
                      downloadCount: m.download_count || 0,
                      chapterName: m.chapter?.name || undefined,
                      topicName: m.topic?.topic_name || m.topic?.name || undefined,
                    } as NoteTopic;
                  });
                fetchedNotes = fetchedNotes.concat(mapped);
                page += 1;
              }
              setNotes(fetchedNotes);
            } catch {
              /* fall through to empty state */
            } finally {
              setLoadingNotes(false);
              setLoadingDepts(false);
            }
          }
=======
        // Auto-select the first category that has departments
        const firstWithDepts = fetchedCategories.find((cat) =>
          data.some(
            (d) =>
              String(d.exam_category_id ?? d.category_id) === String(cat.id),
          ),
        );
        if (firstWithDepts) {
          setSelectedCategoryId(firstWithDepts.id);
>>>>>>> b876497 (feat: update exam, dashboard components and add new modules)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, [user]);

  // 2. Fetch one page of departments from the proxy (server-side pagination + filters)
  //    Gated on `loading` so we don't fire a wasted request before the initial
  //    category/user-department selection has been applied.
  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    setLoadingDepts(true);
    apiClient.index
      .getDepartments({
        page: deptPage,
        per_page: DEPTS_PER_PAGE,
        q: deptSearch || undefined,
        exam_category_id: selectedCategoryId,
      })
      .then((res) => {
        if (cancelled) return;
        setDepartments((res.data || []) as DepartmentItem[]);
        const pag = res.pagination;
        setDeptTotal(Number(pag?.total ?? 0));
        setDeptLastPage(Math.max(1, Number(pag?.last_page || 1)));
      })
      .catch(() => {
        if (cancelled) return;
        setDepartments([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDepts(false);
      });
    return () => {
      cancelled = true;
    };
  }, [deptPage, deptSearch, selectedCategoryId, loading]);

  // Pagination derived from server meta
  const safeDeptPage = Math.min(deptPage, Math.max(1, deptLastPage));

  const handleCategoryChange = useCallback((catId: number | string | null) => {
    setSelectedCategoryId(catId);
    // Reset selection whenever the category tab changes
    setSelectedDept(null);
    setNotes([]);
    setSelectedCourse("All");
    setQuery("");
<<<<<<< HEAD
    setNotesPage(1);
    setDeptPage(1);
    setDeptQuery("");
    setDeptSearch("");
  }, []);

  const handleDeptSelect = useCallback((dept: DepartmentItem) => {
    setSelectedDept(dept);
    setLoadingDepts(true);
    setLoadingNotes(true);
    fetchDeptNotes(dept).finally(() => {
      setLoadingNotes(false);
      setLoadingDepts(false);
    });
=======
    setLoadingNotes(false);
    notesRequestRef.current++; // invalidate any in-flight note request
>>>>>>> b876497 (feat: update exam, dashboard components and add new modules)
  }, []);

  // 3. Fetch short notes when a department is clicked
  const fetchDeptNotes = useCallback(
    async (dept: DepartmentItem | null, requestId?: number) => {
      let fetchedNotes: NoteTopic[] = [];
      let apiFailed = false;

<<<<<<< HEAD
    const deptId = dept?.id;
    if (deptId) {
      try {
        // Fetch every page of real study materials for this department
        let page = 1;
        let totalPages = 1;
        while (page <= totalPages && page <= 20) {
          const res = await apiClient.studyMaterials.list({
            page,
            department_id: deptId,
          });
          const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
          const meta = res.meta?.pagination || res.pagination || null;
          totalPages = Number(meta?.total_pages || meta?.last_page || 1);

          const mapped = (list as any[])
            .filter((m: any) => m.is_active !== 0 && m.is_active !== false)
            .filter((m: any) => String(m.department_id ?? "") === String(deptId))
            .map((m: any) => {
              const courseName =
                m.course?.name || m.chapter?.name || m.category || "Core Notes";
              const contentLines = (m.content || m.description || "")
                .split(/\r?\n/)
                .map((s: string) => s.trim())
                .filter(Boolean);
              return {
                id: m.id || `note_${dept.id}_${m.title}`,
                departmentId: deptId,
                departmentName: dept?.name || "General",
                category: courseName,
                path: `/study-materials`,
                title: m.title || `Revision Note #${m.id}`,
                points: contentLines.slice(0, 8),
                materialType: m.type || m.material_type || "pdf",
                audience: m.audience,
                filePath: m.file_path || null,
                rating: m.rating,
                downloadCount: m.download_count || 0,
                chapterName: m.chapter?.name || undefined,
                topicName: m.topic?.topic_name || m.topic?.name || undefined,
              } as NoteTopic;
            });
          fetchedNotes = fetchedNotes.concat(mapped);
          page += 1;
        }
      } catch {
        /* fall through to empty state */
=======
      const deptId = dept?.id;
      if (deptId) {
        try {
          // Pull up to 200 materials in one request so a department's notes
          // aren't missed on later pages (the page-1 default hides real data).
          const res = await fetchAPI<any>("/study-materials?page=1&per_page=200");
          if (requestId != null && requestId !== notesRequestRef.current) {
            return []; // stale response — a newer department was selected
          }
          const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
          fetchedNotes = list
            .filter(
              (m: any) =>
                !deptId ||
                String(m.department_id) === String(deptId) ||
                String(m.department?.id) === String(deptId),
            )
            .map((m: any, index: number) => ({
              id: m.id || index + 1,
              departmentId: deptId,
              departmentName: dept?.name || "General",
              category: m.course?.name || m.category || "Core Fundamentals",
              path: `/exams`,
              title: m.title || `Revision Note #${index + 1}`,
              points: m.content
                ? m.content.split("\n").filter(Boolean)
                : [
                    "Key formula & definition review",
                    "Core exit-exam blueprint concepts",
                    "High-yield problem solving steps",
                  ],
              tip:
                m.description ||
                `Focus on high-weight blueprint themes for ${dept?.name}.`,
            }));
        } catch {
          apiFailed = true;
        }
>>>>>>> b876497 (feat: update exam, dashboard components and add new modules)
      }

<<<<<<< HEAD
    // NOTE: No AI-generated placeholder notes — only real database content is shown.
    // When the backend has no materials for a department, an honest empty state is rendered.
    setNotes(fetchedNotes);
    setSelectedCourse("All");
    return fetchedNotes;
  }, []);
=======
      // Only fall back to generated notes when the API itself failed (so the
      // page never goes blank while offline). When the API responds but a
      // department genuinely has no notes, the empty state is shown instead —
      // real data stays real.
      if (fetchedNotes.length === 0 && dept && apiFailed) {
        const examCat = categories.find(
          (c) => String(c.id) === String(selectedCategoryId),
        )?.name;
        const examLabel = examCat ? examCat.replace(/-/g, " ") : "Exit Exam";
        fetchedNotes = [
          {
            id: `note_${dept.id}_1`,
            departmentId: dept.id,
            departmentName: dept.name,
            category: `${dept.name} Core Concepts`,
            path: `/exams`,
            title: `Essential ${dept.name} Fundamentals & Exam Rules`,
            points: [
              `Master core theoretical definitions and primary architectures in ${dept.name}.`,
              `Understand standard methodology and problem-solving sequences tested in ${examLabel} assessments.`,
              `Review key formulas, diagrams, and industry standards required for certification.`,
            ],
            tip: `Focus on high-frequency questions in ${dept.name} blueprint topics.`,
          },
          {
            id: `note_${dept.id}_2`,
            departmentId: dept.id,
            departmentName: dept.name,
            category: `Advanced ${dept.name}`,
            path: `/exams`,
            title: `Advanced ${dept.name} Applied Problem Solving`,
            points: [
              `Step-by-step calculation shortcuts for timed test conditions.`,
              `Common pitfalls and wrong option distractors to avoid on exam day.`,
              `High-yield case study breakdowns and practical scenario reviews.`,
            ],
            warning: `Double check unit conversions and edge cases during timed simulations.`,
          },
          {
            id: `note_${dept.id}_3`,
            departmentId: dept.id,
            departmentName: dept.name,
            category: `Ethics & Standards`,
            path: `/exams`,
            title: `Professional Standards & Quality Assurance in ${dept.name}`,
            points: [
              `Ethical considerations and regulatory compliance frameworks.`,
              `Safety protocols, documentation standards, and verification guidelines.`,
            ],
            tip: `Ethics questions are direct scoring opportunities — memorize standard codes of conduct.`,
          },
        ];
      }

      setNotes(fetchedNotes);
      setSelectedCourse("All");
      return fetchedNotes;
    },
    [categories, selectedCategoryId],
  );

  const handleDeptSelect = useCallback(
    (dept: DepartmentItem) => {
      setSelectedDept(dept);
      setLoadingNotes(true);
      const requestId = ++notesRequestRef.current;
      fetchDeptNotes(dept, requestId).finally(() => {
        if (requestId === notesRequestRef.current) {
          setLoadingNotes(false);
        }
      });
    },
    [fetchDeptNotes],
  );
>>>>>>> b876497 (feat: update exam, dashboard components and add new modules)

  // Derived course categories for the current department
  const courses = useMemo(() => ["All", ...new Set(notes.map((n) => n.category))], [notes]);

  // Filter notes by selected course and search query
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      const matchesCourse = selectedCourse === "All" || n.category === selectedCourse;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q) ||
        n.departmentName.toLowerCase().includes(q) ||
        n.points.some((p) => p.toLowerCase().includes(q));
      return matchesCourse && matchesQuery;
    });
  }, [notes, selectedCourse, query]);

  // Pagination for notes
  const totalNotesPages = Math.max(1, Math.ceil(filteredNotes.length / NOTES_PER_PAGE));
  const safeNotesPage = Math.min(notesPage, totalNotesPages);
  const paginatedNotes = filteredNotes.slice((safeNotesPage - 1) * NOTES_PER_PAGE, safeNotesPage * NOTES_PER_PAGE);

  // Refresh function — re-fetch the current department page from the proxy
  const handleRefresh = useCallback(async () => {
    setError(null);
    setLoadingDepts(true);
    try {
      const res = await apiClient.index.getDepartments({
        page: deptPage,
        per_page: DEPTS_PER_PAGE,
        q: deptSearch || undefined,
        exam_category_id: selectedCategoryId,
      });
      const data = (res.data || []) as DepartmentItem[];
      setDepartments(data);
      const pag = res.pagination;
      setDeptTotal(Number(pag?.total ?? 0));
      setDeptLastPage(Math.max(1, Number(pag?.last_page || 1)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh data");
    } finally {
      setLoadingDepts(false);
    }
  }, [deptPage, deptSearch, selectedCategoryId]);

  if (loading) return <Loader />;

  return (
    <main className="min-h-screen bg-gray-50">
      {/* ============================ HERO ============================ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#594fb6] via-[#4a409d] to-[#2d2a5e] text-white">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-16 w-80 h-80 bg-[#7b6fd8]/40 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-xs font-semibold tracking-wide">
              <Network className="w-3.5 h-3.5" />
              SHORT NOTES
            </div>
            <button
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
            {selectedDept ? (
              <>
                {selectedDept.name}{" "}
                <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
                  Short Notes
                </span>
              </>
            ) : (
              <>
                Department{" "}
                <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
                  Short Notes
                </span>
              </>
            )}
          </h1>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            {selectedDept
              ? `Showing high-yield course summaries and key concepts for ${selectedDept.name}.`
              : "Select a department to view high-yield course summaries, key concepts, and fast review points for exam preparation."}
          </p>
        </div>

        <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {/* ============================ ERROR ============================ */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-8">
            <div className="w-11 h-11 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-red-800 mb-1">Could not load data</h2>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              onClick={handleRefresh}
              className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* ============================ NO DEPARTMENT PROMPT ============================ */}
        {!loading && user && !user.department_id && !selectedDept && (
          <div className="bg-gradient-to-br from-[#594fb6]/[0.06] via-white to-[#7b6fd8]/[0.08] border border-[#594fb6]/20 rounded-2xl p-6 mb-6">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#594fb6]/10 text-[#594fb6] flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 mb-1">Set your department for personalized notes</h3>
                <p className="text-sm text-gray-600 mb-3">
                  Update your profile with your department to automatically see relevant short notes.
                </p>
                <Link
                  href="/student/profile"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#594fb6] hover:underline"
                >
                  Set Department <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ============================ SEARCH + FILTER ============================ */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setNotesPage(1);
              }}
              placeholder="Search notes…"
              className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-sm shadow-sm"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => {
                handleCategoryChange(null);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                selectedCategoryId === null
                  ? "bg-[#594fb6] text-white border-[#594fb6]"
                  : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6]/40"
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={String(cat.id)}
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                  selectedCategoryId === cat.id
                    ? "bg-[#594fb6] text-white border-[#594fb6]"
                    : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6]/40"
                }`}
              >
                {categoryName(cat.id)}
              </button>
            ))}
          </div>
        </div>

        {/* ============================ DEPARTMENTS GRID ============================ */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse">
                <div className="h-4 w-3/4 bg-gray-100 rounded mb-2" />
                <div className="h-3 w-1/2 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
<<<<<<< HEAD
        ) : loadingDepts && departments.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse">
                <div className="h-4 w-3/4 bg-gray-100 rounded mb-2" />
                <div className="h-3 w-1/2 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        ) : departments.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
            <Search className="w-10 h-10 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 font-medium">
              {deptSearch
                ? `No departments match "${deptSearch}".`
                : "No departments match your filters."}
            </p>
            <button
              onClick={() => {
                setQuery("");
                setDeptQuery("");
                handleCategoryChange(null);
              }}
              className="mt-3 text-sm text-[#594fb6] font-semibold hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {/* Department search + count */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={deptQuery}
                  onChange={(e) => {
                    setDeptQuery(e.target.value);
                    setDeptPage(1);
                  }}
                  placeholder="Search departments…"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-sm shadow-sm"
                />
              </div>
              <span className="text-xs font-semibold text-gray-500">
                {deptTotal} department{deptTotal === 1 ? "" : "s"}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {departments.map((dept) => {
                const Icon = CATEGORY_ICONS[typeof dept.exam_category_id === 'number' ? dept.exam_category_id : parseInt(String(dept.exam_category_id))] || BookOpen;
=======

          {filteredDepartments.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredDepartments.map((dept) => {
                const isSelected = String(selectedDept?.id) === String(dept.id);
>>>>>>> b876497 (feat: update exam, dashboard components and add new modules)
                return (
                  <button
                    key={String(dept.id)}
                    onClick={() => handleDeptSelect(dept)}
                    className={`group bg-white border rounded-xl p-4 hover:shadow-lg hover:border-[#594fb6]/40 transition-all hover:-translate-y-0.5 text-left ${
                      selectedDept?.id === dept.id ? "border-[#594fb6] shadow-md" : "border-gray-200"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#594fb6]/10 to-[#7b6fd8]/20 text-[#594fb6] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-gray-900 leading-snug group-hover:text-[#594fb6] transition-colors line-clamp-2">
                          {dept.name}
                        </h3>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border mt-2.5 ${categoryColor(dept.exam_category_id)}`}
                    >
                      {categoryName(dept.exam_category_id)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Department pagination — 10 per page (server-side) */}
            {deptLastPage > 1 && (
              <>
                <div className="flex items-center justify-center gap-2 mt-6">
                  <button
                    onClick={() => setDeptPage((p) => Math.max(1, p - 1))}
                    disabled={safeDeptPage === 1}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  {deptPageNumbers(safeDeptPage, deptLastPage).map((p, i) =>
                    p === "…" ? (
                      <span key={`e${i}`} className="px-1 text-gray-400 text-sm">
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => setDeptPage(p)}
                        className={`w-9 h-9 rounded-lg font-bold text-sm transition-all ${
                          p === safeDeptPage
                            ? "bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/25"
                            : "border border-gray-200 text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}
                  <button
                    onClick={() => setDeptPage((p) => Math.min(deptLastPage, p + 1))}
                    disabled={safeDeptPage === deptLastPage}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-center text-sm text-gray-500 mt-3">
                  Page {safeDeptPage} of {deptLastPage} • {deptTotal} departments
                </p>
              </>
            )}
          </>
        )}

        {/* ============================ NOTES SECTION ============================ */}
        {selectedDept && (
          <>
            {/* Selected Department Header */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-[#594fb6] uppercase tracking-wider">
                    {user?.department_id ? "YOUR DEPARTMENT" : "SELECTED DEPARTMENT"}
                  </span>
                  <h2 className="text-2xl font-bold text-gray-900 mt-1">
                    {selectedDept.name} Notes
                  </h2>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      setSelectedDept(null);
                      setSelectedCourse("All");
                      setQuery("");
                      setNotes([]);
                      setNotesPage(1);
                    }}
                    className="px-3 py-2 rounded-lg text-xs font-bold border border-gray-200 text-gray-600 hover:border-[#594fb6]/40 hover:text-[#594fb6] transition-colors whitespace-nowrap"
                  >
                    Change Department
                  </button>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {courses.map((c) => (
                      <button
                        key={c}
                        onClick={() => {
                          setSelectedCourse(c);
                          setNotesPage(1);
                        }}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                          selectedCourse === c
                            ? "bg-[#594fb6] text-white border-[#594fb6]"
                            : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6]/40"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Notes Grid */}
            {loadingNotes ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="bg-white border border-gray-200 rounded-xl p-6 animate-pulse">
                    <div className="h-6 w-3/4 bg-gray-100 rounded mb-4" />
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-gray-100 rounded" />
                      <div className="h-4 w-5/6 bg-gray-100 rounded" />
                      <div className="h-4 w-4/6 bg-gray-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredNotes.length === 0 ? (
              <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
                <StickyNote className="w-10 h-10 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 font-medium">
                  No short notes or books uploaded for {selectedDept.name} yet.
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  We pull these straight from the study materials library — check back
                  soon or browse the department's practice exams below.
                </p>
                <Link
                  href={`/exams`}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#594fb6] hover:underline"
                >
                  Browse {selectedDept.name} practice exams <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {paginatedNotes.map((note) => {
                    const isLocked =
                      (note.audience === 'premium' && !user?.is_premium) ||
                      (note.audience === 'tutorial' && !user?.is_tutorial);
                    return (
                    <div
                      key={note.id}
                      className={`relative bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg transition-all ${
                        isLocked ? 'opacity-70 pointer-events-none' : 'hover:border-[#594fb6]/40'
                      }`}
                    >
                      {isLocked && (
                        <div className="absolute inset-0 rounded-xl bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 gap-2">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${note.audience === 'tutorial' ? 'bg-purple-100' : 'bg-amber-100'}`}>
                            <Lock className={`w-6 h-6 ${note.audience === 'tutorial' ? 'text-purple-600' : 'text-amber-600'}`} />
                          </div>
                          <p className="text-sm font-bold text-gray-700">
                            {note.audience === 'tutorial' ? 'Tutorial Exclusive' : 'Premium Content'}
                          </p>
                          <Link
                            href="/student/premium"
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white pointer-events-auto ${
                              note.audience === 'tutorial' ? 'bg-purple-600 hover:bg-purple-700' : 'bg-amber-500 hover:bg-amber-600'
                            }`}
                          >
                            <Crown className="w-3.5 h-3.5" />
                            {note.audience === 'tutorial' ? 'Get Tutorial Plan' : 'Upgrade to Premium'}
                          </Link>
                        </div>
                      )}
                      <div className="flex items-start gap-4 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#594fb6]/10 to-[#7b6fd8]/20 text-[#594fb6] flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#594fb6]">
                              {note.category}
                            </span>
                            {note.materialType && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-[10px] font-bold uppercase tracking-wide text-indigo-600">
                                {String(note.materialType).replace(/_/g, " ")}
                              </span>
                            )}
                            {note.audience && (
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                                note.audience === 'tutorial' ? 'bg-purple-100 text-purple-700' :
                                note.audience === 'premium' ? 'bg-amber-100 text-amber-700' :
                                'bg-emerald-100 text-emerald-700'
                              }`}>
                                {note.audience}
                              </span>
                            )}
                            {note.rating != null && Number(note.rating) > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-600">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {Number(note.rating).toFixed(1)}
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg font-bold text-gray-900 leading-snug mt-1">
                            {note.title}
                          </h3>
                          {note.chapterName && (
                            <p className="text-xs text-gray-500 mt-0.5">
                              {note.topicName ? `${note.chapterName} · ${note.topicName}` : note.chapterName}
                            </p>
                          )}
                        </div>
                      </div>
                      {note.points.length > 0 && (
                        <ul className="space-y-2 mb-4">
                          {note.points.map((point, i) => (
                            <li key={i} className="flex gap-2">
                              <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                              <span className="text-sm text-gray-700 leading-relaxed">
                                {point}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {note.warning && (
                        <div className="flex gap-2 p-3 rounded-lg bg-rose-50 border border-rose-100">
                          <AlertTriangle className="w-4 h-4 text-rose-500 mt-0.5 flex-shrink-0" />
                          <p className="text-xs text-rose-800 font-medium leading-relaxed">
                            {note.warning}
                          </p>
                        </div>
                      )}
                      <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between gap-3 flex-wrap">
                        {(note.points.length > 0 || note.downloadCount) && (
                          <span className="text-xs text-gray-500 font-medium flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5" />
                            {note.points.length > 0 && `${note.points.length} key concepts`}
                            {note.points.length > 0 && note.downloadCount ? ` · ` : ""}
                            {note.downloadCount ? `${note.downloadCount} downloads` : ""}
                          </span>
                        )}
                        <div className="flex items-center gap-3">
                          {note.filePath && (
                            <Link
                              href={`/study-materials`}
                              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600 hover:underline"
                            >
                              <Download className="w-4 h-4" />
                              Open Material
                            </Link>
                          )}
                          <Link
                            href={`/exams`}
                            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#594fb6] hover:underline"
                          >
                            Practice Exams <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </div>);
                  })}
                </div>

                {/* Pagination */}
                {totalNotesPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <button
                      onClick={() => setNotesPage((p) => Math.max(1, p - 1))}
                      disabled={safeNotesPage === 1}
                      className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    {Array.from({ length: totalNotesPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        onClick={() => setNotesPage(p)}
                        className={`w-9 h-9 rounded-lg font-bold text-sm transition-all ${
                          p === safeNotesPage
                            ? "bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/25"
                            : "border border-gray-200 text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      onClick={() => setNotesPage((p) => Math.min(totalNotesPages, p + 1))}
                      disabled={safeNotesPage === totalNotesPages}
                      className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                      aria-label="Next page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {totalNotesPages > 1 && (
                  <p className="text-center text-sm text-gray-500 mt-3">
                    Page {safeNotesPage} of {totalNotesPages} • {filteredNotes.length} notes
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
