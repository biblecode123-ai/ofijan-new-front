"use client";

import { useState, useCallback, useEffect, useMemo, useRef, Component, type ReactNode } from "react";
import {
  ArrowLeft,
  Building2,
  Search,
  X,
  Grid3X3,
  List,
  BookOpen,
  FileText,
  Lock,
  ChevronRight,
  GraduationCap,
  Clock,
  HelpCircle,
  ChevronDown,
  Check,
  CalendarDays,
} from "lucide-react";
import Link from "next/link";
import ExamCard from "@shared/components/ExamCard";
import BackToTop from "@shared/components/BackToTop";
import { ShellAwareNavbar, ShellAwareFooter } from "@shared/components/ShellAwareChrome";
import { useAuth } from "@shared/contexts/AuthContext";
import { useDepartmentExams, type InitialDepartmentExam } from "@shared/hooks/useDepartmentExams";

interface DepartmentNoteCard {
  id: string | number;
  title?: string | null;
  course?: { name?: string | null } | null;
  description?: string | null;
  material_type?: string | null;
  audience?: string | null;
}

function isDepartmentNoteCard(value: unknown): value is DepartmentNoteCard {
  if (!value || typeof value !== "object") return false;
  const note = value as Record<string, unknown>;
  return typeof note.id === "string" || typeof note.id === "number";
}
import { useDepartmentNotes } from "@shared/hooks/useDepartmentNotes";
import DepartmentPastPapersCard from "@apps/past-papers/DepartmentPastPapersCard";

/* ─── Error Boundary ──────────────────────────────────────────────────── */

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="text-center max-w-md">
            <div className="w-20 h-20 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Building2 className="w-10 h-10 text-red-300" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Something went wrong
            </h2>
            <p className="text-gray-500 mb-6">
              Unable to load this department. Please try again.
            </p>
            <Link
              href="/exams"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-colors text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Exams
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ─── Helpers ─────────────────────────────────────────────────────────── */

/** Gradient palette keyed by first-letter range — each department gets a unique look. */
function deptGradient(name: string): string {
  const charCode = (name || "A").charCodeAt(0);
  const palettes = [
    "from-violet-600 via-purple-600 to-indigo-600",
    "from-blue-600 via-sky-600 to-cyan-500",
    "from-emerald-600 via-teal-600 to-green-500",
    "from-rose-600 via-pink-600 to-fuchsia-500",
    "from-amber-600 via-orange-500 to-yellow-500",
    "from-indigo-600 via-blue-600 to-sky-500",
    "from-fuchsia-600 via-purple-500 to-pink-500",
    "from-teal-600 via-emerald-500 to-green-400",
  ];
  return palettes[charCode % palettes.length];
}

/* ─── Skeleton Loading State ──────────────────────────────────────────── */

function DepartmentSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <ShellAwareNavbar />
      <div className="flex-1">
        {/* Hero skeleton */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200 animate-pulse" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="h-4 w-32 bg-gray-300/40 rounded-full mb-8 animate-pulse" />
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 bg-gray-300/50 rounded-2xl animate-pulse" />
              <div className="flex-1">
                <div className="h-8 w-64 bg-gray-300/50 rounded-xl mb-2 animate-pulse" />
                <div className="h-4 w-48 bg-gray-300/30 rounded-lg animate-pulse" />
              </div>
            </div>
            <div className="flex gap-4 mt-8">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 w-32 bg-white/40 rounded-xl animate-pulse"
                />
              ))}
            </div>
          </div>
        </div>

        <DepartmentBodySkeleton />
      </div>
    </div>
  );
}

/** Tabs, search bar and exam-card placeholders below the hero. */
function DepartmentBodySkeleton() {
  return (
        <div aria-hidden="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex gap-2 mb-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-10 w-24 bg-gray-200 rounded-full animate-pulse"
              />
            ))}
          </div>
          <div className="flex gap-3 mb-8">
            <div className="flex-1 h-12 bg-gray-200 rounded-xl animate-pulse" />
            <div className="w-24 h-12 bg-gray-200 rounded-xl animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl p-6 border border-gray-100 animate-pulse"
              >
                <div className="flex justify-between mb-4">
                  <div className="h-6 w-20 bg-gray-200 rounded-lg" />
                  <div className="h-6 w-16 bg-gray-200 rounded-lg" />
                </div>
                <div className="h-5 w-3/4 bg-gray-200 rounded mb-2" />
                <div className="h-4 w-1/2 bg-gray-100 rounded mb-4" />
                <div className="flex gap-4 mb-4">
                  <div className="h-4 w-16 bg-gray-100 rounded" />
                  <div className="h-4 w-12 bg-gray-100 rounded" />
                </div>
                <div className="h-10 w-full bg-gray-200 rounded-xl" />
              </div>
            ))}
          </div>
        </div>
  );
}

/**
 * Loading state for pages that already know the department (the readable exit
 * exam pages pass its name from the server): the real hero, heading included,
 * renders at once, also in the server HTML, and only the exam list waits.
 * The stats row keeps its height so nothing jumps when the data arrives.
 */
function DepartmentLoadingShell({ heading, departmentName }: { heading: string; departmentName: string }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <ShellAwareNavbar />
      <div className="flex-1">
        <div className={`relative overflow-hidden bg-gradient-to-br ${deptGradient(departmentName)}`}>
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-white/5 rounded-full blur-2xl" />
            <div className="absolute top-1/2 right-1/4 w-32 h-32 bg-white/5 rounded-full blur-xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
            <Link
              href="/exams"
              className="inline-flex items-center gap-2 text-white/70 hover:text-white text-sm font-medium mb-8 transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to Exams
            </Link>
            <div className="flex items-center gap-5 mb-8">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg ring-1 ring-white/30">
                <Building2 className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">{heading}</h1>
                <p className="text-white/70 text-sm sm:text-base mt-1">
                  Browse exams and study materials for this department
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3" aria-hidden="true">
              <div className="h-10 w-28 bg-white/15 rounded-xl ring-1 ring-white/20 animate-pulse" />
              <div className="h-10 w-36 bg-white/15 rounded-xl ring-1 ring-white/20 animate-pulse" />
            </div>
          </div>
        </div>
        <DepartmentBodySkeleton />
      </div>
    </div>
  );
}

/* ─── Not Found State ─────────────────────────────────────────────────── */

function NotFoundState() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <ShellAwareNavbar />
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center px-4">
          <div className="w-24 h-24 bg-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Building2 className="w-12 h-12 text-gray-300" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Department Not Found
          </h2>
          <p className="text-gray-500 mb-8 max-w-md mx-auto">
            The department you are looking for does not exist or may have been
            moved.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-all hover:shadow-lg hover:shadow-primary/25 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
      <ShellAwareFooter />
    </div>
  );
}

/* ─── Empty State ─────────────────────────────────────────────────────── */

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-20">
      <div className="w-20 h-20 bg-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-5">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 max-w-md mx-auto mb-6">{description}</p>
      {action}
    </div>
  );
}

/* ─── Notes Loading Skeleton ──────────────────────────────────────────── */

function NotesSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl p-6 border border-gray-100 animate-pulse"
        >
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 bg-gray-200 rounded-xl shrink-0" />
            <div className="flex-1">
              <div className="h-5 bg-gray-200 rounded mb-2 w-3/4" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          </div>
          <div className="space-y-2 mb-4">
            <div className="h-3 bg-gray-100 rounded w-full" />
            <div className="h-3 bg-gray-100 rounded w-2/3" />
          </div>
          <div className="h-8 bg-gray-100 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

/* ─── Main Component ──────────────────────────────────────────────────── */

function DepartmentExamsPageContent({
  id,
  heading,
  departmentName,
  initialExams,
  sponsor,
}: {
  id: string;
  heading?: string;
  departmentName?: string;
  initialExams?: InitialDepartmentExam[];
  sponsor?: ReactNode;
}) {
  const { user } = useAuth();
  const isPlanHolder = Boolean(user?.is_premium || user?.is_tutorial);

  const [searchQuery, setSearchQuery] = useState("");
  const [sectionTab, setSectionTab] = useState<"exams" | "notes">("exams");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [yearTab, setYearTab] = useState("all");

  const clearSearch = useCallback(() => setSearchQuery(""), []);

  // Mobile year-dropdown state (see sticky filter bar below).
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const yearMenuRef = useRef<HTMLDivElement>(null);

  // Hero element — measured for the back-to-top scroll threshold.
  const heroRef = useRef<HTMLDivElement>(null);

  // Close the mobile year dropdown on outside click or Escape.
  useEffect(() => {
    if (!yearMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (yearMenuRef.current && !yearMenuRef.current.contains(e.target as Node)) {
        setYearMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setYearMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [yearMenuOpen]);

  // This component is keyed by department id, so its local dropdown state
  // resets naturally when navigating to another department.

  // All exam logic lives in the hook — fetching, gating, filtering, year groups.
  const {
    department,
    loading,
    gatedExams,
    filteredExams,
    yearGroups,
    hasYearData,
    unclassifiedCount,
    totalQuestions,
  } = useDepartmentExams(
    id,
    isPlanHolder,
    yearTab,
    setYearTab,
    searchQuery,
    initialExams && departmentName ? { departmentName, exams: initialExams } : undefined,
  );

  // Notes with race-condition-safe department switching.
  const { notes: rawNotes, notesLoading } = useDepartmentNotes(id, sectionTab);
  const notes = rawNotes.filter(isDepartmentNoteCard);

  // Unified year options — one source for desktop pills and the mobile dropdown.
  const yearOptions = useMemo(() => {
    const opts: { key: string; label: string }[] = [
      { key: "all", label: "All Years" },
    ];
    for (const g of yearGroups) opts.push({ key: g.key, label: g.label });
    if (unclassifiedCount > 0) {
      opts.push({
        key: "__none__",
        label: `Unclassified (${unclassifiedCount})`,
      });
    }
    return opts;
  }, [yearGroups, unclassifiedCount]);

  const activeYearLabel =
    yearOptions.find((o) => o.key === yearTab)?.label ?? "All Years";

  // ── Render ──────────────────────────────────────────────────────────

  if (loading) {
    return heading && departmentName ? (
      <DepartmentLoadingShell heading={heading} departmentName={departmentName} />
    ) : (
      <DepartmentSkeleton />
    );
  }
  if (!department) return <NotFoundState />;

  const gradient = deptGradient(departmentName || department.name);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <ShellAwareNavbar />
      {/* Page transition: fades in after the loading skeleton on every
          department navigation (the content component is keyed by id and
          remounts, so this plays once per department). */}
      <style>{`
        @keyframes dept-page-enter {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .dept-page-enter { animation: dept-page-enter 0.45s ease both; }
        @media (prefers-reduced-motion: reduce) {
          .dept-page-enter { animation: none !important; }
        }
      `}</style>
      {/* No fade-in when the hero was already shown while loading. */}
      <div className={departmentName ? "flex-1" : "flex-1 dept-page-enter"}>
        {/* ── Hero Header ──────────────────────────────────────────── */}
        <div
          ref={heroRef}
          className={`relative overflow-hidden bg-gradient-to-br ${gradient}`}
        >
          {/* Decorative blurs */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-white/5 rounded-full blur-2xl" />
            <div className="absolute top-1/2 right-1/4 w-32 h-32 bg-white/5 rounded-full blur-xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
            {/* Breadcrumb */}
            <Link
              href="/exams"
              className="inline-flex items-center gap-2 text-white/70 hover:text-white text-sm font-medium mb-8 transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to Exams
            </Link>

            {/* Department info */}
            <div className="flex items-center gap-5 mb-8">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg ring-1 ring-white/30">
                <Building2 className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                  {heading || department.name}
                </h1>
                <p className="text-white/70 text-sm sm:text-base mt-1">
                  Browse exams and study materials for this department
                </p>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2.5 bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 ring-1 ring-white/20">
                <GraduationCap className="w-4 h-4 text-white/80" />
                <span className="text-white text-sm font-semibold">
                  {gatedExams.length}
                </span>
                <span className="text-white/70 text-sm">
                  Exam{gatedExams.length !== 1 ? "s" : ""}
                </span>
              </div>
              {totalQuestions > 0 && (
                <div className="flex items-center gap-2.5 bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 ring-1 ring-white/20">
                  <HelpCircle className="w-4 h-4 text-white/80" />
                  <span className="text-white text-sm font-semibold">
                    {totalQuestions.toLocaleString()}
                  </span>
                  <span className="text-white/70 text-sm">Questions</span>
                </div>
              )}
              {sectionTab === "notes" && notes.length > 0 && (
                <div className="flex items-center gap-2.5 bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 ring-1 ring-white/20">
                  <BookOpen className="w-4 h-4 text-white/80" />
                  <span className="text-white text-sm font-semibold">
                    {notes.length}
                  </span>
                  <span className="text-white/70 text-sm">Notes</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Content Area ─────────────────────────────────────────── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {sponsor}
          {sectionTab === "exams" && <DepartmentPastPapersCard departmentId={id} />}
          {/* ── Sticky Filter Bar ─────────────────────────────────────
              Sticks below the fixed navbar (top-16 = 64px). Desktop shows
              inline year pills; mobile collapses them into a dropdown. */}
          <div className="sticky top-16 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 bg-gray-50/90 backdrop-blur-md border-b border-gray-200/70">
            <div className="flex items-center justify-between gap-3">
              {/* Section tabs */}
              <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 shrink-0">
                <button
                  onClick={() => setSectionTab("exams")}
                  className={`relative flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    sectionTab === "exams"
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  Exams
                  {sectionTab === "exams" && gatedExams.length > 0 && (
                    <span className="ml-1 text-xs font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded-md">
                      {filteredExams.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setSectionTab("notes")}
                  className={`relative flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    sectionTab === "notes"
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  Notes
                </button>
              </div>

              {/* Year filter */}
              {sectionTab === "exams" && hasYearData && (
                <>
                  {/* Desktop: inline pills */}
                  <div className="hidden sm:flex flex-wrap items-center justify-end gap-2">
                    {yearOptions.map((o) => (
                      <button
                        key={o.key}
                        onClick={() => setYearTab(o.key)}
                        className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all duration-200 ${
                          yearTab === o.key
                            ? "bg-primary text-white border-primary shadow-sm shadow-primary/20"
                            : "bg-white text-gray-600 border-gray-200 hover:border-primary/40 hover:text-primary hover:shadow-sm"
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>

                  {/* Mobile: collapsed dropdown */}
                  <div className="relative sm:hidden" ref={yearMenuRef}>
                    <button
                      onClick={() => setYearMenuOpen((o) => !o)}
                      aria-expanded={yearMenuOpen}
                      aria-haspopup="true"
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border text-sm font-semibold transition-all duration-200 ${
                        yearMenuOpen
                          ? "border-primary/40 text-primary shadow-sm"
                          : "border-gray-200 text-gray-700 hover:border-primary/30"
                      }`}
                    >
                      <CalendarDays className="w-4 h-4 text-gray-600" />
                      {activeYearLabel}
                      <ChevronDown
                        className={`w-4 h-4 text-gray-600 transition-transform duration-200 ${
                          yearMenuOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {yearMenuOpen && (
                      <div className="absolute right-0 top-full mt-2 w-56 max-h-72 overflow-y-auto bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-40">
                        {yearOptions.map((o) => (
                          <button
                            key={o.key}
                            onClick={() => {
                              setYearTab(o.key);
                              setYearMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 text-sm transition-colors ${
                              yearTab === o.key
                                ? "bg-primary/5 text-primary font-semibold"
                                : "text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            {o.label}
                            {yearTab === o.key && (
                              <Check className="w-4 h-4 text-primary shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* ── Exams Tab ─────────────────────────────────────────── */}
          {sectionTab === "exams" && (
            <>
              {/* Search + View Controls */}
              {gatedExams.length > 0 && (
                <div className="mt-6 flex items-center gap-3 mb-8">
                  <div className="relative flex-1 max-w-xl">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-600" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search exams by name, topic, or category..."
                      className="w-full pl-12 pr-10 py-3.5 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm text-sm"
                    />
                    {searchQuery && (
                      <button
                        onClick={clearSearch}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 hover:text-gray-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                    <button
                      onClick={() => setViewMode("grid")}
                      className={`p-2.5 transition-all duration-200 ${
                        viewMode === "grid"
                          ? "bg-primary text-white"
                          : "text-gray-600 hover:text-gray-600 hover:bg-gray-50"
                      }`}
                      title="Grid view"
                    >
                      <Grid3X3 className="w-4 h-4" />
                    </button>
                    <div className="w-px h-6 bg-gray-200" />
                    <button
                      onClick={() => setViewMode("list")}
                      className={`p-2.5 transition-all duration-200 ${
                        viewMode === "list"
                          ? "bg-primary text-white"
                          : "text-gray-600 hover:text-gray-600 hover:bg-gray-50"
                      }`}
                      title="List view"
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Give exam-card H3 headings a clear H2 parent in the document outline. */}
              {filteredExams.length > 0 && (
                <h2 className="sr-only">{department.name} exit exam practice exams</h2>
              )}

              {/* Exam Grid / List */}
              {filteredExams.length === 0 ? (
                <EmptyState
                  icon={
                    searchQuery ? (
                      <Search className="w-10 h-10 text-gray-300" />
                    ) : yearTab !== "all" && hasYearData ? (
                      <Clock className="w-10 h-10 text-gray-300" />
                    ) : (
                      <GraduationCap className="w-10 h-10 text-gray-300" />
                    )
                  }
                  title={
                    searchQuery
                      ? "No Exams Found"
                      : yearTab !== "all" && hasYearData
                        ? "No Exams for This Year"
                        : "No Exams Available"
                  }
                  description={
                    searchQuery
                      ? "No exams match your search. Try different keywords or clear your search."
                      : yearTab !== "all" && hasYearData
                        ? `There are no exams classified under ${yearTab === "__none__" ? "an academic year" : yearGroups.find((g) => g.key === yearTab)?.label ?? yearTab} in this department.`
                        : "There are currently no exams in this department."
                  }
                  action={
                    searchQuery ? (
                      <button
                        onClick={clearSearch}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-all hover:shadow-lg hover:shadow-primary/25 text-sm"
                      >
                        <X className="w-4 h-4" />
                        Clear Search
                      </button>
                    ) : yearTab !== "all" && hasYearData ? (
                      <button
                        onClick={() => setYearTab("all")}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-all hover:shadow-lg hover:shadow-primary/25 text-sm"
                      >
                        Show All Exams
                      </button>
                    ) : undefined
                  }
                />
              ) : viewMode === "grid" ? (
                <>
                  <style>{`
                    @keyframes dept-card-enter {
                      from { opacity: 0; transform: translateY(16px) scale(0.98); }
                      to   { opacity: 1; transform: translateY(0) scale(1); }
                    }
                    @media (prefers-reduced-motion: reduce) {
                      .dept-card-stagger { animation: none !important; }
                    }
                  `}</style>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredExams.map((exam, i) => (
                      <div
                        key={exam.id}
                        className="dept-card-stagger"
                        style={{
                          animation: "dept-card-enter 0.4s ease both",
                          animationDelay: `${Math.min(i * 50, 400)}ms`,
                        }}
                      >
                        <ExamCard exam={exam} />
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <style>{`
                    @keyframes dept-list-enter {
                      from { opacity: 0; transform: translateX(-12px); }
                      to   { opacity: 1; transform: translateX(0); }
                    }
                    @media (prefers-reduced-motion: reduce) {
                      .dept-list-stagger { animation: none !important; }
                    }
                  `}</style>
                  <div className="flex flex-col gap-3">
                    {filteredExams.map((exam, i) => (
                      <div
                        key={exam.id}
                        className="dept-list-stagger"
                        style={{
                          animation: "dept-list-enter 0.35s ease both",
                          animationDelay: `${Math.min(i * 40, 320)}ms`,
                        }}
                      >
                        <ExamCard exam={exam} />
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Results count */}
              {filteredExams.length > 0 && (
                <div className="mt-8 text-center">
                  <p className="text-sm text-gray-600">
                    Showing{" "}
                    <span className="font-semibold text-gray-600">
                      {filteredExams.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-gray-600">
                      {gatedExams.length}
                    </span>{" "}
                    exams
                  </p>
                </div>
              )}
            </>
          )}

          {/* ── Notes Tab ─────────────────────────────────────────── */}
          {sectionTab === "notes" && (
            <div className="mt-6">
              {notes.length > 0 && (
                <h2 className="sr-only">{department.name} short notes</h2>
              )}
              {notesLoading ? (
                <NotesSkeleton />
              ) : notes.length === 0 ? (
                <EmptyState
                  icon={<FileText className="w-10 h-10 text-gray-300" />}
                  title="No Notes Yet"
                  description={`No short notes have been uploaded for ${department.name} yet. Check back later or browse all available notes.`}
                  action={
                    <Link
                      href="/short-notes"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-all hover:shadow-lg hover:shadow-primary/25 text-sm"
                    >
                      <BookOpen className="w-4 h-4" />
                      Browse All Notes
                    </Link>
                  }
                />
              ) : (
                <>
                  <style>{`
                    @keyframes dept-card-enter {
                      from { opacity: 0; transform: translateY(16px) scale(0.98); }
                      to   { opacity: 1; transform: translateY(0) scale(1); }
                    }
                    @media (prefers-reduced-motion: reduce) {
                      .dept-card-stagger { animation: none !important; }
                    }
                  `}</style>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {notes.map((note, i) => (
                      <div
                        key={note.id}
                        className="dept-card-stagger"
                        style={{
                          animation: "dept-card-enter 0.4s ease both",
                          animationDelay: `${Math.min(i * 50, 400)}ms`,
                        }}
                      >
                    <Link
                      href={`/short-notes/${note.id}`}
                      className="group bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-lg hover:border-primary/20 hover:-translate-y-0.5 transition-all duration-300 block"
                    >
                      <div className="flex items-start gap-3.5 mb-4">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary/10 to-primary/20 text-primary flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                          <BookOpen className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-gray-900 leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                            {note.title || `Note #${note.id}`}
                          </h3>
                          {note.course?.name && (
                            <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                              {note.course.name}
                            </p>
                          )}
                        </div>
                      </div>

                      {note.description && (
                        <p className="text-xs text-gray-500 leading-relaxed line-clamp-3 mb-4">
                          {note.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-3.5 border-t border-gray-100">
                        <div className="flex items-center gap-3 text-[11px] text-gray-600">
                          <span className="flex items-center gap-1">
                            <FileText className="w-3 h-3" />
                            {note.material_type || "pdf"}
                          </span>
                          {note.audience && note.audience !== "public" && (
                            <span className="flex items-center gap-1 text-amber-600">
                              <Lock className="w-3 h-3" />
                              {note.audience}
                            </span>
                          )}
                        </div>
                        <span className="text-primary text-xs font-semibold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          Read
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <BackToTop targetRef={heroRef} />
      {/* <Footer /> */}
    </div>
  );
}

/**
 * `heading` replaces the department name in the page's H1, e.g. "Nursing Exit
 * Exam" on the readable exit exam department pages.
 */
export default function DepartmentExamsPage({
  id,
  heading,
  departmentName,
  initialExams,
  sponsor,
}: {
  id: string;
  heading?: string;
  /** Known on the server for the readable exit exam pages; lets the hero render before the data. */
  departmentName?: string;
  /** Published exams already fetched for the server-rendered department page. */
  initialExams?: InitialDepartmentExam[];
  /** Server-rendered title sponsor block, shown above the exam filters. */
  sponsor?: ReactNode;
}) {
  return (
    <ErrorBoundary>
      {/* Keyed by id: navigating between departments remounts the whole
          content component — every state (search, tabs, year filter, notes)
          resets and the loading skeleton shows immediately, with no flash
          of the previous department's data. */}
      <DepartmentExamsPageContent
        key={id}
        id={id}
        heading={heading}
        departmentName={departmentName}
        initialExams={initialExams}
        sponsor={sponsor}
      />
    </ErrorBoundary>
  );
}
