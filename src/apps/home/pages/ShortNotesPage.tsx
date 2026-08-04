"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { apiClient } from "@shared/lib/apiClient";
import Loader from "@shared/components/Loader";
import {
  FileText,
  Search,
  StickyNote,
  Lightbulb,
  AlertTriangle,
  Check,
  BookOpen,
  ArrowRight,
  Layers,
  Building2,
  ChevronRight,
  GraduationCap,
  Sparkles,
  FolderOpen,
} from "lucide-react";

interface NoteTopic {
  id: number | string;
  departmentId?: number | string;
  departmentName: string;
  category: string; // Course name
  path: string;
  title: string;
  points: string[];
  tip?: string;
  warning?: string;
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

export default function ShortNotesPage() {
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
  const [loadingDepts, setLoadingDepts] = useState(false);
  const [loadingNotes, setLoadingNotes] = useState(false);

  // 1. Fetch exam categories + departments on page load
  useEffect(() => {
    async function loadInitialData() {
      setLoading(true);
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

        // Fetch all departments (each carries exam_category_id)
        const res = await apiClient.index.getDepartments();
        const data = (res.data || []) as DepartmentItem[];
        setDepartments(data);

        // Auto-select the first category that has departments
        const firstWithDepts = fetchedCategories.find((cat) =>
          data.some(
            (d) =>
              String(d.exam_category_id ?? d.category_id) === String(cat.id),
          ),
        );
        if (firstWithDepts) {
          setSelectedCategoryId(firstWithDepts.id);
        } else if (data.length > 0) {
          setSelectedDept(data[0]);
        }
      } catch (err) {
        console.warn("Failed to load short-notes data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, []);

  // 2. Departments under the selected exam category
  const filteredDepartments = useMemo(() => {
    if (selectedCategoryId == null) return departments;
    return departments.filter(
      (d) =>
        String(d.exam_category_id ?? d.category_id) ===
        String(selectedCategoryId),
    );
  }, [departments, selectedCategoryId]);

  const handleCategoryChange = useCallback((catId: number | string | null) => {
    setSelectedCategoryId(catId);
    // Reset selection whenever the category tab changes
    setSelectedDept(null);
    setNotes([]);
    setSelectedCourse("All");
    setQuery("");
  }, []);

  const handleDeptSelect = useCallback((dept: DepartmentItem) => {
    setSelectedDept(dept);
    setLoadingDepts(true);
    setLoadingNotes(true);
    fetchDeptNotes(dept).finally(() => {
      setLoadingNotes(false);
      setLoadingDepts(false);
    });
  }, []);

  // 3. Fetch short notes when a department is clicked
  const fetchDeptNotes = useCallback(async (dept: DepartmentItem | null) => {
    let fetchedNotes: NoteTopic[] = [];

    const deptId = dept?.id;
    if (deptId) {
      try {
        const res = await apiClient.studyMaterials.list(1);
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
        /* fallback */
      }
    }

    // If backend returns no custom notes for this dept, generate high-yield blueprint notes
    if (fetchedNotes.length === 0 && dept) {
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
            `Understand standard methodology and problem-solving sequences tested in Exit Exams.`,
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
  }, []);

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

  if (loading) return <Loader />;

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-[#594fb6] via-indigo-700 to-[#2d2a5e] text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300 mb-3">
            <StickyNote className="w-4 h-4" />
            DEPARTMENT-SPECIFIC REVISION
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Short Notes</h1>
          <p className="text-lg text-white/80 max-w-2xl">
            Pick an exam category, choose your department, and view high-yield course summaries and fast review points.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        {/* Step 1: Exam Category Tabs (from API) */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#594fb6]" /> Step 1 · Exam Category
            </h3>
            <span className="text-xs font-bold text-[#594fb6]">
              {categories.length} Categories
            </span>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-thin">
            <button
              onClick={() => handleCategoryChange(null)}
              className={`px-5 py-3 rounded-2xl font-bold text-sm whitespace-nowrap transition-all flex items-center gap-2 ${
                selectedCategoryId === null
                  ? "bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/25"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200"
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              All
            </button>
            {categories.map((cat) => {
              const isSelected = String(selectedCategoryId) === String(cat.id);
              const catDeptCount = departments.filter(
                (d) => String(d.exam_category_id ?? d.category_id) === String(cat.id),
              ).length;
              return (
                <button
                  key={String(cat.id)}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`px-5 py-3 rounded-2xl font-bold text-sm whitespace-nowrap transition-all flex items-center gap-2 ${
                    isSelected
                      ? "bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/25"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  {cat.name}
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-[#594fb6]/10 text-[#594fb6]"
                    }`}
                  >
                    {catDeptCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Departments under the selected category */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#594fb6]" /> Step 2 · Select Department
            </h3>
            <span className="text-xs font-bold text-[#594fb6]">
              {filteredDepartments.length} Departments
            </span>
          </div>

          {loadingDepts ? (
            <div className="py-8 text-center">
              <Loader />
            </div>
          ) : filteredDepartments.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredDepartments.map((dept) => {
                const isSelected = String(selectedDept?.id) === String(dept.id);
                return (
                  <button
                    key={String(dept.id)}
                    onClick={() => handleDeptSelect(dept)}
                    className={`group flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm transition-all border text-left ${
                      isSelected
                        ? "bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/25 border-[#594fb6]"
                        : "bg-gray-50 text-gray-700 hover:bg-gray-100 border-gray-200"
                    }`}
                  >
                    <Building2 className="w-5 h-5 flex-shrink-0" />
                    <span className="truncate">{dept.name}</span>
                    {isSelected && (
                      <ChevronRight className="w-4 h-4 ml-auto flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center border border-dashed border-gray-200 rounded-2xl">
              <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">
                No departments in this category yet.
              </p>
            </div>
          )}
        </div>

        {/* Step 3: Short notes for the selected department */}
        {selectedDept && (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row gap-5 items-center justify-between mb-10">
            <div>
              <span className="text-xs font-bold text-[#594fb6] uppercase tracking-wider">
                STEP 3 · ACTIVE DEPARTMENT
              </span>
              <h2 className="text-2xl font-extrabold text-gray-900 mt-0.5 flex items-center gap-2">
                {selectedDept.name} Notes
              </h2>
            </div>

            {/* Course Filter Pills & Search */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 no-scrollbar">
                {courses.map((c) => (
                  <button
                    key={c}
                    onClick={() => setSelectedCourse(c)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                      selectedCourse === c
                        ? "bg-[#594fb6] text-white shadow-md shadow-[#594fb6]/20"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search in notes..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] text-sm transition"
                />
              </div>
            </div>
          </div>
        )}

        {/* Short Notes Grid */}
        {selectedDept ? (
          loadingNotes ? (
            <div className="py-20 text-center">
              <Loader />
              <p className="text-sm font-semibold text-gray-500 mt-3">
                Loading notes for {selectedDept.name}...
              </p>
            </div>
          ) : filteredNotes.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {filteredNotes.map((note) => (
                <div
                  key={note.id}
                  className="bg-white rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden group"
                >
                  <div className="px-8 pt-7 pb-5 border-b border-gray-50 flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-[#594fb6]/10 text-[#594fb6] flex items-center justify-center group-hover:scale-110 transition-transform">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#594fb6]">
                          {note.category}
                        </span>
                        <h3 className="text-xl font-extrabold text-gray-900">
                          {note.title}
                        </h3>
                      </div>
                    </div>
                    <Layers className="w-5 h-5 text-gray-300" />
                  </div>

                  <div className="px-8 py-6">
                    <ul className="space-y-3">
                      {note.points.map((point, i) => (
                        <li key={i} className="flex gap-3">
                          <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                          <span className="text-sm text-gray-700 leading-relaxed">
                            {point}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {note.tip && (
                      <div className="mt-5 flex gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-100">
                        <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-amber-800 font-medium leading-relaxed">
                          {note.tip}
                        </p>
                      </div>
                    )}
                    {note.warning && (
                      <div className="mt-5 flex gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-100">
                        <AlertTriangle className="w-4 h-4 text-rose-500 mt-0.5 flex-shrink-0" />
                        <p className="text-xs text-rose-800 font-medium leading-relaxed">
                          {note.warning}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="px-8 py-4 bg-gray-50/80 flex items-center justify-between">
                    <span className="text-xs text-gray-500 font-medium flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      {note.points.length} key concepts
                    </span>
                    <Link
                      href={`/exams`}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#594fb6] hover:underline"
                    >
                      Practice {selectedDept.name} Exams{" "}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-24 bg-white rounded-3xl border border-dashed border-gray-200">
              <StickyNote className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                No notes found
              </h3>
              <p className="text-gray-600">
                Try selecting a different course or department above.
              </p>
            </div>
          )
        ) : (
          <div className="text-center py-24 bg-white rounded-3xl border border-dashed border-gray-200">
            <StickyNote className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              Select a department
            </h3>
            <p className="text-gray-600">
              Choose a department above to view its high-yield short notes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
