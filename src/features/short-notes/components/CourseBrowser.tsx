"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  GraduationCap,
  Layers,
  Search,
  ArrowRight,
  FileText,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import { useDepartments } from "@shared/hooks/useDepartments";
import { curriculumApi, type CurriculumCourse } from "@shared/lib/curriculumApi";
import type { ShortNoteDetail } from "@shared/lib/apiClient";

export default function CourseBrowser() {
  const { user } = useAuth();
  const { departments } = useDepartments();

  // If user has a department, lock to that department.
  const userDeptId = user?.department_id ? String(user.department_id) : null;
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);

  const [courses, setCourses] = useState<CurriculumCourse[]>([]);
  const [notes, setNotes] = useState<ShortNoteDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Sync selectedDeptId with user's department once user loads
  useEffect(() => {
    if (userDeptId) {
      setSelectedDeptId(userDeptId);
    } else if (departments.length > 0) {
      setSelectedDeptId((prev) => prev || String(departments[0].id));
    }
  }, [userDeptId, departments]);

  const activeDept = useMemo(() => {
    if (!selectedDeptId) return null;
    return departments.find((d) => String(d.id) === String(selectedDeptId)) || null;
  }, [selectedDeptId, departments]);

  // Load courses and notes for the selected department
  useEffect(() => {
    if (!selectedDeptId) return;
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        // Fetch courses for this department
        const [courseList, notesList] = await Promise.all([
          curriculumApi.getDepartmentCourses(selectedDeptId!),
          curriculumApi.listShortNotes({ department_id: selectedDeptId!, per_page: 50 }),
        ]);

        if (cancelled) return;

        // Also fetch chapters for courses if not included to have accurate chapter/topic counts
        const enrichedCourses = await Promise.all(
          courseList.map(async (course) => {
            if (course.chapters && course.chapters.length > 0) {
              return course;
            }
            try {
              const chapters = await curriculumApi.getChapters(course.id);
              const totalTopics = chapters.reduce((sum, ch) => sum + (ch.topics_count || 0), 0);
              return {
                ...course,
                chapters,
                chapters_count: chapters.length,
                topics_count: totalTopics,
              };
            } catch {
              return course;
            }
          })
        );

        if (cancelled) return;
        setCourses(enrichedCourses);
        setNotes(notesList.data || []);
      } catch (err: unknown) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Failed to load courses for this department.";
          setError(message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [selectedDeptId]);

  // Derived note counts by course
  const courseNotesCount = useMemo(() => {
    const map = new Map<number, number>();
    for (const note of notes) {
      if (note.course?.id) {
        map.set(Number(note.course.id), (map.get(Number(note.course.id)) || 0) + 1);
      }
    }
    return map;
  }, [notes]);

  // Filtered courses based on search
  const filteredCourses = useMemo(() => {
    if (!searchQuery.trim()) return courses;
    const q = searchQuery.toLowerCase();
    return courses.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.code && c.code.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }, [courses, searchQuery]);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#594fb6]/12 via-white to-[#7b6fd8]/10 border border-[#594fb6]/20 p-6 sm:p-8 mb-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#594fb6]/15 text-[#594fb6] text-xs font-bold uppercase tracking-wider mb-3">
              <BookOpen className="w-3.5 h-3.5" />
              Academic Short Notes
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Study Short Notes
            </h1>
            <p className="mt-2 text-sm sm:text-base text-gray-600 max-w-2xl leading-relaxed">
              Quickly review important concepts from your courses. Structured lessons, chapter outlines, and subtopic summaries.
            </p>
          </div>

          {/* Department Selector (Only if student has no locked department or is guest) */}
          <div className="shrink-0">
            {userDeptId ? (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#594fb6]/30 shadow-xs">
                <GraduationCap className="w-4 h-4 text-[#594fb6]" />
                <div>
                  <div className="text-[10px] uppercase font-bold text-gray-400">Your Department</div>
                  <div className="text-sm font-bold text-gray-800">
                    {activeDept?.name || user?.department?.name || `Department #${userDeptId}`}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-3 border border-gray-200 shadow-xs">
                <label className="block text-xs font-bold text-gray-600 mb-1.5">
                  Select Department
                </label>
                <select
                  value={selectedDeptId || ""}
                  onChange={(e) => setSelectedDeptId(e.target.value)}
                  className="w-full sm:w-64 rounded-xl border border-gray-200 bg-gray-50/50 px-3 py-2 text-sm font-semibold text-gray-800 focus:border-[#594fb6] focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Search bar */}
        <div className="mt-6 pt-6 border-t border-[#594fb6]/15 flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search courses by name or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:border-[#594fb6] focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 shadow-2xs"
            />
          </div>

          <div className="text-xs font-semibold text-gray-500 self-end sm:self-center">
            Showing {filteredCourses.length} course{filteredCourses.length !== 1 ? "s" : ""}
          </div>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm animate-pulse space-y-4">
              <div className="h-6 w-3/4 bg-gray-200 rounded-lg" />
              <div className="h-4 w-1/2 bg-gray-100 rounded-md" />
              <div className="grid grid-cols-3 gap-2 pt-4">
                <div className="h-10 bg-gray-100 rounded-xl" />
                <div className="h-10 bg-gray-100 rounded-xl" />
                <div className="h-10 bg-gray-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
          <h3 className="text-base font-bold text-rose-900">Failed to load courses</h3>
          <p className="text-sm text-rose-700 mt-1">{error}</p>
          <button
            onClick={() => setSelectedDeptId(selectedDeptId)}
            className="mt-4 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty courses state */}
      {!loading && !error && filteredCourses.length === 0 && (
        <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-12 text-center">
          <Layers className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-800">No courses found</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
            {searchQuery
              ? `No courses matching "${searchQuery}". Try a different keyword.`
              : "No courses are currently available for this department."}
          </p>
        </div>
      )}

      {/* Courses Grid */}
      {!loading && !error && filteredCourses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course) => {
            const chaptersCount = course.chapters_count ?? (course.chapters ? course.chapters.length : 0);
            const topicsCount = course.topics_count ?? 0;
            const availableNotes = courseNotesCount.get(course.id) || 0;

            return (
              <div
                key={course.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-gray-100 bg-white p-6 shadow-sm hover:shadow-xl hover:border-[#594fb6]/40 transition-all"
              >
                <div>
                  {/* Top code badge & status */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#594fb6]/10 text-[#594fb6] text-xs font-bold uppercase tracking-wider font-mono">
                      {course.code || "COURSE"}
                    </span>
                    {availableNotes > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        <FileText className="w-3 h-3" />
                        {availableNotes} Note{availableNotes !== 1 ? "s" : ""}
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-gray-400">Curriculum</span>
                    )}
                  </div>

                  {/* Course Name */}
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-[#594fb6] transition-colors leading-snug mb-2">
                    {course.name}
                  </h3>

                  {course.description && (
                    <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mb-4">
                      {course.description}
                    </p>
                  )}

                  {/* Real Counts Grid */}
                  <div className="grid grid-cols-3 gap-2 py-3 border-y border-gray-100 mb-5 text-center">
                    <div className="bg-gray-50/80 rounded-xl p-2">
                      <div className="text-xs font-bold text-gray-800 tabular-nums">
                        {chaptersCount}
                      </div>
                      <div className="text-[10px] font-medium text-gray-500">Chapters</div>
                    </div>
                    <div className="bg-gray-50/80 rounded-xl p-2">
                      <div className="text-xs font-bold text-gray-800 tabular-nums">
                        {topicsCount > 0 ? topicsCount : "—"}
                      </div>
                      <div className="text-[10px] font-medium text-gray-500">Topics</div>
                    </div>
                    <div className="bg-[#594fb6]/[0.06] rounded-xl p-2">
                      <div className="text-xs font-bold text-[#594fb6] tabular-nums">
                        {availableNotes}
                      </div>
                      <div className="text-[10px] font-medium text-[#594fb6]">Short Notes</div>
                    </div>
                  </div>
                </div>

                {/* Browse Course Action */}
                <Link
                  href={`/short-notes/course/${course.id}`}
                  className="inline-flex items-center justify-between w-full rounded-xl bg-gray-50 px-4 py-2.5 text-xs font-bold text-gray-700 group-hover:bg-[#594fb6] group-hover:text-white transition-all shadow-2xs"
                >
                  <span>Browse Course Chapters</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
