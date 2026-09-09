"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search, GraduationCap, MapPin, Clock, Calendar, Star, CheckCircle2,
  Loader2, ArrowLeft, RefreshCw, BadgeCheck, Users, BookOpen, Sparkles,
  ThumbsUp, Wallet, Target, MessageSquare, ShieldCheck
} from "lucide-react";
import { tutorMarketplaceApi, flattenValidationErrors } from "@shared/lib/apiClient";
import { ActionButton } from "@/shared/components/ui/ActionButton";

// ─── Types (mirror TutorRequestResource from ofijan-backend) ────────────────

interface RecommendationTutor {
  id?: number;
  bio?: string | null;
  teaching_mode?: string | null;
  hourly_rate?: number | string | null;
  average_rating?: number | string | null;
  total_reviews?: number;
  years_experience?: number;
  city?: string | null;
  area?: string | null;
  user?: { id?: number; name?: string; avatar?: string | null } | null;
  subjects?: string[] | null;
}

interface Recommendation {
  id: number;
  tutor_profile_id?: number;
  distance_km?: number | string | null;
  overall_score?: number | string | null;
  subject_match_score?: number | string | null;
  grade_match_score?: number | string | null;
  rating_score?: number | string | null;
  experience_score?: number | string | null;
  hourly_rate_fit_score?: number | string | null;
  hourly_rate?: number | string | null;
  tutor_rating?: number | string | null;
  years_experience?: number;
  is_preferred_by_requester?: boolean;
  is_assigned?: boolean;
  tutor?: RecommendationTutor | null;
}

interface TutorRequestData {
  id?: number;
  requester_full_name?: string;
  requester_phone?: string;
  requester_email?: string;
  subject?: string;
  grade_level?: string;
  learning_goal?: string;
  learning_goal_other?: string;
  teaching_mode?: string;
  country?: string;
  region?: string;
  city?: string;
  area?: string;
  address?: string;
  preferred_days?: string[] | null;
  preferred_start_time?: string;
  preferred_end_time?: string;
  hours_per_week?: number;
  min_budget_hour?: number;
  max_budget_hour?: number;
  additional_notes?: string;
  status?: string;
  admin_notes?: string | null;
  recommendations?: Recommendation[];
  created_at?: string;
}

interface RequestPayload {
  success?: boolean;
  message?: string;
  data?: TutorRequestData | null;
}

// ─── Labels & helpers ───────────────────────────────────────────────────────

const LEARNING_GOAL_LABELS: Record<string, string> = {
  entrance_exam: "Entrance Exam",
  exit_exam: "Exit Exam",
  coe: "COE",
  school_exam: "School Exam",
  university_course: "University Course",
  other: "Other",
};

const TEACHING_MODE_LABELS: Record<string, string> = {
  online: "Online",
  physical: "Physical",
  both: "Online & Physical",
};

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  pending: { label: "Pending", cls: "bg-amber-100 text-amber-700 border-amber-200" },
  matched: { label: "Matched", cls: "bg-blue-100 text-blue-700 border-blue-200" },
  assigned: { label: "Assigned", cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  completed: { label: "Completed", cls: "bg-gray-100 text-gray-600 border-gray-200" },
  cancelled: { label: "Cancelled", cls: "bg-red-100 text-red-600 border-red-200" },
};

function score(value: number | string | null | undefined): number {
  const n = Number(value);
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function scoreColor(n: number): string {
  if (n >= 75) return "text-emerald-600";
  if (n >= 50) return "text-amber-600";
  return "text-red-500";
}

function barColor(n: number): string {
  if (n >= 75) return "bg-emerald-500";
  if (n >= 50) return "bg-amber-500";
  return "bg-red-400";
}

function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function capitalize(s?: string): string {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Pull the request object out of the { success, message, meta, data } wrapper. */
function unwrapRequest(payload: RequestPayload | undefined): TutorRequestData | null {
  return payload?.data ?? null;
}

// ─── Small shared UI ────────────────────────────────────────────────────────

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] text-gray-500 font-medium">{label}</span>
        <span className={`text-[11px] font-bold ${scoreColor(value)}`}>{value}%</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${barColor(value)}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function DetailItem({ icon: Icon, label, value }: { icon: any; label: string; value?: string | number | null }) {
  if (value == null || value === "" || value === "0") return null;
  return (
    <div className="flex items-start gap-2.5">
      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-gray-400 font-semibold">{label}</p>
        <p className="text-sm text-gray-800 font-medium">{value}</p>
      </div>
    </div>
  );
}

// ─── Main page ──────────────────────────────────────────────────────────────

export default function TutorRequestStatusPage({ requestId }: { requestId: string }) {
  const [request, setRequest] = useState<TutorRequestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSaveMessage(null);
    setSaveError(null);
    try {
      const res = (await tutorMarketplaceApi.getTutorRequest(requestId)) as RequestPayload;
      const data = unwrapRequest(res);
      if (!data) {
        setError("We couldn't find this tutor request. Check the link or request a new tutor.");
        return;
      }
      setRequest(data);
      // Pre-select tutors the requester already preferred.
      const preferred = (data.recommendations || [])
        .filter(r => r.is_preferred_by_requester && r.tutor_profile_id != null)
        .map(r => Number(r.tutor_profile_id));
      setSelected(new Set(preferred));
    } catch (e) {
      const err = e as Error & { status?: number };
      setError(
        err?.status === 404
          ? "We couldn't find this tutor request. Check the link or request a new tutor."
          : err.message || "Could not load this tutor request",
      );
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => {
    void load();
  }, [load]);

  const togglePreferred = useCallback((tutorProfileId: number) => {
    setSaveMessage(null);
    setSaveError(null);
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(tutorProfileId)) next.delete(tutorProfileId);
      else next.add(tutorProfileId);
      return next;
    });
  }, []);

  const savePreferred = useCallback(async () => {
    if (!request?.id) return;
    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      await tutorMarketplaceApi.selectPreferredTutors(request.id, [...selected]);
      setSaveMessage("Your preferred tutors have been saved. Our team will prioritize them when matching.");
    } catch (e) {
      const err = e as Error & { errors?: unknown };
      setSaveError(flattenValidationErrors(err?.errors) || err.message || "Could not save your preferences");
    } finally {
      setSaving(false);
    }
  }, [request?.id, selected]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-56 bg-gray-200 rounded-xl" />
            <div className="h-40 bg-gray-200 rounded-2xl" />
            <div className="h-5 w-72 bg-gray-200 rounded-lg" />
            <div className="grid sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-52 bg-gray-200 rounded-2xl" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="min-h-screen bg-gray-50 py-10">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <Link href="/tutor-marketplace" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary transition mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Tutor Marketplace
          </Link>
          <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center">
            <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-lg font-semibold text-gray-800 mb-2">Request not found</p>
            <p className="text-sm text-gray-500 mb-5">{error}</p>
            <button onClick={() => void load()} className="px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all inline-flex items-center gap-2">
              <RefreshCw className="w-4 h-4" /> Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const status = STATUS_CONFIG[request.status || "pending"] || STATUS_CONFIG.pending;
  const recommendations = request.recommendations || [];
  const selectedCount = selected.size;
  const learningGoal = request.learning_goal ? (LEARNING_GOAL_LABELS[request.learning_goal] || capitalize(request.learning_goal)) : undefined;
  const teachingMode = request.teaching_mode ? (TEACHING_MODE_LABELS[request.teaching_mode] || capitalize(request.teaching_mode)) : undefined;
  const location = [request.area, request.city, request.region, request.country].filter(Boolean).join(", ");

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#594fb6] via-[#4c3fa8] to-[#3b2f8f] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <Link href="/tutor-marketplace" className="inline-flex items-center gap-2 text-white/70 hover:text-white text-sm transition mb-5">
            <ArrowLeft className="w-4 h-4" /> Back to Tutor Marketplace
          </Link>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-3">
              <Target className="w-7 h-7 text-yellow-300" /> My Tutor Request
            </h1>
            <span className={`px-3 py-1 text-xs font-bold rounded-full border ${status.cls}`}>{status.label}</span>
          </div>
          <p className="text-white/70 text-sm mb-6">
            Request #{request.id} · Submitted {formatDate(request.created_at)}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-white/80 text-sm">
            <span className="flex items-center gap-1.5"><BookOpen className="w-4 h-4 text-yellow-300" /> {request.subject}</span>
            <span className="flex items-center gap-1.5"><GraduationCap className="w-4 h-4 text-yellow-300" /> Grade {request.grade_level}</span>
            <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-yellow-300" /> {location || "Location not set"}</span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* ── Request details ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-5 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" /> Request Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <DetailItem icon={BookOpen} label="Subject" value={request.subject} />
            <DetailItem icon={GraduationCap} label="Grade Level" value={request.grade_level ? `Grade ${request.grade_level}` : null} />
            <DetailItem icon={Target} label="Learning Goal" value={learningGoal} />
            {request.learning_goal === "other" && <DetailItem icon={Target} label="Goal Details" value={request.learning_goal_other} />}
            <DetailItem icon={ShieldCheck} label="Teaching Mode" value={teachingMode} />
            <DetailItem icon={MapPin} label="Location" value={location || null} />
            {request.address && <DetailItem icon={MapPin} label="Address" value={request.address} />}
            <DetailItem icon={Calendar} label="Preferred Days" value={request.preferred_days?.length ? request.preferred_days.map(d => capitalize(d)).join(", ") : null} />
            <DetailItem icon={Clock} label="Preferred Time" value={request.preferred_start_time ? `${request.preferred_start_time} – ${request.preferred_end_time || "flexible"}` : null} />
            <DetailItem icon={Clock} label="Hours / Week" value={request.hours_per_week ? `${request.hours_per_week}h` : null} />
            <DetailItem icon={Wallet} label="Budget / Hour" value={request.min_budget_hour != null ? `${request.min_budget_hour}${request.max_budget_hour != null ? ` – ${request.max_budget_hour}` : ""} ETB` : null} />
            <DetailItem icon={Users} label="Requested By" value={request.requester_full_name} />
          </div>
          {request.additional_notes && (
            <div className="mt-5 pt-5 border-t border-gray-100">
              <p className="text-[11px] uppercase tracking-wide text-gray-400 font-semibold mb-1.5">Additional Notes</p>
              <p className="text-sm text-gray-600 leading-relaxed">{request.additional_notes}</p>
            </div>
          )}
          {request.admin_notes && (
            <div className="mt-5 pt-5 border-t border-gray-100 bg-amber-50/60 rounded-xl px-4 py-3">
              <p className="text-[11px] uppercase tracking-wide text-amber-600 font-semibold mb-1">Note from our team</p>
              <p className="text-sm text-amber-800">{request.admin_notes}</p>
            </div>
          )}
        </div>

        {/* ── Recommendations ── */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500" /> Recommended Tutors
              <span className="text-sm font-medium text-gray-400">({recommendations.length})</span>
            </h2>
            {selectedCount > 0 && (
              <span className="text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full">
                {selectedCount} preferred selected
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mb-5">
            {recommendations.length > 0
              ? "Our matching engine ranked these tutors for you. Select your preferred tutors to help our team match you faster."
              : "No tutor matches found yet — our team is reviewing your request. Check back soon."}
          </p>
        </div>

        {recommendations.length > 0 ? (
          <div className="space-y-4 mb-8">
            {recommendations.map(rec => {
              const overall = score(rec.overall_score);
              const tp = rec.tutor;
              const tutorName = tp?.user?.name || "Tutor";
              const subjects = tp?.subjects?.slice(0, 4) || [];
              const isSelected = rec.tutor_profile_id != null && selected.has(Number(rec.tutor_profile_id));
              const assigned = Boolean(rec.is_assigned);
              return (
                <div
                  key={rec.id}
                  className={`bg-white rounded-2xl border p-5 sm:p-6 shadow-sm transition-all ${isSelected ? "border-primary/40 ring-2 ring-primary/20" : "border-gray-100 hover:shadow-md"}`}
                >
                  <div className="flex flex-col sm:flex-row gap-5">
                    {/* Score ring */}
                    <div className="flex sm:flex-col items-center gap-3 sm:gap-2 sm:w-24 flex-shrink-0">
                      <div className={`relative w-16 h-16 rounded-full flex items-center justify-center text-lg font-extrabold ${scoreColor(overall)}`}
                        style={{ background: `conic-gradient(currentColor ${overall}%, #f3f4f6 ${overall}% 100%)`, color: overall >= 50 ? undefined : "#ef4444" }}>
                        <div className="absolute inset-[5px] bg-white rounded-full flex items-center justify-center">
                          {overall}%
                        </div>
                      </div>
                      <span className="text-[11px] text-gray-400 font-semibold uppercase tracking-wide">Match</span>
                    </div>

                    {/* Tutor info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="font-bold text-gray-900 text-base">{tutorName}</h3>
                        <span className="w-2 h-2 rounded-full bg-emerald-400" title="Available" />
                        <span className="flex items-center gap-1 text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full font-semibold uppercase">
                          <BadgeCheck className="w-3 h-3" /> Verified
                        </span>
                        {assigned && (
                          <span className="flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full font-semibold uppercase">
                            <CheckCircle2 className="w-3 h-3" /> Assigned
                          </span>
                        )}
                        {rec.is_preferred_by_requester && (
                          <span className="flex items-center gap-1 text-[10px] text-primary bg-primary/10 px-2 py-0.5 rounded-full font-semibold uppercase">
                            <ThumbsUp className="w-3 h-3" /> Preferred
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mb-1.5">
                        {tp?.teaching_mode ? TEACHING_MODE_LABELS[tp.teaching_mode] || capitalize(tp.teaching_mode) : ""}
                        {tp?.city || tp?.area ? ` · ${[tp.area, tp.city].filter(Boolean).join(", ")}` : ""}
                        {rec.distance_km != null ? ` · ${Number(rec.distance_km).toFixed(1)} km away` : ""}
                      </p>
                      <p className="text-sm text-gray-500 leading-relaxed mb-3 line-clamp-2">
                        {tp?.bio || "Experienced tutor ready to help you reach your goals."}
                      </p>

                      {/* Sub-scores */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-3 mb-4">
                        <ScoreBar label="Subject Match" value={score(rec.subject_match_score)} />
                        <ScoreBar label="Grade Match" value={score(rec.grade_match_score)} />
                        <ScoreBar label="Experience" value={score(rec.experience_score)} />
                        <ScoreBar label="Rating" value={score(rec.rating_score)} />
                        <ScoreBar label="Rate Fit" value={score(rec.hourly_rate_fit_score)} />
                        <div className="flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          <span className="text-xs text-gray-600 font-semibold">
                            {Number(rec.tutor_rating || 0) > 0 ? `${Number(rec.tutor_rating).toFixed(1)} (${tp?.total_reviews ?? 0})` : "No reviews yet"}
                          </span>
                        </div>
                      </div>

                      {/* Subjects + rate + action */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {subjects.map(subj => (
                            <span key={subj} className="px-2.5 py-1 bg-primary/10 text-primary text-[11px] font-semibold rounded-lg">{subj}</span>
                          ))}
                          {tp?.hourly_rate != null && (
                            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 text-[11px] font-bold rounded-lg border border-emerald-100">
                              {Number(tp.hourly_rate) > 0 ? `${Number(tp.hourly_rate)} ETB/hr` : "Rate negotiable"}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {tp?.user?.id != null && (
                            <Link
                              href={`/student/messages?with=${encodeURIComponent(String(tp.user.id))}&name=${encodeURIComponent(tutorName)}`}
                              className="px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 bg-primary/10 text-primary hover:bg-primary hover:text-white"
                            >
                              <MessageSquare className="w-4 h-4" /> Message
                            </Link>
                          )}
                          <button
                            onClick={() => rec.tutor_profile_id != null && togglePreferred(Number(rec.tutor_profile_id))}
                            disabled={rec.tutor_profile_id == null || assigned}
                            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-1.5 ${isSelected
                              ? "bg-primary text-white hover:bg-primary-dark"
                              : "bg-white border border-gray-200 text-gray-600 hover:border-primary/40 hover:text-primary"
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {assigned ? (
                              <><CheckCircle2 className="w-4 h-4" /> Assigned</>
                            ) : isSelected ? (
                              <><CheckCircle2 className="w-4 h-4" /> Preferred</>
                            ) : (
                              <><ThumbsUp className="w-4 h-4" /> Select as Preferred</>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center mb-8">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 font-medium mb-1">No recommendations yet</p>
            <p className="text-sm text-gray-400">Tutors will appear here as soon as our team processes your request.</p>
          </div>
        )}

        {/* Save preferred tutors */}
        {recommendations.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky bottom-4">
            <div>
              <p className="text-sm font-semibold text-gray-800">
                {selectedCount > 0 ? `${selectedCount} tutor${selectedCount > 1 ? "s" : ""} selected as preferred` : "No tutors selected yet"}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">Your selections help our team match you with the right tutor.</p>
              {saveMessage && (
                <p className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-1.5 mt-2 inline-block">{saveMessage}</p>
              )}
              {saveError && (
                <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-1.5 mt-2 inline-block">{saveError}</p>
              )}
            </div>
            <ActionButton
              actionType="save"
              onClick={() => savePreferred()}
              disabled={saving || selectedCount === 0}
              label={saving ? "Saving..." : "Save Preferred Tutors"}
              className="px-6 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-lg hover:shadow-primary/25 hover:scale-[1.02] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
            />
          </div>
        )}

        {/* Help CTA */}
        <div className="mt-8 bg-gradient-to-br from-[#3b2f8f] via-[#4c3fa8] to-[#594fb6] rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center flex-shrink-0">
              <MessageSquare className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <h3 className="font-bold">Need a different tutor?</h3>
              <p className="text-white/70 text-sm">Submit another request or browse the full directory.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Link href="/tutor-marketplace" className="px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-bold rounded-xl transition-all">
              Browse Tutors
            </Link>
            <Link href="/tutor-marketplace#request" className="px-5 py-2.5 bg-gradient-to-r from-yellow-400 to-amber-500 text-gray-900 text-sm font-bold rounded-xl transition-all hover:scale-[1.03]">
              New Request
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
