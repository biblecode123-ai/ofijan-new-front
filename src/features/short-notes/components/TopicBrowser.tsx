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
  ListTree,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  curriculumApi,
  type CurriculumCourse,
  type CurriculumChapter,
  type CurriculumTopic,
} from "@shared/lib/curriculumApi";
import type { ShortNoteDetail } from "@shared/lib/apiClient";

export default function TopicBrowser({
  courseId,
  chapterId,
}: {
  courseId: string | number;
  chapterId: string | number;
}) {
  const { user } = useAuth();
  const [course, setCourse] = useState<CurriculumCourse | null>(null);
  const [chapter, setChapter] = useState<CurriculumChapter | null>(null);
  const [topics, setTopics] = useState<CurriculumTopic[]>([]);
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
        const [courseData, chapterData, topicList, noteList] = await Promise.all([
          curriculumApi.getCourse(courseId),
          curriculumApi.getChapter(chapterId),
          curriculumApi.getTopics(chapterId),
          curriculumApi.listShortNotes({ chapter_id: chapterId, per_page: 50 }),
        ]);

        if (cancelled) return;

        if (!courseData) {
          setError("Course not found.");
          setLoading(false);
          return;
        }

        // Department access check
        if (user?.department_id && courseData.department_id) {
          if (String(user.department_id) !== String(courseData.department_id)) {
            setUnauthorized(true);
            setLoading(false);
            return;
          }
        }

        setCourse(courseData);
        setChapter(chapterData);
        setTopics(topicList);
        setNotes(noteList.data || []);
      } catch (err: unknown) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Failed to load topics for this chapter.";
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
  }, [courseId, chapterId, user?.department_id]);

  // Compute subtopics with notes per topic
  const notesByTopic = useMemo(() => {
    const map = new Map<number, number>();
    for (const note of notes) {
      if (note.topic?.id) {
        map.set(Number(note.topic.id), (map.get(Number(note.topic.id)) || 0) + 1);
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
        <span className="text-gray-800 font-bold truncate">
          {chapter ? chapter.name : "Chapter Topics"}
        </span>
      </nav>

      {/* Chapter Banner */}
      {chapter && (
        <div className="rounded-3xl bg-gradient-to-br from-[#594fb6]/12 via-white to-[#7b6fd8]/10 border border-[#594fb6]/20 p-6 sm:p-8 mb-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#594fb6] text-white text-[11px] font-bold uppercase tracking-wider font-mono">
                  {course?.code || "COURSE"}
                </span>
                <span className="text-xs font-semibold text-gray-500">
                  {course?.name}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                {chapter.name}
              </h1>
              {chapter.description && (
                <p className="mt-2 text-sm text-gray-600 max-w-3xl leading-relaxed">
                  {chapter.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="bg-white rounded-2xl px-4 py-2.5 border border-gray-200/80 shadow-2xs text-center">
                <div className="text-sm font-bold text-gray-900 tabular-nums">{topics.length}</div>
                <div className="text-[10px] uppercase font-semibold text-gray-400">Topics</div>
              </div>
              <div className="bg-[#594fb6]/10 rounded-2xl px-4 py-2.5 border border-[#594fb6]/20 shadow-2xs text-center">
                <div className="text-sm font-bold text-[#594fb6] tabular-nums">{notes.length}</div>
                <div className="text-[10px] uppercase font-semibold text-[#594fb6]">Short Notes</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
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
          <h3 className="text-base font-bold text-rose-900">Failed to load topics</h3>
          <p className="text-sm text-rose-700 mt-1">{error}</p>
          <Link
            href={`/short-notes/course/${courseId}`}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-800 text-white text-xs font-bold hover:bg-black transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Chapters
          </Link>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && topics.length === 0 && (
        <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-12 text-center">
          <Layers className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-800">No topics found for this chapter</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
            This chapter does not currently have topics registered.
          </p>
          <Link
            href={`/short-notes/course/${courseId}`}
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#594fb6] text-white text-xs font-bold hover:bg-[#4a41a0] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Chapters
          </Link>
        </div>
      )}

      {/* Topics List */}
      {!loading && !error && topics.length > 0 && (
        <div className="space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
            Chapter Topics ({topics.length})
          </div>

          {topics.map((topic, index) => {
            const subtopics = topic.sub_topics || topic.subTopics || [];
            const subtopicsCount = subtopics.length;
            const subtopicsWithContent = subtopics.filter((s) => Boolean(s.content && s.content.trim())).length;
            const topicNotesCount = notesByTopic.get(topic.id) || 0;
            const availableNotes = Math.max(topicNotesCount, subtopicsWithContent);

            return (
              <div
                key={topic.id}
                className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-xs hover:shadow-md hover:border-[#594fb6]/40 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#594fb6]/10 text-[#594fb6] flex items-center justify-center font-bold text-sm shrink-0 font-mono">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-[#594fb6] transition-colors">
                      {topic.topic_name || topic.name}
                    </h3>

                    {topic.description && (
                      <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                        {topic.description}
                      </p>
                    )}

                    <div className="flex items-center gap-4 mt-2 text-xs font-medium text-gray-500">
                      <span className="inline-flex items-center gap-1.5">
                        <ListTree className="w-3.5 h-3.5 text-gray-400" />
                        {subtopicsCount} Subtopic{subtopicsCount !== 1 ? "s" : ""}
                      </span>

                      {availableNotes > 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md">
                          <CheckCircle2 className="w-3 h-3" />
                          {availableNotes} Subtopic{availableNotes !== 1 ? "s" : ""} with Short Notes
                        </span>
                      ) : (
                        <span className="text-gray-400">Curriculum outline</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                  <Link
                    href={`/short-notes/course/${courseId}/chapter/${chapterId}/topic/${topic.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gray-50 px-4 py-2 text-xs font-bold text-gray-700 group-hover:bg-[#594fb6] group-hover:text-white transition-all shadow-2xs"
                  >
                    <span>Explore Subtopics</span>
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
