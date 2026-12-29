"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2, Clock3,
  GraduationCap, Loader2, Sparkles, WandSparkles
} from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";
import { studyPlanApi } from "../studyPlanApi";
import { localDateKey, formatStudyDate, daysUntil } from "../studyPlanDates";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
type DayName = typeof DAYS[number];
type Slot = { enabled: boolean; start: string; end: string };
type Department = { id: number | string; name: string; college?: string | null };

const DEFAULT_SCHEDULE: Record<DayName, Slot> = {
  Monday: { enabled: true, start: "08:00", end: "10:00" },
  Tuesday: { enabled: true, start: "08:00", end: "10:00" },
  Wednesday: { enabled: true, start: "08:00", end: "10:00" },
  Thursday: { enabled: true, start: "08:00", end: "10:00" },
  Friday: { enabled: true, start: "08:00", end: "10:00" },
  Saturday: { enabled: false, start: "09:00", end: "11:00" },
  Sunday: { enabled: false, start: "09:00", end: "11:00" },
};

function minutesBetween(start: string, end: string) {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return (eh * 60 + em) - (sh * 60 + sm);
}

function getBlueprintSummary(payload: unknown) {
  const p = payload as Record<string, unknown> | Array<unknown> | null | undefined;
  const list = Array.isArray(p) ? p : Array.isArray((p as Record<string, unknown>)?.data) ? (p as Record<string, unknown>).data as Array<unknown> : [];
  const dataObject = (p as Record<string, unknown>)?.data && !Array.isArray((p as Record<string, unknown>).data) ? (p as Record<string, unknown>).data as Record<string, unknown> : null;
  const blueprint = (list[0] as Record<string, unknown>) ?? dataObject?.blueprint ?? (dataObject?.themes ? dataObject : null) ?? (p as Record<string, unknown>)?.blueprint ?? ((p as Record<string, unknown>)?.themes ? p : null);
  const themes = Array.isArray((blueprint as Record<string, unknown>)?.themes) ? (blueprint as Record<string, unknown>).themes as Array<unknown> : [];
  const courses = themes.flatMap((theme) => Array.isArray((theme as Record<string, unknown>)?.courses) ? (theme as Record<string, unknown>).courses as Array<unknown> : []);
  return { available: Boolean(blueprint), themes: themes.length, courses: courses.length };
}

export default function StudyPlanWizard({ onCompleted }: { onCompleted?: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [department, setDepartment] = useState<Department | null>(null);
  const [dateMode, setDateMode] = useState<"known" | "estimate">("estimate");
  const [examDate, setExamDate] = useState("");
  const [schedule, setSchedule] = useState<Record<DayName, Slot>>(DEFAULT_SCHEDULE);
  const [blueprint, setBlueprint] = useState<{ available: boolean; themes: number; courses: number } | null>(null);
  const [blueprintLoading, setBlueprintLoading] = useState(false);
  const [blueprintError, setBlueprintError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    apiClient.auth.getProfile()
      .then((res: Record<string, unknown>) => {
        if (!alive) return;

        // The v1 API may wrap the resource in { success, data: { user } },
        // while older deployments return { user } directly. Normalize both
        // envelopes before reading the student's department.
        const data = (res?.data && typeof res.data === "object"
          ? res.data
          : res) as Record<string, unknown>;
        const profile = (data?.user && typeof data.user === "object"
          ? data.user
          : data) as Record<string, unknown>;

        const departmentValue = profile.department ?? profile.department_detail;
        const departmentObject = departmentValue && typeof departmentValue === "object"
          ? departmentValue as Record<string, unknown>
          : null;
        const id = profile.department_id
          ?? profile.dept_id
          ?? departmentObject?.id;
        const name = typeof departmentValue === "string"
          ? departmentValue
          : (departmentObject?.name
            ?? profile.department_name
            ?? "");

        if (id !== null && id !== undefined && String(name).trim()) {
          setDepartment({ id: id as string | number, name: String(name).trim() });
          setProfileError("");
        }
      })
      .catch(() => {
        if (alive) {
          setProfileError("We couldn't load your student profile. Please refresh the page and try again. If the problem continues, open your profile to check your department.");
        }
      })
      .finally(() => { if (alive) setProfileLoading(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!department) {
      setBlueprint(null);
      return;
    }
    let alive = true;
    setBlueprintLoading(true);
    setBlueprintError("");
    apiClient.blueprint.getDepartmentTree(department.id)
      .then((res: unknown) => {
        if (alive) setBlueprint(getBlueprintSummary(res));
      })
      .catch(() => {
        if (alive) {
          setBlueprint(null);
          setBlueprintError("The department blueprint could not be checked right now.");
        }
      })
      .finally(() => { if (alive) setBlueprintLoading(false); });
    return () => { alive = false; };
  }, [department]);

  const enabledDays = useMemo(() => DAYS.filter((day) => schedule[day].enabled), [schedule]);
  const weeklyMinutes = useMemo(() => enabledDays.reduce((total, day) => {
    const slot = schedule[day];
    return total + Math.max(0, minutesBetween(slot.start, slot.end));
  }, 0), [enabledDays, schedule]);
  const totalWeeklyHours = weeklyMinutes / 60;
  const dateValid = dateMode === "estimate" || (Boolean(examDate) && examDate > localDateKey());
  const scheduleValid = enabledDays.length > 0 && enabledDays.every((day) => {
    const slot = schedule[day];
    return minutesBetween(slot.start, slot.end) >= 30;
  });

  const updateSlot = (day: DayName, patch: Partial<Slot>) => {
    setSchedule((current) => ({ ...current, [day]: { ...current[day], ...patch } }));
  };

  const createPlan = async () => {
    if (!department || !dateValid || !scheduleValid) return;
    setSaving(true);
    setError("");
    try {
      await studyPlanApi.createStudyPlan({
        goal_type: "Exit Exam",
        department_id: department.id,
        department_name: department.name,
        exam_date: dateMode === "known" ? examDate : null,
        daily_hours: weeklyMinutes / enabledDays.length / 60,
        weekly_schedule: schedule,
      });
      onCompleted?.();
      if (!onCompleted) router.push("/student/study-plan/today");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't create your plan. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const stepLabels = ["Your exam", "Your time", "Review"];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minimumExamDate = localDateKey(tomorrow);
  const estimatedDays = dateMode === "estimate" ? 30 : daysUntil(examDate);
  const estimatedDate = dateMode === "estimate"
    ? new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 30)
    : null;

  return (
    <section className="mx-auto max-w-5xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_28px_90px_-54px_rgba(31,24,87,0.45)]">
      <div className="relative overflow-hidden bg-[#17143f] px-6 py-8 text-white sm:px-9 sm:py-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-indigo-400/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-violet-100">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Ofijan Study Coach
            </div>
            <h1 className="mt-4 max-w-2xl text-3xl font-black tracking-tight sm:text-4xl">Build a plan that gets you ready for Exit Exam day.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-violet-100/75">Your registered department, exam timeline and available study hours help Ofijan build a daily curriculum roadmap.</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.07] p-2">
            {stepLabels.map((label, index) => (
              <div key={label} className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold ${step === index + 1 ? "bg-white text-[#33276f]" : "text-white/55"}`}>
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${step === index + 1 ? "bg-[#594fb6] text-white" : "bg-white/10"}`}>{index + 1}</span>
                <span className="hidden sm:inline">{label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="relative mt-7 h-1 overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-violet-300 transition-all duration-300" style={{ width: `${step / 3 * 100}%` }} />
        </div>
      </div>

      <div className="p-5 sm:p-9">
        {step === 1 && (
          <div className="space-y-8">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#594fb6]">01 / Exam details</p>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">Your registered department</h2>
              <p className="mt-2 text-sm text-slate-500">Your registered department is used automatically. Study plans cannot be created for another department.</p>
            </div>
            {profileLoading ? (
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-5 text-sm text-slate-500"><Loader2 className="h-5 w-5 animate-spin text-[#594fb6]" /> Checking your student profile…</div>
            ) : department ? (
              <div className="flex flex-col gap-4 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-5 sm:flex-row sm:items-center">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#594fb6] text-white shadow-lg shadow-violet-900/15"><GraduationCap className="h-7 w-7" /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-violet-700">Your registered department</p>
                  <p className="mt-1 text-lg font-extrabold text-slate-950">{department.name}</p>
                  <p className="mt-1 text-xs text-slate-500">This is the only department available for your student study plan.</p>
                </div>
              </div>
            ) : profileError ? (
              <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
                <p className="font-bold text-rose-900">We couldn&apos;t verify your student profile.</p>
                <p className="mt-1 text-sm leading-6 text-rose-800">{profileError}</p>
                <a href="/student/profile" className="mt-3 inline-flex text-sm font-bold text-rose-900 underline underline-offset-4">Open my profile</a>
              </div>
            ) : (
              <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <p className="font-bold text-amber-900">Your department is missing from your profile.</p>
                <p className="mt-1 text-sm leading-6 text-amber-800">Add your registered department to your student profile before creating an Exit Exam study plan.</p>
                <a href="/student/profile" className="mt-3 inline-flex text-sm font-bold text-amber-900 underline underline-offset-4">Update my profile</a>
              </div>
            )}
            {department && !blueprintLoading && (!blueprint?.available || blueprint.courses === 0) && (
              <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
                Study-plan creation is not available yet because an active blueprint with mapped courses has not been verified for this department.
              </p>
            )}

            <div className="border-t border-slate-100 pt-7">
              <div className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-[#594fb6]" /><h3 className="font-extrabold text-slate-950">When is your Exit Exam?</h3></div>
              <p className="mt-1 text-sm text-slate-500">Your timeline determines how Ofijan distributes the study workload.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => setDateMode("known")} className={`rounded-2xl border p-4 text-left transition ${dateMode === "known" ? "border-[#594fb6] bg-violet-50 ring-2 ring-violet-100" : "border-slate-200 hover:border-violet-300"}`}>
                  <span className="flex items-center justify-between text-sm font-extrabold text-slate-900">I know my exam date {dateMode === "known" && <CheckCircle2 className="h-5 w-5 text-[#594fb6]" />}</span>
                  <span className="mt-1 block text-xs text-slate-500">Build the plan backwards from the date.</span>
                </button>
                <button type="button" onClick={() => setDateMode("estimate")} className={`rounded-2xl border p-4 text-left transition ${dateMode === "estimate" ? "border-[#594fb6] bg-violet-50 ring-2 ring-violet-100" : "border-slate-200 hover:border-violet-300"}`}>
                  <span className="flex items-center justify-between text-sm font-extrabold text-slate-900">Not sure yet {dateMode === "estimate" && <CheckCircle2 className="h-5 w-5 text-[#594fb6]" />}</span>
                  <span className="mt-1 block text-xs text-slate-500">Start with a 30-day preparation roadmap.</span>
                </button>
              </div>
              {dateMode === "known" && (
                <label className="mt-4 block max-w-sm">
                  <span className="mb-2 block text-xs font-bold text-slate-700">Exam date</span>
                  <input type="date" min={minimumExamDate} value={examDate} onChange={(event) => setExamDate(event.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 outline-none transition focus:border-[#594fb6] focus:ring-4 focus:ring-violet-100" />
                </label>
              )}
            </div>
            <div className="flex justify-end border-t border-slate-100 pt-6">
              <button type="button" disabled={!department || !dateValid} onClick={() => setStep(2)} className="inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-900/15 transition hover:bg-[#483e9d] disabled:cursor-not-allowed disabled:opacity-40">Continue <ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-7">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#594fb6]">02 / Study availability</p>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">Make room for focused study.</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Choose the days and times you can reliably study. A realistic plan you can follow is better than an overloaded timetable.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {DAYS.map((day) => {
                const slot = schedule[day];
                return (
                  <div key={day} className={`rounded-2xl border p-4 transition ${slot.enabled ? "border-violet-200 bg-violet-50/45" : "border-slate-200 bg-slate-50/70"}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <button type="button" aria-pressed={slot.enabled} onClick={() => updateSlot(day, { enabled: !slot.enabled })} className={`flex h-6 w-6 items-center justify-center rounded-lg border transition ${slot.enabled ? "border-[#594fb6] bg-[#594fb6] text-white" : "border-slate-300 bg-white text-transparent"}`}><Check className="h-4 w-4" /></button>
                        <span className="text-sm font-extrabold text-slate-900">{day}</span>
                      </div>
                      <span className={`text-[10px] font-extrabold uppercase tracking-wider ${slot.enabled ? "text-violet-700" : "text-slate-400"}`}>{slot.enabled ? `${Math.max(0, minutesBetween(slot.start, slot.end) / 60).toFixed(1)} hrs` : "Rest day"}</span>
                    </div>
                    {slot.enabled && (
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <label><span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Start</span><input aria-label={`${day} start time`} type="time" value={slot.start} onChange={(event) => updateSlot(day, { start: event.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-[#594fb6]" /></label>
                        <label><span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Finish</span><input aria-label={`${day} finish time`} type="time" value={slot.end} onChange={(event) => updateSlot(day, { end: event.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-[#594fb6]" /></label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex flex-col gap-3 rounded-2xl bg-[#17143f] p-5 text-white sm:flex-row sm:items-center sm:justify-between">
              <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-200">Your weekly commitment</p><p className="mt-1 text-2xl font-black tabular-nums">{totalWeeklyHours.toFixed(1)} <span className="text-sm font-semibold text-white/65">hours / week</span></p></div>
              <div className="flex gap-5 text-xs text-white/75"><span><strong className="block text-lg text-white">{enabledDays.length}</strong> study days</span><span><strong className="block text-lg text-white">{(weeklyMinutes / Math.max(1, enabledDays.length) / 60).toFixed(1)}</strong> hrs / study day</span></div>
            </div>
            {!scheduleValid && <p className="text-sm font-semibold text-rose-600">Select at least one day and make each study session at least 30 minutes long.</p>}
            <div className="flex justify-between border-t border-slate-100 pt-6">
              <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"><ArrowLeft className="h-4 w-4" /> Back</button>
              <button type="button" disabled={!scheduleValid} onClick={() => setStep(3)} className="inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-900/15 transition hover:bg-[#483e9d] disabled:cursor-not-allowed disabled:opacity-40">Review plan <ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-7">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#594fb6]">03 / Review your setup</p>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950">Your preparation roadmap is ready to build.</h2>
              <p className="mt-2 text-sm text-slate-500">Check the details below. You can change any setting before creating your plan.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500"><GraduationCap className="h-4 w-4 text-[#594fb6]" /> Department</div><p className="mt-3 text-lg font-extrabold text-slate-950">{department?.name}</p></div>
              <div className="rounded-2xl border border-slate-200 p-5"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500"><CalendarDays className="h-4 w-4 text-[#594fb6]" /> Exam timeline</div><p className="mt-3 text-lg font-extrabold text-slate-950">{dateMode === "known" ? formatStudyDate(examDate, { day: "numeric", month: "long", year: "numeric" }) : "30-day starter plan"}</p><p className="mt-1 text-xs text-slate-500">{dateMode === "known" ? `${estimatedDays} days remaining` : estimatedDate ? `Starting today · estimated end ${formatStudyDate(localDateKey(estimatedDate))}` : "You can add your exact exam date later."}</p><button type="button" onClick={() => setStep(1)} className="mt-2 text-xs font-bold text-[#594fb6] hover:underline">Change timeline</button></div>
              <div className="rounded-2xl border border-slate-200 p-5 sm:col-span-2">
                <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500"><WandSparkles className="h-4 w-4 text-[#594fb6]" /> Blueprint & curriculum</div>{blueprintLoading ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking</span> : blueprint?.available ? <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Blueprint found</span> : <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-700">Not verified</span>}</div>
                {blueprint?.available ? <p className="mt-3 text-sm font-semibold text-slate-800">{blueprint.courses} courses across {blueprint.themes} blueprint areas were returned for this department.</p> : <p className="mt-3 text-sm leading-6 text-slate-600">A verified active blueprint and usable curriculum are required before a plan can be created. If either is unavailable, Ofijan will stop rather than create an empty timetable.</p>}
                {blueprintError && <p className="mt-2 text-xs text-amber-700">{blueprintError}</p>}
                <p className="mt-2 text-xs leading-5 text-slate-400">The current planner schedules available course and chapter units. Topic-level recommendations and exam-readiness estimates are shown only when verified learning data exists.</p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5 sm:col-span-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500"><Clock3 className="h-4 w-4 text-[#594fb6]" /> Weekly study schedule</div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {DAYS.map((day) => {
                    const slot = schedule[day];
                    return <div key={day} className={`rounded-xl px-3 py-3 ${slot.enabled ? "bg-violet-50 text-violet-900" : "bg-slate-50 text-slate-400"}`}><p className="text-[10px] font-extrabold uppercase tracking-wider">{day.slice(0, 3)}</p><p className="mt-1 text-xs font-bold">{slot.enabled ? `${slot.start} – ${slot.end}` : "Rest"}</p></div>;
                  })}
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-500">{totalWeeklyHours.toFixed(1)} hours each week · {enabledDays.length} study days</p>
                <button type="button" onClick={() => setStep(2)} className="mt-2 text-xs font-bold text-[#594fb6] hover:underline">Edit availability</button>
              </div>
            </div>
            {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" onClick={() => setStep(2)} disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"><ArrowLeft className="h-4 w-4" /> Back</button>
              <button type="button" onClick={createPlan} disabled={saving || !department || !blueprint?.available || blueprint.courses === 0 || blueprintLoading || !scheduleValid || !dateValid} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-violet-900/20 transition hover:-translate-y-0.5 hover:bg-[#483e9d] disabled:cursor-wait disabled:opacity-60">{saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating your plan…</> : <><Sparkles className="h-4 w-4 text-amber-300" /> Create my Study Coach plan</>}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
