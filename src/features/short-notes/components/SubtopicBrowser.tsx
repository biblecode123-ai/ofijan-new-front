"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  ChevronRight,
  ArrowRight,
  Layers,
  AlertCircle,
  ShieldAlert,
  ArrowLeft,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  curriculumApi,
  type CurriculumCourse,
  type CurriculumChapter,
  type CurriculumTopic,
  type CurriculumSubtopic,
} from "@shared/lib/curriculumApi";
import type { ShortNoteDetail } from "@shared/lib/apiClient";

export default function SubtopicBrowser({
  courseId,
  chapterId,
  topicId,
}: {
  courseId: string | number;
  chapterId: string | number;
  topicId: string | number;
}) {
  const { user } = useAuth();
  const [course, setCourse] = useState<CurriculumCourse | null>(null);
  const [chapter, setChapter] = useState<CurriculumChapter | null>(null);
  const [topic, setTopic] = useState<CurriculumTopic | null>(null);
  const [subtopics, setSubtopics] = useState<CurriculumSubtopic[]>([]);
  const [notes, setNotes] = useState<ShortNoteDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError(null);
      setUnauthorized(false);

      try {
        const [courseData, chapterData, topicData, subtopicList, noteList] = await Promise.all([
          curriculumApi.getCourse(courseId),
          curriculumApi.getChapter(chapterId),
          curriculumApi.getTopic(topicId),
          curriculumApi.getSubtopics(topicId),
          curriculumApi.listShortNotes({ topic_id: topicId, per_page: 50 }),
        ]);

        if (cancelled) return;

        if (!courseData) {
          setError("Course not found.");
          setLoading(false);
          return;
        }

        // Department access verification
        if (user?.department_id && courseData.department_id) {
          if (String(user.department_id) !== String(courseData.department_id)) {
            setUnauthorized(true);
            setLoading(false);
            return;
          }
        }

        setCourse(courseData);
        setChapter(chapterData);
        setTopic(topicData);
        setSubtopics(subtopicList);
        setNotes(noteList.data || []);
      } catch (err: unknown) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Failed to load subtopics for this topic.";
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
  }, [courseId, chapterId, topicId, user?.department_id]);

  // Match notes by sub_topic_id
  const notesBySubtopic = useMemo(() => {
    const map = new Map<number, ShortNoteDetail>();
    for (const note of notes) {
      const noteSubtopicId = (note as ShortNoteDetail & { sub_topic_id?: number | string }).sub_topic_id;
      if (noteSubtopicId) {
        map.set(Number(noteSubtopicId), note);
      }
    }
    return map;
  }, [notes]);

  if (unauthorized) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 rounded-3xl bg-white border border-rose-200 shadow-sm text-center">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-gray-900">Access Restricted</h2>
        <p className="mt-2 text-sm text-gray-600">
          This content belongs to another department. You can only view notes and topics within your enrolled department.
        </p>
        <div className="mt-6">
          <Link
            href="/short-notes"
            className="inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#4a41a0] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Your Courses
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs font-semibold text-gray-400 mb-6 flex-wrap">
        <Link href="/short-notes" className="hover:text-[#594fb6] transition-colors">
          Short Notes
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
        <Link href={`/short-notes/course/${courseId}`} className="hover:text-[#594fb6] transition-colors">
          {course ? course.name : "Course"}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
        <Link
          href={`/short-notes/course/${courseId}/chapter/${chapterId}`}
          className="hover:text-[#594fb6] transition-colors"
        >
          {chapter ? chapter.name : "Chapter"}
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
        <span className="text-gray-800 font-bold truncate">
          {topic ? (topic.topic_name || topic.name) : "Topic Subtopics"}
        </span>
      </nav>

      {/* Topic Banner */}
      {topic && (
        <div className="rounded-3xl bg-gradient-to-br from-[#594fb6]/12 via-white to-[#7b6fd8]/10 border border-[#594fb6]/20 p-6 sm:p-8 mb-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#594fb6] text-white text-[11px] font-bold uppercase tracking-wider font-mono">
                  {course?.code || "COURSE"}
                </span>
                <span className="text-xs font-semibold text-gray-500">
                  {chapter?.name}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                {topic.topic_name || topic.name}
              </h1>
              {topic.description && (
                <p className="mt-2 text-sm text-gray-600 max-w-3xl leading-relaxed">
                  {topic.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="bg-white rounded-2xl px-4 py-2.5 border border-gray-200/80 shadow-2xs text-center">
                <div className="text-sm font-bold text-gray-900 tabular-nums">{subtopics.length}</div>
                <div className="text-[10px] uppercase font-semibold text-gray-400">Subtopics</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs animate-pulse flex items-center justify-between">
              <div className="space-y-2 w-1/2">
                <div className="h-5 bg-gray-200 rounded-md w-3/4" />
                <div className="h-3 bg-gray-100 rounded-md w-1/3" />
              </div>
              <div className="h-8 w-24 bg-gray-100 rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
          <h3 className="text-base font-bold text-rose-900">Failed to load subtopics</h3>
          <p className="text-sm text-rose-700 mt-1">{error}</p>
          <Link
            href={`/short-notes/course/${courseId}/chapter/${chapterId}`}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-800 text-white text-xs font-bold hover:bg-black transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Topics
          </Link>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && subtopics.length === 0 && (
        <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-12 text-center">
          <Layers className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-800">No subtopics found for this topic</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
            This topic does not currently have subtopics registered.
          </p>
          <Link
            href={`/short-notes/course/${courseId}/chapter/${chapterId}`}
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#594fb6] text-white text-xs font-bold hover:bg-[#4a41a0] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Topics
          </Link>
        </div>
      )}

      {/* Subtopics List */}
      {!loading && !error && subtopics.length > 0 && (
        <div className="space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
            Available Subtopics &amp; Short Notes ({subtopics.length})
          </div>

          {subtopics.map((subtopic, index) => {
            const title = subtopic.title || subtopic.name || `Subtopic #${subtopic.id}`;
            const linkedNote = notesBySubtopic.get(subtopic.id);
            const hasContent = Boolean(subtopic.content && subtopic.content.trim()) || Boolean(linkedNote);

            // Compute real reading time ONLY if content is available
            let readingTimeMinutes: number | null = null;
            const contentSource = (subtopic.content || linkedNote?.content || "");
            if (contentSource.trim()) {
              const words = contentSource.trim().split(/\s+/).length;
              readingTimeMinutes = Math.max(1, Math.round(words / 200));
            }

            return (
              <div
                key={subtopic.id}
                className={`group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-5 transition-all shadow-xs ${
                  hasContent
                    ? "bg-white border-gray-100 hover:border-[#594fb6]/50 hover:shadow-md"
                    : "bg-gray-50/50 border-gray-200/80 opacity-80"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Position number */}
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 font-mono ${
                      hasContent
                        ? "bg-[#594fb6]/10 text-[#594fb6]"
                        : "bg-gray-200 text-gray-500"
                    }`}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-base font-bold text-gray-900 group-hover:text-[#594fb6] transition-colors">
                        {title}
                      </h3>
                      {hasContent ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          <CheckCircle2 className="w-3 h-3" />
                          Note Available
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md">
                          Outline
                        </span>
                      )}
                    </div>

                    {subtopic.description && (
                      <p className="text-xs text-gray-500 line-clamp-2 mt-0.5 max-w-2xl leading-relaxed">
                        {subtopic.description}
                      </p>
                    )}

                    {/* Metadata: Real reading time if content exists */}
                    {readingTimeMinutes !== null && (
                      <div className="flex items-center gap-3 mt-2 text-xs font-semibold text-gray-500">
                        <span className="inline-flex items-center gap-1 text-gray-600">
                          <Clock className="w-3.5 h-3.5 text-[#594fb6]" />
                          {readingTimeMinutes} min read
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Read Note Action */}
                <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                  <Link
                    href={`/short-notes/subtopic/${subtopic.id}?courseId=${courseId}&chapterId=${chapterId}&topicId=${topicId}`}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all shadow-xs ${
                      hasContent
                        ? "bg-[#594fb6] text-white hover:bg-[#4a41a0] hover:shadow-md"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    <span>Read Note</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
