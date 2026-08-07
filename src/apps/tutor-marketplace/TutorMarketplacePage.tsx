"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search, GraduationCap, Star, MessageSquare, Users, BadgeCheck,
  X, Sparkles, BookOpen,
  Send, CheckCircle2, Award, Loader2, LogIn
} from "lucide-react";
import { tutorMarketplaceApi, tutorMessageApi, flattenValidationErrors } from "@shared/lib/api";
import { useAuth } from "@shared/contexts/AuthContext";
import LocationPicker, { type LocationValue } from "@shared/components/LocationPicker";

// ─── Types (mirror the backend TutorController / TutorRequestController shapes) ───

interface TutorGrade {
  id: number;
  grade_level: number;
  hourly_rate: string | number | null;
  is_negotiable: boolean;
}

interface TutorSubject {
  id?: number;
  subject_name: string;
  grade_levels?: (string | number)[] | null;
}

interface Tutor {
  id: number;
  student_id?: number;
  bio?: string | null;
  status?: string;
  student?: { id: number; name: string } | null;
  grades?: TutorGrade[];
  subjects?: TutorSubject[];
}

interface Showcase {
  id: number;
  student_id?: number;
  profile_type?: string;
  start_date?: string | null;
  end_date?: string | null;
  status?: string;
  student?: { id: number; name: string } | null;
  tutorProfile?: { id: number; grades?: TutorGrade[] } | null;
}

interface MarketplacePayload {
  success?: boolean;
  data?: {
    tutors?: { data?: Tutor[] } | Tutor[];
    showcases?: { data?: Showcase[] } | Showcase[];
  };
}

/** Pull the plain array out of a paginator-or-array response. */
function unwrap<T>(value: { data?: T[] } | T[] | undefined): T[] {
  if (Array.isArray(value)) return value;
  if (value && Array.isArray((value as { data?: T[] }).data)) return (value as { data: T[] }).data;
  return [];
}

const GRADE_LEVELS = [6, 7, 8, 9, 10, 11, 12];

const LEARNING_GOALS = [
  { value: "entrance_exam", label: "Entrance Exam" },
  { value: "exit_exam", label: "Exit Exam" },
  { value: "coe", label: "COE" },
  { value: "school_exam", label: "School Exam" },
  { value: "university_course", label: "University Course" },
  { value: "other", label: "Other" },
];

const TEACHING_MODES = [
  { value: "online", label: "Online" },
  { value: "physical", label: "Physical" },
  { value: "both", label: "Both" },
];

const WEEK_DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const EDUCATION_LEVELS = [
  { value: "high_school", label: "High School" },
  { value: "diploma", label: "Diploma" },
  { value: "bachelor", label: "Bachelor" },
  { value: "master", label: "Master" },
  { value: "phd", label: "PhD" },
  { value: "other", label: "Other" },
];

// ─── Small shared UI ───────────────────────────────────────────────────────

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-gray-600 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

const inputCls =
  "w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all";

function Avatar({ name, size = "md" }: { name?: string; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "w-9 h-9 text-sm", md: "w-12 h-12 text-lg", lg: "w-16 h-16 text-2xl" };
  return (
    <div className={`${sizes[size]} rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold flex-shrink-0 ring-2 ring-white shadow`}>
      {name?.charAt(0)?.toUpperCase() || "T"}
    </div>
  );
}

function tutorRate(tutor: Tutor): { label: string; value: string } {
  const grades = tutor.grades || [];
  const rates = grades
    .map(g => Number(g.hourly_rate))
    .filter(n => !Number.isNaN(n) && n > 0);
  if (grades.some(g => g.is_negotiable)) return { label: "Negotiable", value: "Negotiable" };
  if (rates.length === 0) return { label: "Rate", value: "Not set" };
  const min = Math.min(...rates);
  const max = Math.max(...rates);
  return { label: "Rate", value: min === max ? `${min}/hr` : `${min}–${max}/hr` };
}

// ─── Main page ─────────────────────────────────────────────────────────────

export default function TutorMarketplacePage() {
  const { user, isLoggedIn } = useAuth();

  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [showcases, setShowcases] = useState<Showcase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState<number | "all">("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [allSubjects, setAllSubjects] = useState<string[]>([]);

  // Request-a-tutor modal (public, Workflow B)
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestForm, setRequestForm] = useState<Record<string, unknown>>({});
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  // Subjects fetched from the backend once a grade is chosen (GET /tutors/subjects)
  const [subjectOptions, setSubjectOptions] = useState<string[]>([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [requestResult, setRequestResult] = useState<{ id: number; recommendations?: unknown[] } | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  // Become-a-tutor modal (auth, Workflow A)
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyForm, setApplyForm] = useState<Record<string, unknown>>({
    availability: [],
  });
  const [applySubmitting, setApplySubmitting] = useState(false);
  const [applyResult, setApplyResult] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  // Apply-form subjects filtered by the selected grades (GET /tutors/subjects)
  const [applySubjectOptions, setApplySubjectOptions] = useState<string[]>([]);
  const [applySubjectsLoading, setApplySubjectsLoading] = useState(false);

  // Message-a-tutor modal (auth, POST /messages/send)
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageTarget, setMessageTarget] = useState<{ name: string; receiverId: number | null } | null>(null);
  const [messageText, setMessageText] = useState("");
  const [messageSending, setMessageSending] = useState(false);
  const [messageSent, setMessageSent] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);

  const loadMarketplace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await tutorMarketplaceApi.getMarketplace()) as MarketplacePayload;
      const data = res?.data;
      const tutorList = unwrap<Tutor>(data?.tutors);
      const showcaseList = unwrap<Showcase>(data?.showcases);
      setTutors(tutorList);
      setShowcases(showcaseList);
      if (tutorList.length === 0 && showcaseList.length === 0) {
        setError("No tutors available yet — be the first to join!");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load tutors");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  // Subject filter options — the full registered-subject list (no grade filter)
  // feeds the directory's subject dropdown, per the doc: TutorProfile ↔ TutorSubject.
  useEffect(() => {
    let cancelled = false;
    tutorMarketplaceApi.getSubjects()
      .then(res => {
        if (cancelled) return;
        const data = (res as { data?: unknown })?.data;
        setAllSubjects(Array.isArray(data) ? data.filter((s): s is string => typeof s === "string") : []);
      })
      .catch(() => { if (!cancelled) setAllSubjects([]); });
    return () => { cancelled = true; };
  }, []);

  // Load subjects for the selected grade so the Subject field reflects what
  // tutors have actually registered for that grade level.
  const requestGrade = String(requestForm.grade_level || "");
  useEffect(() => {
    let cancelled = false;
    if (!requestGrade) {
      setSubjectOptions([]);
      setSubjectsLoading(false);
      return;
    }
    setSubjectsLoading(true);
    // Drop the previous grade's options so a stale list never flashes.
    setSubjectOptions([]);
    tutorMarketplaceApi.getSubjects(requestGrade)
      .then(res => {
        if (cancelled) return;
        const data = (res as { data?: unknown })?.data;
        setSubjectOptions(Array.isArray(data) ? data.filter((s): s is string => typeof s === "string") : []);
      })
      .catch(() => { if (!cancelled) setSubjectOptions([]); })
      .finally(() => { if (!cancelled) setSubjectsLoading(false); });
    return () => { cancelled = true; };
  }, [requestGrade]);

  // Become-a-tutor: only show subjects registered for the grades the tutor
  // selected (union across grades, via GET /tutors/subjects?grade_level=N).
  const applyGrades = (() => {
    const arr = applyForm.grade_levels;
    return Array.isArray(arr) ? (arr as string[]).map(String) : [];
  })();
  const applyGradesKey = [...applyGrades].sort().join(",");
  useEffect(() => {
    let cancelled = false;
    if (applyGrades.length === 0) {
      setApplySubjectOptions([]);
      setApplySubjectsLoading(false);
      return;
    }
    setApplySubjectsLoading(true);
    // Drop the previous grades' options so a stale list never flashes.
    setApplySubjectOptions([]);
    let succeeded = false;
    Promise.all(applyGrades.map(g => tutorMarketplaceApi.getSubjects(g)))
      .then(results => {
        if (cancelled) return;
        succeeded = true;
        const merged = new Set<string>();
        results.forEach(res => {
          const data = (res as { data?: unknown })?.data;
          if (Array.isArray(data)) data.forEach(s => { if (typeof s === "string") merged.add(s); });
        });
        setApplySubjectOptions([...merged].sort());
        // Prune already-picked subjects that aren't registered for the new grade set.
        setApplyForm(prev => {
          const arr = Array.isArray(prev.subjects) ? (prev.subjects as string[]) : [];
          const pruned = arr.filter(s => merged.has(s));
          return pruned.length === arr.length ? prev : { ...prev, subjects: pruned };
        });
      })
      .catch(() => { if (!cancelled) setApplySubjectOptions([]); })
      .finally(() => {
        if (!cancelled) setApplySubjectsLoading(false);
        if (cancelled && !succeeded) setApplySubjectOptions([]);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyGradesKey]);

  const filteredTutors = useMemo(() => {
    return tutors.filter(t => {
      const q = search.trim().toLowerCase();
      if (q) {
        const name = t.student?.name?.toLowerCase() || "";
        const bio = t.bio?.toLowerCase() || "";
        if (!name.includes(q) && !bio.includes(q)) return false;
      }
      if (gradeFilter !== "all") {
        const levels = (t.grades || []).map(g => g.grade_level);
        if (levels.length > 0 && !levels.includes(gradeFilter)) return false;
      }
      if (subjectFilter !== "all") {
        const names = (t.subjects || []).map(s => s.subject_name.toLowerCase());
        if (!names.includes(subjectFilter.toLowerCase())) return false;
      }
      return true;
    });
  }, [tutors, search, gradeFilter, subjectFilter]);

  const gradeCounts = useMemo(() => {
    const counts = new Map<number, number>();
    tutors.forEach(t => (t.grades || []).forEach(g => counts.set(g.grade_level, (counts.get(g.grade_level) || 0) + 1)));
    return counts;
  }, [tutors]);

  // ── Request a tutor ──────────────────────────────────────────────────────
  const openRequest = useCallback(() => {
    setRequestResult(null);
    setRequestError(null);
    setRequestForm({});
    setRequestOpen(true);
  }, []);

  const submitRequest = useCallback(async () => {
    setRequestSubmitting(true);
    setRequestError(null);
    try {
      // Teaching Mode was removed from the form — sessions are physical by default.
      const payload: Record<string, unknown> = {
        ...requestForm,
        teaching_mode: "physical",
        // Learning Goal is optional — send null instead of an empty string.
        learning_goal: requestForm.learning_goal || null,
      };
      const res = (await tutorMarketplaceApi.requestTutor(payload)) as {
        success?: boolean;
        message?: string;
        data?: { id?: number; recommendations?: unknown[] };
      };
      setRequestResult({
        id: Number(res?.data?.id) || 0,
        recommendations: res?.data?.recommendations,
      });
    } catch (e) {
      const err = e as Error & { errors?: unknown };
      setRequestError(flattenValidationErrors(err?.errors) || err.message || "Could not submit your request");
    } finally {
      setRequestSubmitting(false);
    }
  }, [requestForm]);

  // ── Become a tutor ───────────────────────────────────────────────────────
  const openApply = useCallback(() => {
    if (!isLoggedIn) return;
    setApplyResult(null);
    setApplyError(null);
    setApplyForm({
      full_name: user?.name || "",
      email: user?.email || "",
      subjects: [],
      grade_levels: [],
      availability: [],
    });
    setApplyOpen(true);
  }, [isLoggedIn, user]);

  const submitApply = useCallback(async () => {
    setApplySubmitting(true);
    setApplyError(null);
    try {
      const payload: Record<string, unknown> = {
        ...applyForm,
        subjects: Array.isArray(applyForm.subjects) ? applyForm.subjects : (applyForm.subjects ? String(applyForm.subjects).split(",").map(s => s.trim()).filter(Boolean) : []),
        grade_levels: Array.isArray(applyForm.grade_levels) ? applyForm.grade_levels : (applyForm.grade_levels ? String(applyForm.grade_levels).split(",").map(s => s.trim()).filter(Boolean) : []),
      };
      const res = (await tutorMarketplaceApi.apply(payload)) as { success?: boolean; message?: string };
      setApplyResult(res?.message || "Application submitted! We'll review it shortly.");
    } catch (e) {
      const err = e as Error & { errors?: unknown };
      setApplyError(flattenValidationErrors(err?.errors) || err.message || "Could not submit your application");
    } finally {
      setApplySubmitting(false);
    }
  }, [applyForm]);

  const setFormField = useCallback((key: string, value: unknown) => {
    setRequestForm(prev => ({ ...prev, [key]: value }));
  }, []);

  const setApplyField = useCallback((key: string, value: unknown) => {
    setApplyForm(prev => ({ ...prev, [key]: value }));
  }, []);

  /** Merge a LocationPicker result into the tutor-request form. */
  const handleRequestLocation = useCallback((loc: LocationValue) => {
    setRequestForm(prev => ({ ...prev, ...loc }));
  }, []);

  /** Merge a LocationPicker result into the tutor-application form. */
  const handleApplyLocation = useCallback((loc: LocationValue) => {
    setApplyForm(prev => ({ ...prev, ...loc }));
  }, []);

  const toggleInArray = (key: "subjects" | "grade_levels" | "preferred_days", value: string) => {
    setApplyField(key, (() => {
      const arr: string[] = Array.isArray(applyForm[key]) ? (applyForm[key] as string[]) : [];
      return arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value];
    })());
  };

  // ── Message a tutor ──────────────────────────────────────────────────────
  const openMessage = useCallback((tutor: Tutor) => {
    if (!tutor.student?.id) return;
    setMessageTarget({ name: tutor.student.name || "this tutor", receiverId: Number(tutor.student.id) });
    setMessageText("");
    setMessageSent(false);
    setMessageError(null);
    setMessageOpen(true);
  }, []);

  const sendMessage = useCallback(async () => {
    if (!messageTarget || messageTarget.receiverId == null) return;
    if (!messageText.trim()) {
      setMessageError("Please write a message before sending.");
      return;
    }
    setMessageSending(true);
    setMessageError(null);
    try {
      await tutorMessageApi.send({ receiver_id: messageTarget.receiverId, message: messageText.trim() });
      setMessageSent(true);
    } catch (e) {
      const err = e as Error & { errors?: unknown };
      setMessageError(flattenValidationErrors(err?.errors) || err.message || "Could not send your message");
    } finally {
      setMessageSending(false);
    }
  }, [messageTarget, messageText]);

  const totalTutors = tutors.length;
  const totalShowcases = showcases.length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Hero ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#594fb6] via-[#4c3fa8] to-[#3b2f8f] text-white">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(circle at 20% 30%, rgba(255,255,255,0.35) 0, transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.25) 0, transparent 45%)" }} />
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-yellow-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-16 w-80 h-80 bg-cyan-400/20 rounded-full blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="flex items-center gap-2 text-yellow-300 text-xs font-bold uppercase tracking-widest mb-4">
            <Sparkles className="w-4 h-4" /> Ofijan Tutor Marketplace
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-4 max-w-3xl">
            Find your perfect tutor.{" "}
            <span className="bg-gradient-to-r from-yellow-300 to-amber-400 bg-clip-text text-transparent">Or become one.</span>
          </h1>
          <p className="text-white/80 text-base sm:text-lg max-w-2xl mb-8">
            Browse vetted tutors for grades 6–12, entrance, exit and COC exams. Request a tutor
            for free — our smart matching recommends the best-fit tutors in seconds. Skilled
            students can also join and earn by tutoring others.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => openRequest()}
              className="px-6 py-3 bg-gradient-to-r from-yellow-400 to-amber-500 text-gray-900 font-bold rounded-xl hover:shadow-lg hover:shadow-yellow-500/30 hover:scale-[1.03] transition-all text-sm flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Request a Tutor
            </button>
            {isLoggedIn ? (
              <button
                onClick={openApply}
                className="px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold rounded-xl hover:scale-[1.03] transition-all text-sm flex items-center gap-2"
              >
                <GraduationCap className="w-4 h-4" /> Become a Tutor
              </button>
            ) : (
              <Link
                href="/register"
                className="px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold rounded-xl hover:scale-[1.03] transition-all text-sm flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" /> Become a Tutor
              </Link>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-10 max-w-3xl">
            {[
              { icon: Users, value: totalTutors || "—", label: "Active Tutors" },
              { icon: Star, value: totalShowcases || "—", label: "Top Achievers" },
              { icon: BookOpen, value: "6–12", label: "Grades Covered" },
              { icon: BadgeCheck, value: "Free", label: "To Request" },
            ].map(s => (
              <div key={s.label} className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 flex items-center gap-3">
                <s.icon className="w-8 h-8 text-yellow-300 flex-shrink-0" />
                <div>
                  <div className="text-xl font-extrabold leading-none">{s.value}</div>
                  <div className="text-[11px] text-white/70 mt-1">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* ── How it works ── */}
        <div className="grid sm:grid-cols-3 gap-4 mb-12">
          {[
            { step: "1", title: "Tell us what you need", desc: "Pick a subject, grade and learning goal — no account required." },
            { step: "2", title: "Get matched instantly", desc: "Our engine recommends the best-fit tutors by subject, grade, budget and location." },
            { step: "3", title: "Learn & succeed", desc: "Contact your tutor and start sessions — online or in person." },
          ].map(c => (
            <div key={c.step} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
              <div className="absolute -top-4 -right-2 text-7xl font-black text-primary/5 group-hover:text-primary/10 transition-colors select-none">{c.step}</div>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/15 to-primary-dark/15 flex items-center justify-center text-primary font-extrabold mb-4 relative">
                {c.step}
              </div>
              <h3 className="font-bold text-gray-900 mb-1.5">{c.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>

        {/* ── Showcases ── */}
        {showcases.length > 0 && (
          <div className="mb-12">
            <h2 className="text-xl font-bold text-gray-900 mb-1 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" /> Top Achievers
            </h2>
            <p className="text-sm text-gray-500 mb-5">Students who excelled — and now help others do the same.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {showcases.map(s => {
                const grades = s.tutorProfile?.grades || [];
                const levels = [...new Set(grades.map(g => g.grade_level))].sort();
                const name = s.student?.name || "Top Achiever";
                return (
                  <div key={s.id} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-all flex items-center gap-4">
                    <Avatar name={name} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-900 truncate">{name}</h3>
                        <span className="px-2 py-0.5 bg-gradient-to-r from-amber-400 to-yellow-500 text-white text-[9px] font-bold rounded-full uppercase flex items-center gap-1">
                          <Award className="w-2.5 h-2.5" />
                          {s.profile_type === "competition" ? "Competition Winner" : "Top Achiever"}
                        </span>
                      </div>
                      {levels.length > 0 && (
                        <p className="text-xs text-gray-400 mt-1">Teaches: Grade {levels.join(", ")}</p>
                      )}
                      <button
                        onClick={() => openRequest()}
                        className="mt-2 text-xs font-semibold text-primary hover:underline"
                      >
                        Request this tutor →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Tutor directory ── */}
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-1 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-primary" /> Tutor Directory
          </h2>
          <p className="text-sm text-gray-500 mb-5">Browse available tutors and request the right fit for you.</p>

          {/* Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-5">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name or bio..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={subjectFilter}
                onChange={e => setSubjectFilter(e.target.value)}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-white text-gray-600 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                aria-label="Filter by subject"
              >
                <option value="all">All subjects</option>
                {allSubjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <button
                onClick={() => setGradeFilter("all")}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${gradeFilter === "all" ? "bg-primary text-white shadow-sm" : "bg-white text-gray-600 border border-gray-200 hover:border-primary/30"}`}
              >
                All
              </button>
              {GRADE_LEVELS.map(g => (
                <button
                  key={g}
                  onClick={() => setGradeFilter(gradeFilter === g ? "all" : g)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all ${gradeFilter === g ? "bg-primary text-white shadow-sm" : "bg-white text-gray-600 border border-gray-200 hover:border-primary/30"}`}
                >
                  G{g}
                  {gradeCounts.get(g) ? <span className="ml-1 opacity-60">({gradeCounts.get(g)})</span> : null}
                </button>
              ))}
            </div>
          </div>

          {/* Results */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100 animate-pulse">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-gray-200" />
                    <div className="flex-1">
                      <div className="h-4 w-3/4 bg-gray-200 rounded mb-2" />
                      <div className="h-3 w-1/2 bg-gray-200 rounded" />
                    </div>
                  </div>
                  <div className="h-3 bg-gray-200 rounded mb-2" />
                  <div className="h-3 bg-gray-200 rounded mb-2" />
                  <div className="h-3 w-2/3 bg-gray-200 rounded" />
                </div>
              ))}
            </div>
          ) : error && tutors.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 font-medium mb-1">{error}</p>
              <p className="text-sm text-gray-400 mb-4">Tutors will appear here once they join the marketplace.</p>
              <button onClick={loadMarketplace} className="px-4 py-2 bg-primary/10 text-primary text-sm font-semibold rounded-xl hover:bg-primary/20 transition">
                Retry
              </button>
            </div>
          ) : filteredTutors.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
              <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 font-medium mb-1">No tutors match your filters</p>
              <button onClick={() => { setSearch(""); setGradeFilter("all"); }} className="mt-3 text-primary hover:underline text-sm font-medium">
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTutors.map(tutor => {
                const rate = tutorRate(tutor);
                const levels = [...new Set((tutor.grades || []).map(g => g.grade_level))].sort((a, b) => a - b);
                const subjects = [...new Set((tutor.subjects || []).map(s => s.subject_name).filter(Boolean))].slice(0, 4);
                const name = tutor.student?.name || "Anonymous Tutor";
                return (
                  <div key={tutor.id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col group">
                    <div className="flex items-center gap-4 mb-4">
                      <Avatar name={name} />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-gray-900 truncate group-hover:text-primary transition-colors">{name}</h3>
                        <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                          <BadgeCheck className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="uppercase text-[10px] font-semibold tracking-wide">Verified Tutor</span>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">{rate.label}</div>
                        <div className="font-bold text-gray-900">{rate.value}</div>
                      </div>
                    </div>

                    <p className="text-sm text-gray-500 leading-relaxed mb-4 line-clamp-3 flex-1">
                      {tutor.bio || "Dedicated tutor ready to help you reach your academic goals."}
                    </p>

                    {levels.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {levels.map(level => (
                          <span key={level} className="px-2.5 py-1 bg-primary/10 text-primary text-[11px] font-semibold rounded-lg">
                            Grade {level}
                          </span>
                        ))}
                      </div>
                    )}

                    {subjects.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-5">
                        {subjects.map(subject => (
                          <span key={subject} className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-semibold rounded-lg">
                            {subject}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2 pt-4 border-t border-gray-100">
                      <button
                        onClick={() => openRequest()}
                        className="flex-1 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 hover:scale-[1.02] transition-all flex items-center justify-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" /> Request
                      </button>
                      <button
                        onClick={() => openMessage(tutor)}
                        className="px-3 py-2.5 bg-white border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:border-primary/40 hover:text-primary transition-all"
                        title={isLoggedIn ? "Message this tutor" : "Log in to message this tutor"}
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Become a tutor CTA ── */}
        <div className="mt-14 rounded-3xl overflow-hidden relative">
          <div className="bg-gradient-to-br from-[#3b2f8f] via-[#4c3fa8] to-[#594fb6] px-6 sm:px-10 py-10 sm:py-12 text-white relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-64 h-64 bg-yellow-400/20 rounded-full blur-3xl" />
            <div className="relative max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold mb-3">Share your knowledge. Earn while you learn.</h2>
              <p className="text-white/80 mb-6 text-sm sm:text-base">
                Are you a top student in grades 6–12 or a university scholar? Create a tutor profile,
                set your hourly rate, and help fellow students succeed.
              </p>
              {isLoggedIn ? (
                <button
                  onClick={openApply}
                  className="px-6 py-3 bg-gradient-to-r from-yellow-400 to-amber-500 text-gray-900 font-bold rounded-xl hover:shadow-lg hover:shadow-yellow-500/30 hover:scale-[1.03] transition-all text-sm flex items-center gap-2"
                >
                  <GraduationCap className="w-4 h-4" /> Apply to Become a Tutor
                </button>
              ) : (
                <Link
                  href="/register"
                  className="inline-flex px-6 py-3 bg-gradient-to-r from-yellow-400 to-amber-500 text-gray-900 font-bold rounded-xl hover:shadow-lg hover:shadow-yellow-500/30 hover:scale-[1.03] transition-all text-sm items-center gap-2"
                >
                  <LogIn className="w-4 h-4" /> Sign Up to Become a Tutor
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ════ REQUEST A TUTOR MODAL ════ */}
      {requestOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center px-4 py-6">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setRequestOpen(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <Send className="w-5 h-5 text-primary" /> Request a Tutor
                </h3>
                <p className="text-xs text-gray-500">Free — no account needed. We'll match you instantly.</p>
              </div>
              <button onClick={() => setRequestOpen(false)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5">
              {requestResult ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900 mb-1">Request submitted! 🎉</h4>
                  <p className="text-sm text-gray-500 mb-1">
                    {requestResult.recommendations?.length
                      ? `We found ${requestResult.recommendations.length} tutor match${requestResult.recommendations.length > 1 ? "es" : ""} for you.`
                      : "Our team will review it and match you with a tutor shortly."}
                  </p>
                  {requestResult.id > 0 && (
                    <p className="text-xs text-gray-400 mb-6">Reference ID: #{requestResult.id}</p>
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {requestResult.id > 0 ? (
                      <Link
                        href={`/tutor-requests/${requestResult.id}`}
                        onClick={() => setRequestOpen(false)}
                        className="px-6 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all inline-flex items-center gap-2"
                      >
                        <Star className="w-4 h-4" /> View Tutor Matches
                      </Link>
                    ) : (
                      <button
                        onClick={() => setRequestOpen(false)}
                        className="px-6 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all"
                      >
                        Done
                      </button>
                    )}
                    <button
                      onClick={() => setRequestOpen(false)}
                      className="px-6 py-2.5 bg-white border border-gray-200 text-gray-600 text-sm font-bold rounded-xl hover:border-primary/40 hover:text-primary transition-all"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Full Name" required>
                    <input className={inputCls} placeholder="e.g. Abebe Kebede" value={String(requestForm.requester_full_name || "")}
                      onChange={e => setFormField("requester_full_name", e.target.value)} />
                  </Field>
                  <Field label="Phone" required>
                    <input className={inputCls} placeholder="e.g. 0912 345 678" value={String(requestForm.requester_phone || "")}
                      onChange={e => setFormField("requester_phone", e.target.value)} />
                  </Field>
                  <Field label="Email (optional)">
                    <input type="email" className={inputCls} placeholder="you@example.com" value={String(requestForm.requester_email || "")}
                      onChange={e => setFormField("requester_email", e.target.value)} />
                  </Field>
                  <Field label="Grade Level" required>
                    <select className={inputCls} value={String(requestForm.grade_level || "")}
                      onChange={e => {
                        setFormField("grade_level", e.target.value);
                        // Subject list is grade-specific — clear a stale pick.
                        setFormField("subject", "");
                      }}>
                      <option value="">Select grade...</option>
                      {GRADE_LEVELS.map(g => <option key={g} value={g}>Grade {g}</option>)}
                    </select>
                  </Field>
                  <Field label="Subject" required>
                    {requestGrade && subjectOptions.length > 0 ? (
                      <select className={inputCls} value={String(requestForm.subject || "")}
                        onChange={e => setFormField("subject", e.target.value)}>
                        <option value="">Select subject...</option>
                        {subjectOptions.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    ) : (
                      <input className={inputCls}
                        placeholder={requestGrade ? (subjectsLoading ? "Loading subjects..." : "Type a subject (no tutors registered for this grade yet)") : "Select a grade first, or type a subject"}
                        value={String(requestForm.subject || "")}
                        onChange={e => setFormField("subject", e.target.value)} />
                    )}
                    {requestGrade && subjectsLoading && (
                      <span className="block text-[11px] text-gray-400 mt-1">Loading subjects for Grade {requestGrade}...</span>
                    )}
                  </Field>
                  <Field label="Learning Goal (optional)">
                    <select className={inputCls} value={String(requestForm.learning_goal || "")}
                      onChange={e => setFormField("learning_goal", e.target.value)}>
                      <option value="">Select goal...</option>
                      {LEARNING_GOALS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                    </select>
                  </Field>
                  {String(requestForm.learning_goal) === "other" && (
                    <Field label="Describe your goal">
                      <input className={inputCls} placeholder="Tell us more..." value={String(requestForm.learning_goal_other || "")}
                        onChange={e => setFormField("learning_goal_other", e.target.value)} />
                    </Field>
                  )}
                  <div className="sm:col-span-2">
                    <Field label="Location — City / Area">
                      <LocationPicker
                        value={{
                          gps_latitude: requestForm.gps_latitude as number | undefined,
                          gps_longitude: requestForm.gps_longitude as number | undefined,
                          country: requestForm.country as string | undefined,
                          region: requestForm.region as string | undefined,
                          city: requestForm.city as string | undefined,
                          area: requestForm.area as string | undefined,
                          address: requestForm.address as string | undefined,
                        }}
                        onChange={handleRequestLocation}
                      />
                    </Field>
                  </div>
                  <Field label="Budget per Hour (ETB, optional)">
                    <input type="number" min="0" className={inputCls} placeholder="e.g. 300"
                      value={requestForm.min_budget_hour == null ? "" : String(requestForm.min_budget_hour)}
                      onChange={e => setFormField("min_budget_hour", e.target.value === "" ? null : Number(e.target.value))} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Preferred Days">
                      <div className="flex flex-wrap gap-1.5">
                        {WEEK_DAYS.map(day => {
                          const arr: string[] = Array.isArray(requestForm.preferred_days) ? (requestForm.preferred_days as string[]) : [];
                          const active = arr.includes(day);
                          return (
                            <button key={day} type="button"
                              onClick={() => setFormField("preferred_days", active ? arr.filter(d => d !== day) : [...arr, day])}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${active ? "bg-primary text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                              {day.slice(0, 3)}
                            </button>
                          );
                        })}
                      </div>
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Additional Notes (optional)">
                      <textarea rows={2} className={inputCls} placeholder="Anything else we should know?" value={String(requestForm.additional_notes || "")}
                        onChange={e => setFormField("additional_notes", e.target.value)} />
                    </Field>
                  </div>
                </div>
              )}
            </div>

            {!requestResult && (
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
                {requestError && (
                  <p className="text-xs text-red-500 mb-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{requestError}</p>
                )}
                <button
                  onClick={submitRequest}
                  disabled={requestSubmitting}
                  className="w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white font-bold rounded-xl hover:shadow-lg hover:shadow-primary/25 hover:scale-[1.01] transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {requestSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</> : <><Send className="w-4 h-4" /> Submit Request</>}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════ BECOME A TUTOR MODAL ════ */}
      {applyOpen && isLoggedIn && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center px-4 py-6">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setApplyOpen(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-primary" /> Become a Tutor
                </h3>
                <p className="text-xs text-gray-500">Tell us about yourself — our team will review your application.</p>
              </div>
              <button onClick={() => setApplyOpen(false)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5">
              {applyResult ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900 mb-2">Application submitted! 🎉</h4>
                  <p className="text-sm text-gray-500 mb-6">{applyResult}</p>
                  <button onClick={() => setApplyOpen(false)} className="px-6 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all">
                    Done
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Full Name">
                    <input className={inputCls} value={String(applyForm.full_name || "")} onChange={e => setApplyField("full_name", e.target.value)} />
                  </Field>
                  <Field label="Phone">
                    <input className={inputCls} placeholder="e.g. 0912 345 678" value={String(applyForm.phone || "")} onChange={e => setApplyField("phone", e.target.value)} />
                  </Field>
                  <Field label="Email">
                    <input type="email" className={inputCls} value={String(applyForm.email || "")} onChange={e => setApplyField("email", e.target.value)} />
                  </Field>
                  <Field label="Education Level">
                    <select className={inputCls} value={String(applyForm.education_level || "")} onChange={e => setApplyField("education_level", e.target.value)}>
                      <option value="">Select...</option>
                      {EDUCATION_LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                    </select>
                  </Field>
                  <Field label="University (optional)">
                    <input className={inputCls} placeholder="e.g. AAU" value={String(applyForm.university || "")} onChange={e => setApplyField("university", e.target.value)} />
                  </Field>
                  <Field label="Field of Study (optional)">
                    <input className={inputCls} placeholder="e.g. Mathematics" value={String(applyForm.field_of_study || "")} onChange={e => setApplyField("field_of_study", e.target.value)} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Grade Levels" required>
                      <div className="flex flex-wrap gap-1.5">
                        {GRADE_LEVELS.map(g => {
                          const arr: string[] = Array.isArray(applyForm.grade_levels) ? (applyForm.grade_levels as string[]) : [];
                          const active = arr.includes(String(g));
                          return (
                            <button key={g} type="button" onClick={() => toggleInArray("grade_levels", String(g))}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${active ? "bg-primary text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                              Grade {g}
                            </button>
                          );
                        })}
                      </div>
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Subjects You Can Teach" required>
                      {applyGrades.length === 0 ? (
                        <p className="text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5">
                          Select grade levels above to see available subjects.
                        </p>
                      ) : applySubjectsLoading ? (
                        <p className="text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading subjects...
                        </p>
                      ) : applySubjectOptions.length === 0 ? (
                        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
                          No subjects registered for the selected grades yet. Please add more grades or contact support.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {applySubjectOptions.map(subj => {
                            const arr: string[] = Array.isArray(applyForm.subjects) ? (applyForm.subjects as string[]) : [];
                            const active = arr.includes(subj);
                            return (
                              <button key={subj} type="button" onClick={() => toggleInArray("subjects", subj)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${active ? "bg-primary text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                                {subj}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </Field>
                  </div>
                  <Field label="Teaching Mode" required>
                    <select className={inputCls} value={String(applyForm.teaching_mode || "")} onChange={e => setApplyField("teaching_mode", e.target.value)}>
                      <option value="">Select...</option>
                      {TEACHING_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Hourly Rate (ETB)">
                    <input type="number" min="0" className={inputCls} placeholder="e.g. 300"
                      value={applyForm.hourly_rate == null ? "" : String(applyForm.hourly_rate)}
                      onChange={e => setApplyField("hourly_rate", e.target.value === "" ? null : Number(e.target.value))} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Location — City / Area">
                      <LocationPicker
                        value={{
                          gps_latitude: applyForm.gps_latitude as number | undefined,
                          gps_longitude: applyForm.gps_longitude as number | undefined,
                          country: applyForm.country as string | undefined,
                          region: applyForm.region as string | undefined,
                          city: applyForm.city as string | undefined,
                          area: applyForm.area as string | undefined,
                          address: applyForm.address as string | undefined,
                        }}
                        onChange={handleApplyLocation}
                      />
                    </Field>
                  </div>
                  <Field label="Travel Radius (km, optional)">
                    <input type="number" min="0" max="500" className={inputCls} placeholder="e.g. 10"
                      value={applyForm.travel_radius_km == null ? "" : String(applyForm.travel_radius_km)}
                      onChange={e => setApplyField("travel_radius_km", e.target.value === "" ? null : Number(e.target.value))} />
                  </Field>
                </div>
              )}
            </div>

            {!applyResult && (
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
                {applyError && (
                  <p className="text-xs text-red-500 mb-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{applyError}</p>
                )}
                <button
                  onClick={submitApply}
                  disabled={applySubmitting}
                  className="w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white font-bold rounded-xl hover:shadow-lg hover:shadow-primary/25 hover:scale-[1.01] transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {applySubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</> : <><GraduationCap className="w-4 h-4" /> Submit Application</>}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════ MESSAGE A TUTOR MODAL ════ */}
      {messageOpen && messageTarget && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center px-4 py-6">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMessageOpen(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <Avatar name={messageTarget.name} size="sm" />
                <div>
                  <h3 className="text-base font-bold text-gray-900">Message {messageTarget.name}</h3>
                  <p className="text-xs text-gray-500">Direct message to this tutor</p>
                </div>
              </div>
              <button onClick={() => setMessageOpen(false)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5">
              {!isLoggedIn ? (
                <div className="text-center py-8">
                  <div className="w-14 h-14 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <LogIn className="w-7 h-7 text-primary" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900 mb-1">Log in to send messages</h4>
                  <p className="text-sm text-gray-500 mb-6">You need an account to contact tutors directly.</p>
                  <Link
                    href="/login"
                    className="inline-flex px-6 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all"
                  >
                    Log In
                  </Link>
                </div>
              ) : messageSent ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900 mb-1">Message sent! 🎉</h4>
                  <p className="text-sm text-gray-500 mb-6">
                    {messageTarget.name} will receive your message shortly.
                  </p>
                  <button
                    onClick={() => setMessageOpen(false)}
                    className="px-6 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                      Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={5}
                      maxLength={2000}
                      value={messageText}
                      onChange={e => setMessageText(e.target.value)}
                      placeholder={`Hi ${messageTarget.name}, I'd like to ask about tutoring for...`}
                      className={inputCls + " resize-none"}
                    />
                    <div className="text-right text-[11px] text-gray-400 mt-1">{messageText.length}/2000</div>
                  </div>
                  {messageError && (
                    <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{messageError}</p>
                  )}
                  <button
                    onClick={sendMessage}
                    disabled={messageSending}
                    className="w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white font-bold rounded-xl hover:shadow-lg hover:shadow-primary/25 hover:scale-[1.01] transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {messageSending ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><MessageSquare className="w-4 h-4" /> Send Message</>}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
