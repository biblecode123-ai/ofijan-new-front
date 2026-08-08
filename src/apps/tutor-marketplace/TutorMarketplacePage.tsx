"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search, GraduationCap, Star, MessageSquare, Users, BadgeCheck,
  X, Sparkles, BookOpen, UploadCloud, FileText, MapPin, LocateFixed, Navigation,
  Send, CheckCircle2, Award, Loader2, LogIn, Check
} from "lucide-react";
import { tutorMarketplaceApi, tutorMessageApi, flattenValidationErrors } from "@shared/lib/api";
import { regionalSubjectsForRegion } from "@shared/lib/regionalSubjects";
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
  // Regional subject rows (tutor_subjects.region) — same region as the profile.
  region?: string | null;
}

interface Tutor {
  id: number;
  student_id?: number;
  bio?: string | null;
  status?: string;
  student?: { id: number; name: string } | null;
  grades?: TutorGrade[];
  subjects?: TutorSubject[];
  // From tutor_profiles (2026_07_25_300100 migration): pricing lives on the
  // profile itself, not just per-grade.
  hourly_rate?: string | number | null;
  currency?: string | null;
  // Region from the tutor's apply-form LocationPicker — powers "Nearby tutors".
  region?: string | null;
  // GPS from the apply-form LocationPicker — powers the distance sort.
  gps_latitude?: number | string | null;
  gps_longitude?: number | string | null;
  // Backend-computed Haversine distance when the student passes lat/lng.
  distance_km?: number | null;
}

interface Showcase {
  id: number;
  student_id?: number;
  profile_type?: string;
  start_date?: string | null;
  end_date?: string | null;
  status?: string;
  student?: { id: number; name: string } | null;
  tutorProfile?: { id: number; grades?: TutorGrade[]; average_rating?: string | number | null } | null;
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
const TUTORS_PER_PAGE = 6;
const SHOWCASES_PER_PAGE = 3;

function Pagination({ currentPage, totalPages, onPageChange }: { currentPage: number; totalPages: number; onPageChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex justify-center gap-1 mt-6">
      <button onClick={() => onPageChange(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold disabled:opacity-50">Prev</button>
      <span className="px-3 py-1.5 text-xs font-medium text-gray-500">{currentPage} / {totalPages}</span>
      <button onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold disabled:opacity-50">Next</button>
    </div>
  );
}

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

/** "Oromia Region, Ethiopia" → "Oromia" — compact label for chip markers. */
function shortRegionName(region: string): string {
  const first = region.split(",")[0].trim();
  const trimmed = first.replace(/\s+Region$/i, "").trim();
  return trimmed || first;
}

/** Human-readable "X km away" from a backend-computed Haversine distance. */
function formatDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) return "Unknown distance";
  if (km < 1) return `${Math.max(1, Math.round(km * 1000))} m away`;
  return `${km.toFixed(1)} km away`;
}

function tutorRate(tutor: Tutor): { label: string; value: string } {
  const currency = (tutor.currency || "ETB").trim().toUpperCase() || "ETB";

  // Authoritative: the profile-level rate (tutor_profiles.hourly_rate).
  // Number() collapses null/""/whitespace to 0 and junk to NaN — both fail > 0.
  const profileRate = Number(tutor.hourly_rate);
  if (profileRate > 0) {
    return { label: "Rate", value: `${currency} ${profileRate}/hr` };
  }

  const grades = tutor.grades || [];
  const rates = grades
    .map(g => Number(g.hourly_rate))
    .filter(n => !Number.isNaN(n) && n > 0);
  if (rates.length > 0) {
    const min = Math.min(...rates);
    const max = Math.max(...rates);
    return { label: "Rate", value: min === max ? `${currency} ${min}/hr` : `${currency} ${min}–${max}/hr` };
  }

  // No concrete rate anywhere → negotiable.
  return { label: "Negotiable", value: "Negotiable" };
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
  const [regionFilter, setRegionFilter] = useState<string>("all");
  // Student's GPS (browser geolocation or the request form's LocationPicker).
  // When set, the marketplace is fetched with lat/lng and tutors are sorted
  // closest-first, with "X km away" shown on each card.
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [allSubjects, setAllSubjects] = useState<string[]>([]);
  const [allRegions, setAllRegions] = useState<string[]>([]);
  const [tutorPage, setTutorPage] = useState(1);
  const [showcasePage, setShowcasePage] = useState(1);

  useEffect(() => {
    setTutorPage(1);
    setShowcasePage(1);
  }, [search, gradeFilter, subjectFilter, userCoords]);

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
  // Verification document (uploaded after the application is created)
  const [applyDocument, setApplyDocument] = useState<File | null>(null);
  const [applyDocumentType, setApplyDocumentType] = useState("other");
  const [applyApplicationId, setApplyApplicationId] = useState<number | null>(null);
  const [applyDocSubmitting, setApplyDocSubmitting] = useState(false);
  const [applyDocDone, setApplyDocDone] = useState(false);
  const [applyDocError, setApplyDocError] = useState<string | null>(null);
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

  const loadMarketplace = useCallback(async (opts?: { region?: string; lat?: number; lng?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const params: { region?: string; lat?: number; lng?: number } = {};
      if (opts?.region && opts.region !== "all") params.region = opts.region;
      if (opts?.lat != null && opts?.lng != null) {
        params.lat = opts.lat;
        params.lng = opts.lng;
      }
      const res = (await tutorMarketplaceApi.getMarketplace(params)) as MarketplacePayload;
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

  // Load the marketplace on mount and whenever the "Nearby tutors" region
  // filter or the student's GPS changes — one effect covers all, avoiding
  // duplicate fetches.
  useEffect(() => {
    loadMarketplace({
      region: regionFilter === "all" ? undefined : regionFilter,
      ...(userCoords ? { lat: userCoords.lat, lng: userCoords.lng } : {}),
    });
  }, [regionFilter, userCoords, loadMarketplace]);

  /** Browser geolocation — powers the "Use my location" nearby sort. */
  const locateMe = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setLocationError("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setUserCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      err => {
        setLocationError(err.message || "Unable to get your location.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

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
  // tutors have actually registered for that grade level. For grades 6–8 the
  // curriculum is region-based, so the requester's region is passed along too.
  const requestGrade = String(requestForm.grade_level || "");
  const requestRegion = String(requestForm.region || "").trim();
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
    tutorMarketplaceApi.getSubjects(requestGrade, requestRegion || null)
      .then(res => {
        if (cancelled) return;
        const data = (res as { data?: unknown })?.data;
        setSubjectOptions(Array.isArray(data) ? data.filter((s): s is string => typeof s === "string") : []);
      })
      .catch(() => { if (!cancelled) setSubjectOptions([]); })
      .finally(() => { if (!cancelled) setSubjectsLoading(false); });
    return () => { cancelled = true; };
  }, [requestGrade, requestRegion]);

  // Become-a-tutor: only show subjects registered for the grades the tutor
  // selected (union across grades, via GET /tutors/subjects?grade_level=N).
  const applyGrades = (() => {
    const arr = applyForm.grade_levels;
    return Array.isArray(arr) ? (arr as string[]).map(String) : [];
  })();
  const applyGradesKey = [...applyGrades].sort().join(",");
  const applyRegion = String(applyForm.region || "").trim();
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
    Promise.all(applyGrades.map(g => tutorMarketplaceApi.getSubjects(g, applyRegion || null)))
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
  }, [applyGradesKey, applyRegion]);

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
      if (regionFilter !== "all") {
        // Match the profile region OR any regional subject row (nearby tutors).
        const profileRegion = String(t.region || "").toLowerCase();
        const subjectRegions = (t.subjects || []).map(s => String(s.region || "").toLowerCase());
        const haystack = [profileRegion, ...subjectRegions].join(" ");
        if (!haystack.includes(regionFilter.toLowerCase())) return false;
      }
      return true;
    })
      // Keep the server's closest-first order even after client-side filtering.
      .sort((a, b) => {
        if (!userCoords) return 0;
        const da = a.distance_km != null ? Number(a.distance_km) : Infinity;
        const db = b.distance_km != null ? Number(b.distance_km) : Infinity;
        return da - db;
      });
  }, [tutors, search, gradeFilter, subjectFilter, regionFilter, userCoords]);

  const gradeCounts = useMemo(() => {
    const counts = new Map<number, number>();
    tutors.forEach(t => (t.grades || []).forEach(g => counts.set(g.grade_level, (counts.get(g.grade_level) || 0) + 1)));
    return counts;
  }, [tutors]);

  // Unique regions seen across profiles + regional subject rows — powers the
  // "Nearby tutors" dropdown without a backend round-trip.
  const regionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    tutors.forEach(t => {
      const candidates = [String(t.region || "").trim(), ...(t.subjects || []).map(s => String(s.region || "").trim())];
      [...new Set(candidates)].filter(Boolean).forEach(r => counts.set(r, (counts.get(r) || 0) + 1));
    });
    return counts;
  }, [tutors]);

  useEffect(() => {
    setAllRegions([...regionCounts.keys()].sort((a, b) => a.localeCompare(b)));
  }, [regionCounts]);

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
        subject: Array.isArray(requestForm.subject)
          ? requestForm.subject
          : (requestForm.subject ? String(requestForm.subject).split(",").map(s => s.trim()).filter(Boolean) : []),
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
    setApplyDocument(null);
    setApplyDocumentType("other");
    setApplyApplicationId(null);
    setApplyDocSubmitting(false);
    setApplyDocDone(false);
    setApplyDocError(null);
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
        // Teaching Mode was removed from the form — sessions are physical by default.
        teaching_mode: "physical",
        subjects: Array.isArray(applyForm.subjects) ? applyForm.subjects : (applyForm.subjects ? String(applyForm.subjects).split(",").map(s => s.trim()).filter(Boolean) : []),
        grade_levels: Array.isArray(applyForm.grade_levels) ? applyForm.grade_levels : (applyForm.grade_levels ? String(applyForm.grade_levels).split(",").map(s => s.trim()).filter(Boolean) : []),
      };
      const res = (await tutorMarketplaceApi.apply(payload)) as { success?: boolean; message?: string; data?: { id?: number } };
      setApplyResult(res?.message || "Application submitted! We'll review it shortly.");
      setApplyApplicationId(res?.data?.id != null ? Number(res.data.id) : null);
    } catch (e) {
      const err = e as Error & { errors?: unknown };
      setApplyError(flattenValidationErrors(err?.errors) || err.message || "Could not submit your application");
    } finally {
      setApplySubmitting(false);
    }
  }, [applyForm]);

  const submitApplyDocument = useCallback(async () => {
    if (!applyDocument || applyApplicationId == null) return;
    setApplyDocSubmitting(true);
    setApplyDocError(null);
    try {
      await tutorMarketplaceApi.uploadApplicationDocument(applyApplicationId, applyDocumentType, applyDocument);
      setApplyDocDone(true);
    } catch (e) {
      const err = e as Error & { errors?: unknown };
      setApplyDocError(flattenValidationErrors(err?.errors) || err.message || "Could not upload the document");
    } finally {
      setApplyDocSubmitting(false);
    }
  }, [applyDocument, applyDocumentType, applyApplicationId]);

  const setFormField = useCallback((key: string, value: unknown) => {
    setRequestForm(prev => ({ ...prev, [key]: value }));
  }, []);

  const setApplyField = useCallback((key: string, value: unknown) => {
    setApplyForm(prev => ({ ...prev, [key]: value }));
  }, []);

  /** Merge a LocationPicker result into the tutor-request form. */
  const handleRequestLocation = useCallback((loc: LocationValue) => {
    setRequestForm(prev => ({ ...prev, ...loc }));
    // The picked location doubles as the student's "nearby" anchor — the
    // marketplace refetches sorted by distance from these coordinates.
    if (loc.gps_latitude != null && loc.gps_longitude != null) {
      setUserCoords({ lat: Number(loc.gps_latitude), lng: Number(loc.gps_longitude) });
    }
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
              {showcases.slice((showcasePage - 1) * SHOWCASES_PER_PAGE, showcasePage * SHOWCASES_PER_PAGE).map(s => {
                const grades = s.tutorProfile?.grades || [];
                const levels = [...new Set(grades.map(g => g.grade_level))].sort();
                const name = s.student?.name || "Top Achiever";
                const rating = Number(s.tutorProfile?.average_rating);
                // NaN > 0 is false, so null/missing ratings naturally skip the chip.
                const hasRating = rating > 0;
                return (
                  <div key={s.id} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-all flex items-center gap-4">
                    <Avatar name={name} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-900 truncate">{name}</h3>
                        {hasRating && (
                          <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold rounded-full flex items-center gap-1" title="Top rated tutor">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {rating.toFixed(1)}
                          </span>
                        )}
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
            <Pagination currentPage={showcasePage} totalPages={Math.ceil(showcases.length / SHOWCASES_PER_PAGE)} onPageChange={setShowcasePage} />
          </div>
        )}

        {/* ── Tutor directory ── */}
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-1 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-primary" /> Tutor Directory
          </h2>
          <p className="text-sm text-gray-500 mb-5">
            {userCoords ? (
              <span className="flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-primary" />
                Showing tutors sorted by distance from your location ({userCoords.lat.toFixed(4)}, {userCoords.lng.toFixed(4)}) — closest first.
              </span>
            ) : (
              "Browse available tutors and request the right fit for you."
            )}
          </p>
          {locationError && (
            <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-5">{locationError}</p>
          )}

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
              <select
                value={regionFilter}
                onChange={e => { setRegionFilter(e.target.value); setTutorPage(1); }}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-white text-gray-600 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                aria-label="Filter by region"
              >
                <option value="all">All regions</option>
                {allRegions.map(r => (
                  <option key={r} value={r}>{r}{regionCounts.get(r) ? ` (${regionCounts.get(r)})` : ""}</option>
                ))}
              </select>
              <button
                onClick={locateMe}
                disabled={locating}
                title={userCoords ? "Tap to refresh your location — tutors sort closest-first" : "Sort tutors by distance from your location"}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 disabled:opacity-60 ${userCoords ? "bg-primary/10 text-primary border-primary/30" : "bg-white text-gray-600 border-gray-200 hover:border-primary/30"}`}
              >
                {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LocateFixed className="w-3.5 h-3.5" />}
                {userCoords ? "Nearby tutors" : "Use my location"}
              </button>
              {userCoords && (
                <button
                  onClick={() => { setUserCoords(null); setLocationError(null); }}
                  className="px-2.5 py-2 rounded-xl text-xs font-medium text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all"
                  title="Clear location — stop sorting by distance"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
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
              <button onClick={() => loadMarketplace()} className="px-4 py-2 bg-primary/10 text-primary text-sm font-semibold rounded-xl hover:bg-primary/20 transition">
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
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredTutors.slice((tutorPage - 1) * TUTORS_PER_PAGE, tutorPage * TUTORS_PER_PAGE).map(tutor => {
                const rate = tutorRate(tutor);
                const levels = [...new Set((tutor.grades || []).map(g => g.grade_level))].sort((a, b) => a - b);
                // Dedup subjects by name but KEEP each row's region so
                // region-specific rows (grades 6–8 mother tongues like
                // Afaan Oromoo) can be tagged on the chip.
                const subjectList: TutorSubject[] = [];
                const seenSubjects = new Set<string>();
                for (const s of tutor.subjects || []) {
                  const name = s.subject_name;
                  if (!name || seenSubjects.has(name)) continue;
                  seenSubjects.add(name);
                  subjectList.push(s);
                  if (subjectList.length === 4) break;
                }
                const name = tutor.student?.name || "Anonymous Tutor";
                const region = String(tutor.region || "").trim()
                  || [...new Set((tutor.subjects || []).map(s => String(s.region || "").trim()).filter(Boolean))][0]
                  || "";
                // Mother-tongue subjects for the tutor's own region — these
                // rows are region-specific even if the row's region is blank.
                const tutorMotherTongues = regionalSubjectsForRegion(region);
                const distanceKm = tutor.distance_km != null ? Number(tutor.distance_km) : null;
                return (
                  <div key={tutor.id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col group">
                    <div className="flex items-center gap-4 mb-4">
                      <Avatar name={name} />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-gray-900 truncate group-hover:text-primary transition-colors">{name}</h3>
                        <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                          <BadgeCheck className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="uppercase text-[10px] font-semibold tracking-wide">Verified Tutor</span>
                          {region && (
                            <span className="flex items-center gap-0.5 text-emerald-600">
                              <span className="text-gray-300">•</span>
                              <MapPin className="w-3 h-3" />
                              <span className="normal-case tracking-normal text-[11px] font-medium">{region}</span>
                            </span>
                          )}
                          {distanceKm != null && (
                            <span className="flex items-center gap-0.5 text-sky-600">
                              <span className="text-gray-300">•</span>
                              <Navigation className="w-3 h-3" />
                              <span className="normal-case tracking-normal text-[11px] font-medium">{formatDistance(distanceKm)}</span>
                            </span>
                          )}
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

                    {subjectList.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-5">
                        {subjectList.map(subject => {
                          // A chip is region-specific only when the subject IS a
                          // mother-tongue curriculum subject for the row's region
                          // (or the tutor's region). Every tutor_subjects row now
                          // carries a region, so row-region presence alone would
                          // badge Mathematics/Physics/etc. too — the name-in-map
                          // check keeps the marker meaningful.
                          const rowRegion = String(subject.region || "").trim();
                          const rowTongues = regionalSubjectsForRegion(rowRegion);
                          const inRowTongues = rowTongues.includes(subject.subject_name);
                          const inTutorTongues = tutorMotherTongues.includes(subject.subject_name);
                          const isRegional = inRowTongues || inTutorTongues;
                          const chipRegion = (inRowTongues ? rowRegion : "")
                            || (inTutorTongues ? region : "");
                          return (
                            <span
                              key={subject.subject_name}
                              className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg inline-flex items-center gap-1.5 ${isRegional ? "bg-amber-50 border border-amber-200 text-amber-700" : "bg-gray-50 border border-gray-200 text-gray-600"}`}
                            >
                              {subject.subject_name}
                              {isRegional && chipRegion && (
                                <span
                                  className="inline-flex items-center gap-0.5 px-1 py-px rounded bg-amber-100 text-amber-600 text-[9px] font-bold uppercase tracking-wide"
                                  title={`Regional subject — ${chipRegion} (grades 6–8 mother-tongue curriculum)`}
                                >
                                  <MapPin className="w-2.5 h-2.5" />
                                  {shortRegionName(chipRegion)}
                                </span>
                              )}
                            </span>
                          );
                        })}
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
            <Pagination currentPage={tutorPage} totalPages={Math.ceil(filteredTutors.length / TUTORS_PER_PAGE)} onPageChange={setTutorPage} />
          </>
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
                        // Subject list is grade-specific — clear stale picks.
                        setFormField("subject", []);
                      }}>
                      <option value="">Select grade...</option>
                      {GRADE_LEVELS.map(g => <option key={g} value={g}>Grade {g}</option>)}
                    </select>
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Subjects" required>
                      {!requestGrade ? (
                        <p className="text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5">
                          Select a grade level above to see available subjects.
                        </p>
                      ) : subjectsLoading ? (
                        <p className="text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 flex items-center gap-1.5">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading subjects...
                        </p>
                      ) : subjectOptions.length === 0 ? (
                        <input className={inputCls}
                          placeholder="Type a subject (no tutors registered for this grade yet)"
                          value={String(requestForm.subject || "")}
                          onChange={e => setFormField("subject", e.target.value.split(",").map(s => s.trim()).filter(Boolean))} />
                      ) : (
                        <>
                          <div className="flex flex-wrap gap-2">
                            {subjectOptions.map(subj => {
                              const arr: string[] = Array.isArray(requestForm.subject) ? (requestForm.subject as string[]) : [];
                              const active = arr.includes(subj);
                              return (
                                <label key={subj} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer border transition-all select-none ${
                                  active ? "bg-primary/10 border-primary/50 text-primary" : "bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                                }`}>
                                  <input
                                    type="checkbox"
                                    className="sr-only"
                                    checked={active}
                                    onChange={() => setFormField("subject", active ? arr.filter(s => s !== subj) : [...arr, subj])}
                                  />
                                  <span className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                                    active ? "bg-primary border-primary" : "bg-white border-gray-300"
                                  }`}>
                                    {active && <Check className="w-3 h-3 text-white" />}
                                  </span>
                                  {subj}
                                </label>
                              );
                            })}
                          </div>
                          {Array.isArray(requestForm.subject) && (requestForm.subject as string[]).length > 0 && (
                            <p className="text-[11px] text-gray-400 mt-1.5">
                              {(requestForm.subject as string[]).length} selected
                            </p>
                          )}
                        </>
                      )}
                      {requestGrade && ["6", "7", "8"].includes(requestGrade) && requestRegion && regionalSubjectsForRegion(requestRegion).length > 0 && (
                        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
                          <Sparkles className="w-3 h-3 inline-block mr-1 -mt-0.5" />
                          Grades 6–8 in {requestRegion} also teach:{' '}
                          <span className="font-semibold">{regionalSubjectsForRegion(requestRegion).join(", ")}</span>
                        </p>
                      )}
                    </Field>
                  </div>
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
                <div className="py-4">
                  <div className="text-center">
                    <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                    </div>
                    <h4 className="text-lg font-bold text-gray-900 mb-2">Application submitted! 🎉</h4>
                    <p className="text-sm text-gray-500 mb-5">{applyResult}</p>
                  </div>

                  {applyDocDone ? (
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-2 text-emerald-600 text-sm font-semibold mb-4">
                        <CheckCircle2 className="w-5 h-5" /> Document uploaded & pending review
                      </div>
                      <button onClick={() => setApplyOpen(false)} className="px-6 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all">
                        Done
                      </button>
                    </div>
                  ) : (
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4 text-primary" />
                        <span className="text-sm font-bold text-gray-800">Upload a verification document</span>
                      </div>
                      <p className="text-xs text-gray-500 mb-3">
                        We need a supporting document (national ID, certificate, or photo) to verify your application.
                      </p>
                      <select className={inputCls + " mb-2"} value={applyDocumentType} onChange={e => setApplyDocumentType(e.target.value)}>
                        <option value="national_id">National ID / Kebele ID</option>
                        <option value="certificate">Academic Certificate</option>
                        <option value="profile_photo">Profile Photo</option>
                        <option value="other">Other</option>
                      </select>
                      <label className={`flex flex-col items-center justify-center gap-2 px-4 py-5 rounded-xl border-2 border-dashed cursor-pointer transition-all text-center mb-3 ${
                        applyDocument ? "border-primary/60 bg-primary/5" : "border-gray-300 bg-white hover:border-primary/40 hover:bg-primary/5"
                      }`}>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                          className="sr-only"
                          onChange={e => setApplyDocument(e.target.files?.[0] ?? null)}
                        />
                        {applyDocument ? (
                          <>
                            <FileText className="w-6 h-6 text-primary" />
                            <span className="text-xs font-semibold text-gray-800 break-all max-w-full">{applyDocument.name}</span>
                          </>
                        ) : (
                          <>
                            <UploadCloud className="w-6 h-6 text-gray-400" />
                            <span className="text-xs font-semibold text-gray-600">Click to upload (PDF, JPG, PNG, DOC)</span>
                          </>
                        )}
                      </label>
                      {applyDocError && (
                        <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-2">{applyDocError}</p>
                      )}
                      <button
                        onClick={submitApplyDocument}
                        disabled={applyDocSubmitting || !applyDocument}
                        className="w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white font-bold rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {applyDocSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</> : <><UploadCloud className="w-4 h-4" /> Upload Document</>}
                      </button>
                      <button
                        onClick={() => setApplyOpen(false)}
                        className="w-full mt-2 py-2.5 text-sm font-semibold text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition"
                      >
                        Skip for now
                      </button>
                    </div>
                  )}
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
                        <>
                          <div className="flex flex-wrap gap-2 mb-2">
                            {applySubjectOptions.map(subj => {
                              const arr: string[] = Array.isArray(applyForm.subjects) ? (applyForm.subjects as string[]) : [];
                              const active = arr.includes(subj);
                              return (
                                <label key={subj} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer border transition-all select-none ${
                                  active ? "bg-primary/10 border-primary/50 text-primary" : "bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                                }`}>
                                  <input
                                    type="checkbox"
                                    className="sr-only"
                                    checked={active}
                                    onChange={() => toggleInArray("subjects", subj)}
                                  />
                                  <span className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
                                    active ? "bg-primary border-primary" : "bg-white border-gray-300"
                                  }`}>
                                    {active && <Check className="w-3 h-3 text-white" />}
                                  </span>
                                  {subj}
                                </label>
                              );
                            })}
                          </div>
                          {Array.isArray(applyForm.subjects) && (applyForm.subjects as string[]).length > 0 && (
                            <p className="text-[11px] text-gray-400">
                              {(applyForm.subjects as string[]).length} selected
                            </p>
                          )}
                        </>
                      )}
                      {applyGrades.some(g => ["6", "7", "8"].includes(String(g))) && applyRegion && regionalSubjectsForRegion(applyRegion).length > 0 && (
                        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
                          <Sparkles className="w-3 h-3 inline-block mr-1 -mt-0.5" />
                          Grades 6–8 in {applyRegion} also teach:{' '}
                          <span className="font-semibold">{regionalSubjectsForRegion(applyRegion).join(", ")}</span>
                        </p>
                      )}
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Verification Document" required>
                      <div className="space-y-2.5">
                        <select className={inputCls} value={applyDocumentType} onChange={e => setApplyDocumentType(e.target.value)}>
                          <option value="national_id">National ID / Kebele ID</option>
                          <option value="certificate">Academic Certificate</option>
                          <option value="profile_photo">Profile Photo</option>
                          <option value="other">Other</option>
                        </select>
                        <label className={`flex flex-col items-center justify-center gap-2 px-4 py-6 rounded-xl border-2 border-dashed cursor-pointer transition-all text-center ${
                          applyDocument ? "border-primary/60 bg-primary/5" : "border-gray-300 bg-gray-50 hover:border-primary/40 hover:bg-primary/5"
                        }`}>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                            className="sr-only"
                            onChange={e => setApplyDocument(e.target.files?.[0] ?? null)}
                          />
                          {applyDocument ? (
                            <>
                              <FileText className="w-7 h-7 text-primary" />
                              <span className="text-xs font-semibold text-gray-800 break-all max-w-full">{applyDocument.name}</span>
                              <span className="text-[11px] text-gray-400">{(applyDocument.size / 1024).toFixed(0)} KB — click to replace</span>
                            </>
                          ) : (
                            <>
                              <UploadCloud className="w-7 h-7 text-gray-400" />
                              <span className="text-xs font-semibold text-gray-600">Click to upload (PDF, JPG, PNG, DOC)</span>
                              <span className="text-[11px] text-gray-400">Max 5 MB — used to verify your identity & qualifications</span>
                            </>
                          )}
                        </label>
                      </div>
                    </Field>
                  </div>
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
