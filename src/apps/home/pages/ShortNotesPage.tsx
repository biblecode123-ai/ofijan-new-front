"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { apiClient } from "@shared/lib/apiClient";
import Loader from "@shared/components/Loader";
import { useAuth } from "@shared/contexts/AuthContext";
import { useAccessGate } from "@shared/components/AccessGate";
import { evaluateAccess, type AccessContent } from "@shared/lib/accessRules";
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
  ChevronRight,
  ChevronLeft,
  GraduationCap,
  RefreshCw,
  Network,
  Crown,
  Lock,
} from "lucide-react";
import {
  examCategoryColor as categoryColor,
  examCategoryIcon,
  examCategoryName as categoryName,
} from "@shared/lib/examCategories";
import { useExamCategories, type ExamCategoryItem as SharedExamCategoryItem } from "@shared/hooks/useExamCategories";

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

/** Exam-category tab items come from @shared/hooks/useExamCategories
 * (runtime /exam-categories API, bundled EXAM_CATEGORY_LIST as fallback). */
export type { SharedExamCategoryItem as ExamCategoryItem };

// Category metadata (name/color/icon) comes from the shared module
// `@shared/lib/examCategories` — single source of truth for all surfaces.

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
  // Opens the shared lock dialog (profile → department → ownership → premium).
  const { guard } = useAccessGate();

  // Exam category tabs — runtime /exam-categories API with bundled fallback
  const { categories } = useExamCategories();
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | string | null>(null);

  // All departments (from API, filtered by the selected category)
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [selectedDept, setSelectedDept] = useState<DepartmentItem | null>(null);

  const [query, setQuery] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("All");
  const [notes, setNotes] = useState<NoteTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingDepts, setLoadingDepts] = useState(false);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notesPage, setNotesPage] = useState(1);
  const NOTES_PER_PAGE = 6;
  // Guards against stale note responses when the user switches departments quickly.
  const notesRequestRef = useRef(0);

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
        // Category tabs are handled by useExamCategories (runtime API with
        // bundled fallback); this effect only auto-selects the user's
        // department and loads its notes.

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

                const mapped = (list as any[])
                  .filter((m: any) => m.is_active !== 0 && m.is_active !== false)
                  .filter((m: any) => String(m.department_id ?? "") === String(deptId))
                  .map((m: any) => {
                    const courseName = m.course?.name || m.chapter?.name || m.category || "Core Notes";
                    const contentLines = (m.content_bullets?.length ? m.content_bullets : (m.content || m.description || "").split(/\r?\n/))
                      .map((s: string) => String(s).trim())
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
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, [user]);

  // Sync a department-driven category selection once runtime categories load.
  useEffect(() => {
    if (categories.length === 0 || selectedDept === null) return;
    const deptCatId = selectedDept.exam_category_id ?? selectedDept.category_id;
    if (deptCatId != null && selectedCategoryId === null) {
      setSelectedCategoryId(deptCatId);
    }
  }, [categories, selectedDept, selectedCategoryId]);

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
        has_materials: true,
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
    setNotesPage(1);
    setDeptPage(1);
    setDeptQuery("");
    setDeptSearch("");
  }, []);


  // 3. Fetch short notes when a department is clicked
  const fetchDeptNotes = useCallback(
    async (dept: DepartmentItem | null, requestId?: number) => {
      let fetchedNotes: NoteTopic[] = [];

      const deptId = dept?.id;
      if (deptId) {
        try {
          // Fetch every page of real study materials for this department
          let page = 1;
          let totalPages = 1;
          while (page <= totalPages && page <= 20) {
            if (requestId != null && requestId !== notesRequestRef.current) {
              return []; // stale response — a newer department was selected
            }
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
                const contentLines = (m.content_bullets?.length ? m.content_bullets : (m.content || m.description || "").split(/\r?\n/))
                  .map((s: string) => String(s).trim())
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
          /* API unreachable or empty — the honest empty state is rendered below. */
        }
      }

    // NOTE: No AI-generated placeholder notes — only real database content is shown.
    // When the backend has no materials for a department, an honest empty state is rendered.
    if (requestId != null && requestId !== notesRequestRef.current) {
      return []; // stale response — a newer department was selected
    }
    setNotes(fetchedNotes);
    setSelectedCourse("All");
    return fetchedNotes;
  }, []);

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
        has_materials: true,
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
    <main className="min-h-screen bg-mist">
      {/* ============================ HERO — exam-paper grid on royal purple ============================ */}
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
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
            {selectedDept ? `${selectedDept.name} short notes` : "Department short notes"}
          </h1>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            {selectedDept
              ? `Showing high-yield course summaries and key concepts for ${selectedDept.name}.`
              : "Select a department to view high-yield course summaries, key concepts, and fast review points for exam preparation."}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {/* ============================ ERROR ============================ */}
        {error && (
          <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-8">
            <div className="w-11 h-11 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-destructive mb-1">Could not load data</h2>
              <p className="text-sm text-destructive">{error}</p>
            </div>
            <button
              onClick={handleRefresh}
              className="px-4 py-2 bg-destructive text-white rounded-xl text-sm font-semibold hover:bg-destructive/90 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* ============================ NO DEPARTMENT PROMPT ============================ */}
        {!loading && user && !user.department_id && !selectedDept && (
          <div className="bg-white border border-primary/20 rounded-2xl p-6 mb-6">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-ink mb-1">Set your department for personalized notes</h3>
                <p className="text-sm text-ink-soft mb-3">
                  Update your profile with your department to automatically see relevant short notes.
                </p>
                <Link
                  href="/student/profile?focus=academic"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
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
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setNotesPage(1);
              }}
              placeholder="Search notes…"
              className="w-full pl-10 pr-4 py-3 bg-white border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => {
                handleCategoryChange(null);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                selectedCategoryId === null
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-ink-soft border-line hover:border-primary/40"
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
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-ink-soft border-line hover:border-primary/40"
                }`}
              >
                {cat.name || categoryName(cat.id)}
              </button>
            ))}
          </div>
        </div>

        {/* ============================ DEPARTMENTS GRID ============================ */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="bg-white border border-line rounded-xl p-4 animate-pulse">
                <div className="h-4 w-3/4 bg-mist rounded mb-2" />
                <div className="h-3 w-1/2 bg-mist rounded" />
              </div>
            ))}
          </div>
        ) : loadingDepts && departments.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="bg-white border border-line rounded-xl p-4 animate-pulse">
                <div className="h-4 w-3/4 bg-mist rounded mb-2" />
                <div className="h-3 w-1/2 bg-mist rounded" />
              </div>
            ))}
          </div>
        ) : departments.length === 0 ? (
          <div className="bg-white border border-line rounded-2xl p-12 text-center">
            <Search className="w-10 h-10 text-line mx-auto mb-4" />
            <p className="text-ink font-medium">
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
              className="mt-3 text-sm text-primary font-semibold hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {/* Department search + count */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
            <input
              type="text"
              value={deptQuery}
                  onChange={(e) => {
                    setDeptQuery(e.target.value);
                    setDeptPage(1);
                  }}
                  placeholder="Search departments…"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm"
                />
              </div>
              <span className="text-xs font-semibold text-ink-soft">
                {deptTotal} department{deptTotal === 1 ? "" : "s"}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {departments.map((dept) => {
                const Icon = examCategoryIcon(dept.exam_category_id, BookOpen);
                return (
                  <button
                    key={String(dept.id)}
                    onClick={() => handleDeptSelect(dept)}
                    className={`group bg-white border rounded-xl p-4 hover:border-primary/40 transition-all text-left ${
                      selectedDept?.id === dept.id ? "border-primary" : "border-line"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-ink leading-snug group-hover:text-primary transition-colors line-clamp-2">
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
                    className="w-9 h-9 rounded-lg border border-line flex items-center justify-center text-ink-soft hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  {deptPageNumbers(safeDeptPage, deptLastPage).map((p, i) =>
                    p === "…" ? (
                      <span key={`e${i}`} className="px-1 text-ink-soft text-sm">
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => setDeptPage(p)}
                        aria-current={p === safeDeptPage ? "page" : undefined}
                        className={`w-9 h-9 rounded-lg font-bold text-sm transition-all ${
                          p === safeDeptPage
                            ? "bg-primary text-white"
                            : "border border-line text-ink-soft hover:border-primary hover:text-primary"
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}
                  <button
                    onClick={() => setDeptPage((p) => Math.min(deptLastPage, p + 1))}
                    disabled={safeDeptPage === deptLastPage}
                    className="w-9 h-9 rounded-lg border border-line flex items-center justify-center text-ink-soft hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-center text-sm text-ink-soft mt-3">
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
            <div className="bg-white rounded-2xl border border-line p-6 mb-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-ink-soft">
                    {user?.department_id ? "Your department" : "Selected department"}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-ink mt-1">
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
                    className="px-3 py-2 rounded-lg text-xs font-bold border border-line text-ink-soft hover:border-primary/40 hover:text-primary transition-colors whitespace-nowrap"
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
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                          selectedCourse === c
                            ? "bg-primary text-white border-primary"
                            : "bg-white text-ink-soft border-line hover:border-primary/40"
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
                  <div key={i} className="bg-white border border-line rounded-xl p-6 animate-pulse">
                    <div className="h-6 w-3/4 bg-mist rounded mb-4" />
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-mist rounded" />
                      <div className="h-4 w-5/6 bg-mist rounded" />
                      <div className="h-4 w-4/6 bg-mist rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredNotes.length === 0 ? (
              <div className="bg-white border border-line rounded-2xl p-12 text-center">
                <StickyNote className="w-10 h-10 text-line mx-auto mb-4" />
                <p className="text-ink font-medium">
                  No short notes or books uploaded for {selectedDept.name} yet.
                </p>
                <p className="text-sm text-ink-soft mt-2">
                  We pull these straight from the study materials library — check back
                  soon or browse the department's practice exams below.
                </p>
                <Link
                  href={`/exams`}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                >
                  Browse {selectedDept.name} practice exams <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {paginatedNotes.map((note) => {
                    // Access order: profile → department → ownership → premium.
                    const deptAccess = evaluateAccess(user, {
                      departmentId: note.departmentId ?? null,
                      kind: "short_note",
                    });
                    const audienceLocked =
                      (note.audience === "premium" && !user?.is_premium) ||
                      (note.audience === "tutorial" && !user?.is_tutorial);
                    const isLocked = !deptAccess.allowed || audienceLocked;
                    const lockContent: AccessContent = {
                      departmentId: note.departmentId ?? null,
                      requiresPremium: audienceLocked,
                      kind: "short_note",
                    };
                    // Locked notes never navigate — the gate explains why.
                    const openNote = (e: { preventDefault: () => void }) => {
                      if (!isLocked) return;
                      e.preventDefault();
                      guard(lockContent);
                    };
                    const wrongDepartment = deptAccess.denial === "WRONG_DEPARTMENT";
                    const needsProfile =
                      deptAccess.denial === "PROFILE_INCOMPLETE" ||
                      deptAccess.denial === "DEPARTMENT_REQUIRED";
                    const lockTitle = wrongDepartment
                      ? "Another department's note"
                      : deptAccess.denial === "DEPARTMENT_REQUIRED"
                        ? "Select your department"
                        : deptAccess.denial === "PROFILE_INCOMPLETE"
                          ? "Complete your profile"
                          : note.audience === "tutorial"
                            ? "Tutorial Exclusive"
                            : "Premium Content";
                    return (
                    <div
                      key={note.id}
                      className={`relative bg-white border border-line rounded-xl p-6 transition-all hover:border-primary/40 ${
                        isLocked ? 'opacity-75' : ''
                      }`}
                    >
                      {isLocked && (
                        <div className="absolute inset-0 rounded-xl bg-white/85 flex flex-col items-center justify-center z-10 gap-2 pointer-events-none">
                          <div className="w-12 h-12 rounded-full flex items-center justify-center bg-gold/15">
                            <Lock className="w-6 h-6 text-gold-deep" />
                          </div>
                          <p className="text-sm font-bold text-ink">
                            {lockTitle}
                          </p>
                          {!deptAccess.allowed && (
                            <p className="text-xs text-ink-soft text-center px-6">
                              {deptAccess.message}
                            </p>
                          )}
                          {wrongDepartment ? (
                            <Link
                              href="/short-notes"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white pointer-events-auto bg-primary hover:bg-primary-dark"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              My department's notes
                            </Link>
                          ) : needsProfile ? (
                            <Link
                              href="/student/profile?focus=academic"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white pointer-events-auto bg-primary hover:bg-primary-dark"
                            >
                              <GraduationCap className="w-3.5 h-3.5" />
                              {deptAccess.denial === 'DEPARTMENT_REQUIRED' ? 'Choose department' : 'Complete profile'}
                            </Link>
                          ) : (
                            <Link
                              href="/student/premium"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white pointer-events-auto bg-gold-deep hover:bg-gold-deep/90"
                            >
                              <Crown className="w-3.5 h-3.5" />
                              {note.audience === 'tutorial' ? 'Get Tutorial Plan' : 'Upgrade to Premium'}
                            </Link>
                          )}
                        </div>
                      )}
                      <div className="flex items-start gap-4 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-ink-soft">
                              {note.category}
                            </span>
                            {note.materialType && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary">
                                {String(note.materialType).replace(/_/g, " ")}
                              </span>
                            )}
                            {note.audience && (
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                                note.audience === 'tutorial' ? 'bg-gold/15 text-gold-deep' :
                                note.audience === 'premium' ? 'bg-gold/15 text-gold-deep' :
                                'bg-primary/10 text-primary'
                              }`}>
                                {note.audience}
                              </span>
                            )}
                            {note.rating != null && Number(note.rating) > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-xs font-bold text-gold-deep">
                                <Star className="w-3 h-3 fill-gold text-gold" />
                                {Number(note.rating).toFixed(1)}
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg font-bold text-ink leading-snug mt-1">
                            <Link
                              href={`/short-notes/${note.id}`}
                              onClick={openNote}
                              className="transition-colors hover:text-primary"
                            >
                              {note.title}
                            </Link>
                          </h3>
                          {note.chapterName && (
                            <p className="text-xs text-ink-soft mt-0.5">
                              {note.topicName ? `${note.chapterName} · ${note.topicName}` : note.chapterName}
                            </p>
                          )}
                        </div>
                      </div>
                      {note.points.length > 0 && (
                        <ul className="space-y-2 mb-4">
                          {note.points.map((point, i) => (
                            <li key={i} className="flex gap-2">
                              <Check className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                              <span className="text-sm text-ink leading-relaxed">
                                {point}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {note.warning && (
                        <div className="flex gap-2 p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                          <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                          <p className="text-xs text-destructive font-medium leading-relaxed">
                            {note.warning}
                          </p>
                        </div>
                      )}
                      <div className="pt-4 mt-4 border-t border-line flex items-center justify-between gap-3 flex-wrap">
                        {(note.points.length > 0 || note.downloadCount) && (
                          <span className="text-xs text-ink-soft font-medium flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5" />
                            {note.points.length > 0 && `${note.points.length} key concepts`}
                            {note.points.length > 0 && note.downloadCount ? ` · ` : ""}
                            {note.downloadCount ? `${note.downloadCount} downloads` : ""}
                          </span>
                        )}
                        <div className="flex items-center gap-3">
                          <Link
                            href={`/short-notes/${note.id}`}
                            onClick={openNote}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-primary-dark"
                          >
                            <BookOpen className="w-4 h-4" />
                            Read note
                          </Link>
                          {note.filePath && (
                            <Link
                              href={`/study-materials`}
                              className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                            >
                              <Download className="w-4 h-4" />
                              Open Material
                            </Link>
                          )}
                          <Link
                            href={`/exams`}
                            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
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
                      className="w-9 h-9 rounded-lg border border-line flex items-center justify-center text-ink-soft hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    {Array.from({ length: totalNotesPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        onClick={() => setNotesPage(p)}
                        aria-current={p === safeNotesPage ? "page" : undefined}
                        className={`w-9 h-9 rounded-lg font-bold text-sm transition-all ${
                          p === safeNotesPage
                            ? "bg-primary text-white"
                            : "border border-line text-ink-soft hover:border-primary hover:text-primary"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      onClick={() => setNotesPage((p) => Math.min(totalNotesPages, p + 1))}
                      disabled={safeNotesPage === totalNotesPages}
                      className="w-9 h-9 rounded-lg border border-line flex items-center justify-center text-ink-soft hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                      aria-label="Next page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {totalNotesPages > 1 && (
                  <p className="text-center text-sm text-ink-soft mt-3">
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
