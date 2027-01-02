"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronUp, BookOpen, RefreshCw } from "lucide-react";
import type { PerformanceData } from "./performanceParts";

type AvailableCourse = { id: number | null; name: string; total: number };
type Props = {
  data: { by_course?: AvailableCourse[] } | null;
  perfData: PerformanceData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
};
type CourseRow = {
  id: number; name: string; available: number; practiced: number; correct: number;
  accuracy: number | null;
  topics: Array<{ topic_name: string; total: number; correct: number; accuracy: number }>;
};

const clean = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
const keyOf = (v: unknown) => clean(v).toLocaleLowerCase();

function courseStats(source: PerformanceData["by_course"] | undefined) {
  const rows = new Map<string, { total: number; correct: number }>();
  const add = (rawKey: string, raw: any) => {
    const item = (raw ?? {}) as any;
    const id = item.course_id ?? (/^\d+$/.test(rawKey) ? Number(rawKey) : null);
    const key = id !== null && id !== undefined ? "id:" + String(id) : "name:" + keyOf(item.name ?? item.course_name ?? rawKey);
    if (key !== "name:") rows.set(key, { total: Math.max(0, Number(item.total) || 0), correct: Math.max(0, Number(item.correct) || 0) });
  };
  if (Array.isArray(source)) source.forEach((item: any, index) => add(String(index), item));
  else if (source && typeof source === "object") Object.entries(source).forEach(([key, item]) => add(key, item));
  return rows;
}

function statusFor(course: CourseRow) {
  if (course.practiced === 0) return "Not started";
  if (course.practiced < 10) return "Not enough data";
  if ((course.accuracy ?? 0) < 50) return "Needs work";
  if ((course.accuracy ?? 0) < 70) return "Fair";
  return "Good";
}
const statusStyle: Record<string, string> = {
  "Needs work": "bg-red-50 text-red-700", Fair: "bg-amber-50 text-amber-800",
  Good: "bg-emerald-50 text-emerald-700", "Not enough data": "bg-slate-100 text-slate-600",
  "Not started": "bg-slate-100 text-slate-600",
};
const sortOrder: Record<string, number> = { "Needs work": 0, Fair: 1, Good: 2, "Not enough data": 3, "Not started": 4 };

export default function MyCoursesPerformanceTab({ data, perfData, loading, error, onRetry }: Props) {
  const [expandedCourse, setExpandedCourse] = useState<number | null>(null);
  const courses = useMemo<CourseRow[]>(() => {
    const stats = courseStats(perfData?.by_course);
    const topics = (Array.isArray(perfData?.by_topic) ? perfData.by_topic : []).map((raw: any) => {
      const total = Math.max(0, Number(raw.total ?? raw.total_attempted) || 0);
      const correct = Math.min(total, Math.max(0, Number(raw.correct ?? raw.correct_answers) || 0));
      return {
        course_id: raw.course_id === null || raw.course_id === undefined ? null : Number(raw.course_id), course_name: clean(raw.course_name ?? raw.course), topic_name: clean(raw.topic_name ?? raw.topic),
        total, correct, accuracy: total ? (correct / total) * 100 : 0,
      };
    }).filter((row) => row.course_name && row.topic_name && row.total > 0);

    return (data?.by_course ?? [])
      .filter((course) => course.id !== null && course.id !== undefined && clean(course.name))
      .map((course) => {
        const result = stats.get("id:" + String(course.id));
        const practiced = result?.total ?? 0;
        const correct = Math.min(practiced, result?.correct ?? 0);
        return {
          id: Number(course.id), name: clean(course.name), available: Math.max(0, Number(course.total) || 0),
          practiced, correct, accuracy: practiced ? Number(((correct / practiced) * 100).toFixed(1)) : null,
          topics: topics.filter((t) => t.course_id === Number(course.id))
            .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total).slice(0, 3),
        };
      })
      .sort((a, b) => sortOrder[statusFor(a)] - sortOrder[statusFor(b)] || (a.accuracy ?? 101) - (b.accuracy ?? 101) || a.name.localeCompare(b.name));
  }, [data, perfData]);

  const practicedCourses = courses.filter((course) => course.practiced > 0).length;
  const nextCourse = courses.find((course) => course.practiced >= 10 && course.accuracy !== null && course.accuracy < 70)
    ?? courses.find((course) => course.practiced === 0)
    ?? courses.find((course) => course.practiced > 0 && course.practiced < 10)
    ?? null;

  if (loading) return <div className="rounded-2xl border border-line bg-white p-6 text-sm text-ink-soft" role="status">Loading your courses and practice results…</div>;
  if (error) return <div className="rounded-2xl border border-line bg-white p-5" role="alert"><p className="text-sm text-rose-700">{error}</p><button type="button" onClick={onRetry} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary"><RefreshCw className="h-4 w-4" /> Try again</button></div>;
  if (!courses.length) return <div className="rounded-2xl border border-line bg-white p-6"><BookOpen className="h-6 w-6 text-primary" /><h2 className="mt-3 text-lg font-bold text-ink">Your courses will appear here</h2><p className="mt-1 text-sm text-ink-soft">No assigned courses with available approved questions were returned for your department.</p></div>;

  return (
    <section className="space-y-6" aria-label="My courses" data-testid="my-courses-performance">
      <header>
        <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">My courses</h2>
        <p className="mt-2 text-lg text-ink-soft sm:text-xl">You've practiced {practicedCourses} of {courses.length} courses</p>
      </header>
      {nextCourse && (
        <section className="rounded-3xl bg-primary p-5 text-white shadow-sm sm:p-7" aria-label="Your next step">
          <p className="text-base font-medium text-white/85 sm:text-lg">Your next step</p>
          <h3 className="mt-2 text-xl font-bold leading-tight sm:text-3xl">
            {nextCourse.practiced >= 10 ? nextCourse.name + " is your weakest course" : "Start practising " + nextCourse.name}
          </h3>
          <Link href="/student/exam" className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-center text-lg font-bold text-primary transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary">
            {nextCourse.practiced === 0 ? "Browse practice exams" : "Choose a practice exam"} <ArrowRight className="h-5 w-5" />
          </Link>
          <p className="mt-2 text-xs text-white/75">Opens the department practice exams. Select a matching course there.</p>
        </section>
      )}
      <div className="space-y-4">
        {courses.map((course) => {
          const status = statusFor(course);
          const expanded = expandedCourse === course.id;
          const coverage = course.available > 0 ? Math.min(100, (course.practiced / course.available) * 100) : 0;
          return (
            <article key={course.id} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <button type="button" onClick={() => setExpandedCourse(expanded ? null : course.id)} aria-expanded={expanded} className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <span className="block text-lg font-bold leading-snug text-ink sm:text-2xl">{course.name}</span>
                </button>
                <span className={"shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold sm:text-sm " + statusStyle[status]}>{status}</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
                {course.available.toLocaleString()} questions <span aria-hidden="true">·</span> {course.practiced.toLocaleString()} practiced <span aria-hidden="true">·</span> {course.practiced === 0 ? "no answers yet" : course.practiced < 10 ? course.correct + " of " + course.practiced + " correct" : course.accuracy + "% accuracy"}
              </p>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label={course.name + " questions practised"} aria-valuemin={0} aria-valuemax={course.available} aria-valuenow={Math.min(course.practiced, course.available)}>
                <div className={"h-full rounded-full " + (status === "Needs work" ? "bg-red-700" : status === "Good" ? "bg-emerald-700" : "bg-slate-500")} style={{ width: coverage + "%" }} />
              </div>
              <Link href="/student/exam" className="mt-4 flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-primary px-4 py-3 text-lg font-bold text-primary transition hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                {course.practiced === 0 ? "Browse practice exams" : "Practice"}
              </Link>
              <button type="button" onClick={() => setExpandedCourse(expanded ? null : course.id)} aria-expanded={expanded} className="mt-3 flex w-full items-center justify-center gap-2 py-2 text-sm font-semibold text-ink-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                {expanded ? "Hide course details" : "View course details"} {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {expanded && (
                <div className="mt-2 border-t border-line pt-4">
                  <h4 className="font-semibold text-ink">Topics to review</h4>
                  {course.topics.length ? (
                    <ul className="mt-2 divide-y divide-line">
                      {course.topics.map((topic) => (
                        <li key={topic.topic_name} className="flex items-center justify-between gap-3 py-3 text-sm">
                          <span className="min-w-0 text-ink-soft">{topic.topic_name}<span className="block text-xs">{topic.correct} of {topic.total} correct</span></span>
                          <span className="shrink-0 font-semibold tabular-nums text-ink">{Math.round(topic.accuracy)}%</span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="mt-2 text-sm text-ink-soft">There isn't enough topic-level answer data for this course yet.</p>}
                  <p className="mt-3 text-xs leading-relaxed text-ink-soft">Course accuracy uses your latest valid answer for each unique question. Repeated attempts do not increase the practiced-question count.</p>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
