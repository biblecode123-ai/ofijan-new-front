"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronRight,
  ChevronDown,
  Clock,
  CheckCircle2,
  Menu,
  X,
  ExternalLink,
  GraduationCap,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  curriculumApi,
  type CurriculumCourse,
  type CurriculumChapter,
  type CurriculumTopic,
  type CurriculumSubtopic,
  type RelatedQuestion,
} from "@shared/lib/curriculumApi";
import type { ShortNoteDetail } from "@shared/lib/apiClient";
import ShortNoteContentRenderer from "./ShortNoteContentRenderer";

interface ShortNoteReaderProps {
  subtopicId: string | number;
  initialCourseId?: string | number;
  initialChapterId?: string | number;
  initialTopicId?: string | number;
}

export default function ShortNoteReader({
  subtopicId,
  initialCourseId,
  initialChapterId,
  initialTopicId,
}: ShortNoteReaderProps) {
  const { user } = useAuth();

  // Navigation hierarchy state
  const [currentSubtopic, setCurrentSubtopic] = useState<CurriculumSubtopic | null>(null);
  const [currentTopic, setCurrentTopic] = useState<CurriculumTopic | null>(null);
  const [currentChapter, setCurrentChapter] = useState<CurriculumChapter | null>(null);
  const [currentCourse, setCurrentCourse] = useState<CurriculumCourse | null>(null);
  const [courseChapters, setCourseChapters] = useState<CurriculumChapter[]>([]);

  // Note content state
  const [noteDetail, setNoteDetail] = useState<ShortNoteDetail | null>(null);
  const [relatedQuestions, setRelatedQuestions] = useState<RelatedQuestion[]>([]);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openChapters, setOpenChapters] = useState<Record<number, boolean>>({});
  const [readingProgress, setReadingProgress] = useState(0);

  // Scroll ref for reading progress
  const articleRef = useRef<HTMLDivElement>(null);

  // 1. Load subtopic, hierarchy, and note content
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError(null);
      setRevealedAnswers({});

      try {
        // Step A: Fetch current subtopic
        const subtopic = await curriculumApi.getSubtopic(subtopicId);
        if (cancelled) return;
        if (!subtopic) {
          setError("Subtopic not found.");
          setLoading(false);
          return;
        }
        setCurrentSubtopic(subtopic);

        // Step B: Resolve topic, chapter, and course
        const targetTopicId = subtopic.topic_id || initialTopicId;
        let topicData: CurriculumTopic | null = null;
        let chapterData: CurriculumChapter | null = null;
        let courseData: CurriculumCourse | null = null;

        if (targetTopicId) {
          topicData = await curriculumApi.getTopic(targetTopicId);
          if (cancelled) return;
          setCurrentTopic(topicData);
        }

        const targetChapterId = topicData?.chapter_id || initialChapterId;
        if (targetChapterId) {
          chapterData = await curriculumApi.getChapter(targetChapterId);
          if (cancelled) return;
          setCurrentChapter(chapterData);
        }

        const targetCourseId = chapterData?.course_id || initialCourseId;
        if (targetCourseId) {
          courseData = await curriculumApi.getCourse(targetCourseId);
          if (cancelled) return;
          setCurrentCourse(courseData);

          // Department access verification
          if (user?.department_id && courseData?.department_id) {
            if (String(user.department_id) !== String(courseData.department_id)) {
              setError("Unauthorized: This material belongs to another department.");
              setLoading(false);
              return;
            }
          }

          // Step C: Load all chapters & topics for course to populate sidebar
          const chapters = await curriculumApi.getChapters(targetCourseId);
          if (cancelled) return;

          // Fetch topics and subtopics for each chapter for full sidebar navigation
          const enrichedChapters = await Promise.all(
            chapters.map(async (ch) => {
              try {
                const chTopics = await curriculumApi.getTopics(ch.id);
                return { ...ch, topics: chTopics };
              } catch {
                return ch;
              }
            })
          );

          if (cancelled) return;
          setCourseChapters(enrichedChapters);

          // Open current chapter in sidebar by default
          if (chapterData) {
            setOpenChapters((prev) => ({ ...prev, [chapterData!.id]: true }));
          }
        }

        // Step D: Fetch note content for this subtopic
        const notesRes = await curriculumApi.listShortNotes({
          sub_topic_id: subtopicId,
          per_page: 5,
        });

        if (cancelled) return;

        let note: ShortNoteDetail | null = null;
        if (notesRes.data && notesRes.data.length > 0) {
          const firstNote = notesRes.data[0];
          try {
            note = await curriculumApi.getShortNote(firstNote.id);
          } catch {
            note = firstNote;
          }
        }

        if (cancelled) return;
        setNoteDetail(note);

        // Step E: Fetch related questions if note exists
        if (note?.id) {
          try {
            const questions = await curriculumApi.getRelatedQuestions(note.id, 5);
            if (!cancelled) setRelatedQuestions(questions);
          } catch {
            /* ignore non-fatal */
          }
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Failed to load short note content.";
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
  }, [subtopicId, initialCourseId, initialChapterId, initialTopicId, user?.department_id]);

  // Track scroll reading progress
  useEffect(() => {
    const handleScroll = () => {
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const totalHeight = rect.height;
      if (totalHeight <= 0) return;

      const scrolled = Math.max(0, -rect.top + 80);
      const pct = Math.min(100, Math.max(0, Math.round((scrolled / (totalHeight - windowHeight + 160)) * 100)));
      setReadingProgress(pct);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Toggle chapter open in sidebar
  const toggleChapter = (chapterId: number) => {
    setOpenChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  // Flatten all subtopics across chapters to find previous & next subtopics
  const flatSubtopics = useMemo(() => {
    const list: {
      subtopicId: number;
      title: string;
      topicId: number;
      chapterId: number;
    }[] = [];

    for (const ch of courseChapters) {
      if (!ch.topics) continue;
      for (const t of ch.topics) {
        const subList = t.sub_topics || t.subTopics || [];
        for (const st of subList) {
          list.push({
            subtopicId: st.id,
            title: st.title || st.name || `Subtopic #${st.id}`,
            topicId: t.id,
            chapterId: ch.id,
          });
        }
      }
    }
    return list;
  }, [courseChapters]);

  // Find previous and next subtopics
  const { prevSubtopic, nextSubtopic } = useMemo(() => {
    const idx = flatSubtopics.findIndex((s) => String(s.subtopicId) === String(subtopicId));
    if (idx === -1) return { prevSubtopic: null, nextSubtopic: null };
    return {
      prevSubtopic: idx > 0 ? flatSubtopics[idx - 1] : null,
      nextSubtopic: idx < flatSubtopics.length - 1 ? flatSubtopics[idx + 1] : null,
    };
  }, [flatSubtopics, subtopicId]);

  // Content string to render (prefers note content, falls back to subtopic content)
  const renderedContent = useMemo(() => {
    if (noteDetail?.content && noteDetail.content.trim()) {
      return noteDetail.content;
    }
    if (currentSubtopic?.content && currentSubtopic.content.trim()) {
      return currentSubtopic.content;
    }
    if (currentSubtopic?.description) {
      return currentSubtopic.description;
    }
    return "";
  }, [noteDetail, currentSubtopic]);

  // Estimated reading time
  const readingTime = useMemo(() => {
    if (!renderedContent) return null;
    const words = renderedContent.trim().split(/\s+/).length;
    return Math.max(1, Math.round(words / 200));
  }, [renderedContent]);

  // Subtopic Title
  const subtopicTitle = currentSubtopic?.title || currentSubtopic?.name || "Subtopic Short Note";

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex">
        <div className="hidden lg:block w-72 border-r border-gray-200 bg-white p-6 space-y-4 animate-pulse">
          <div className="h-6 bg-gray-200 rounded-md w-3/4" />
          <div className="h-4 bg-gray-100 rounded-md w-1/2" />
          <div className="space-y-2 pt-6">
            <div className="h-4 bg-gray-100 rounded-md" />
            <div className="h-4 bg-gray-100 rounded-md" />
            <div className="h-4 bg-gray-100 rounded-md" />
          </div>
        </div>
        <div className="flex-1 max-w-4xl mx-auto p-6 sm:p-10 space-y-6 animate-pulse">
          <div className="h-5 bg-gray-200 rounded-md w-1/3" />
          <div className="h-10 bg-gray-200 rounded-xl w-3/4" />
          <div className="space-y-3 pt-4">
            <div className="h-4 bg-gray-100 rounded" />
            <div className="h-4 bg-gray-100 rounded" />
            <div className="h-4 bg-gray-100 rounded w-5/6" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white border border-rose-200 p-8 shadow-sm text-center">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-gray-900">Unable to load note</h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">{error}</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/short-notes"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#4a41a0] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Short Notes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      {/* Top Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-gray-100 z-50">
        <div
          className="h-full bg-gradient-to-r from-[#594fb6] to-[#7b6fd8] transition-all duration-150"
          style={{ width: `${readingProgress}%` }}
        />
      </div>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setSidebarOpen(true)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#594fb6]/10 text-[#594fb6] text-xs font-bold"
        >
          <Menu className="w-4 h-4" />
          <span>Curriculum Outline</span>
        </button>

        <span className="text-xs font-bold text-gray-500 truncate max-w-[200px]">
          {subtopicTitle}
        </span>

        <Link href="/short-notes" className="text-xs font-semibold text-gray-500 hover:text-[#594fb6]">
          Exit
        </Link>
      </header>

      {/* Three Area Layout Container */}
      <div className="flex-1 flex w-full">
        {/* =========================================================================
            AREA 1: Left Learning Sidebar (W3Schools style navigation)
           ========================================================================= */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-72 sm:w-80 bg-slate-50 border-r border-gray-200 flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Sidebar Top: Course Info */}
          <div className="p-4 border-b border-gray-200 bg-white flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#594fb6]">
                {currentCourse?.code || "COURSE"}
              </div>
              <h2 className="text-sm font-bold text-gray-900 truncate max-w-[220px]">
                {currentCourse?.name || "Course Navigation"}
              </h2>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Sidebar Navigation Tree */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
            {courseChapters.map((chapter) => {
              const isOpen = openChapters[chapter.id] ?? false;
              const topics = chapter.topics || [];

              return (
                <div key={chapter.id} className="rounded-xl overflow-hidden border border-gray-200/80 bg-white">
                  {/* Chapter Header */}
                  <button
                    onClick={() => toggleChapter(chapter.id)}
                    className="w-full flex items-center justify-between p-3 text-left font-bold text-gray-800 hover:bg-[#594fb6]/[0.04] transition-colors"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <BookOpen className="w-3.5 h-3.5 text-[#594fb6] shrink-0" />
                      <span className="truncate">{chapter.name}</span>
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {/* Chapter Topics & Subtopics */}
                  {isOpen && (
                    <div className="border-t border-gray-100 bg-gray-50/50 p-2 space-y-2">
                      {topics.map((t) => {
                        const subList = t.sub_topics || t.subTopics || [];
                        return (
                          <div key={t.id} className="space-y-1">
                            <div className="px-2 py-1 text-[11px] font-bold text-gray-500 uppercase tracking-wider truncate">
                              {t.topic_name || t.name}
                            </div>
                            <div className="space-y-0.5 pl-2">
                              {subList.map((st) => {
                                const isCurrent = String(st.id) === String(subtopicId);
                                const title = st.title || st.name || `Subtopic #${st.id}`;
                                return (
                                  <Link
                                    key={st.id}
                                    href={`/short-notes/subtopic/${st.id}?courseId=${currentCourse?.id}&chapterId=${chapter.id}&topicId=${t.id}`}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                      isCurrent
                                        ? "bg-[#594fb6] text-white font-bold shadow-xs"
                                        : "text-gray-700 hover:bg-[#594fb6]/10 hover:text-[#594fb6]"
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                        isCurrent ? "bg-white" : "bg-gray-300"
                                      }`}
                                    />
                                    <span className="truncate">{title}</span>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Sidebar Footer Link */}
          <div className="p-3 border-t border-gray-200 bg-white">
            <Link
              href={currentCourse ? `/short-notes/course/${currentCourse.id}` : "/short-notes"}
              className="flex items-center justify-center gap-2 w-full py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Course Chapters</span>
            </Link>
          </div>
        </aside>

        {/* Sidebar Overlay on Mobile */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          />
        )}

        {/* =========================================================================
            AREA 2: Main Reading Area (Comfortable width, readable typography)
           ========================================================================= */}
        <main
          ref={articleRef}
          className="flex-1 max-w-4xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-10"
        >
          {/* Breadcrumbs */}
          <nav className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 mb-6 flex-wrap">
            <Link href="/short-notes" className="hover:text-[#594fb6] transition-colors">
              Short Notes
            </Link>
            <ChevronRight className="w-3 h-3 text-gray-300" />
            {currentCourse && (
              <>
                <Link
                  href={`/short-notes/course/${currentCourse.id}`}
                  className="hover:text-[#594fb6] transition-colors truncate max-w-[120px]"
                >
                  {currentCourse.name}
                </Link>
                <ChevronRight className="w-3 h-3 text-gray-300" />
              </>
            )}
            {currentChapter && (
              <>
                <Link
                  href={`/short-notes/course/${currentCourse?.id}/chapter/${currentChapter.id}`}
                  className="hover:text-[#594fb6] transition-colors truncate max-w-[120px]"
                >
                  {currentChapter.name}
                </Link>
                <ChevronRight className="w-3 h-3 text-gray-300" />
              </>
            )}
            {currentTopic && (
              <>
                <span className="text-gray-400 truncate max-w-[120px]">
                  {currentTopic.topic_name || currentTopic.name}
                </span>
                <ChevronRight className="w-3 h-3 text-gray-300" />
              </>
            )}
            <span className="text-gray-800 font-bold truncate max-w-[160px]">
              {subtopicTitle}
            </span>
          </nav>

          {/* Subtopic Header */}
          <div className="border-b border-gray-100 pb-6 mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#594fb6]/10 text-[#594fb6] text-[11px] font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-3 h-3" />
                Lesson Note
              </span>
              {readingTime !== null && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-500 font-medium">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  {readingTime} min read
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
              {subtopicTitle}
            </h1>

            {currentSubtopic?.description && (
              <p className="mt-3 text-base text-gray-600 leading-relaxed font-normal">
                {currentSubtopic.description}
              </p>
            )}
          </div>

          {/* Educational Content Area */}
          <div className="min-h-[240px]">
            {renderedContent ? (
              <ShortNoteContentRenderer content={renderedContent} />
            ) : (
              <div className="my-8 rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-8 text-center">
                <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <h3 className="text-base font-bold text-gray-700">Content In Preparation</h3>
                <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
                  The detailed short note for this subtopic is currently being reviewed and prepared.
                </p>
              </div>
            )}
          </div>

          {/* Bottom Previous & Next Subtopic Controls (W3Schools style) */}
          <div className="mt-14 pt-8 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            {prevSubtopic ? (
              <Link
                href={`/short-notes/subtopic/${prevSubtopic.subtopicId}?courseId=${currentCourse?.id}&chapterId=${prevSubtopic.chapterId}&topicId=${prevSubtopic.topicId}`}
                className="w-full sm:w-auto inline-flex items-center gap-2.5 px-5 py-3 rounded-xl border border-gray-200 bg-white text-gray-800 text-xs font-bold hover:border-[#594fb6] hover:text-[#594fb6] transition-all shadow-2xs group"
              >
                <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                <div className="text-left">
                  <div className="text-[10px] uppercase font-bold text-gray-400">Previous Subtopic</div>
                  <div className="truncate max-w-[200px]">{prevSubtopic.title}</div>
                </div>
              </Link>
            ) : (
              <div />
            )}

            {nextSubtopic && (
              <Link
                href={`/short-notes/subtopic/${nextSubtopic.subtopicId}?courseId=${currentCourse?.id}&chapterId=${nextSubtopic.chapterId}&topicId=${nextSubtopic.topicId}`}
                className="w-full sm:w-auto inline-flex items-center justify-end gap-2.5 px-5 py-3 rounded-xl bg-[#594fb6] text-white text-xs font-bold hover:bg-[#4a41a0] transition-all shadow-sm group"
              >
                <div className="text-right">
                  <div className="text-[10px] uppercase font-bold text-[#594fb6]/40 text-purple-200">Next Subtopic</div>
                  <div className="truncate max-w-[200px]">{nextSubtopic.title}</div>
                </div>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </main>

        {/* =========================================================================
            AREA 3: Optional Contextual Content / Quick Review (Right Column)
           ========================================================================= */}
        <aside className="hidden xl:block w-80 p-6 border-l border-gray-100 bg-slate-50/50 space-y-6">
          {/* Quick Review Section */}
          <div className="rounded-2xl bg-white border border-gray-200/80 p-5 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#594fb6] mb-3">
              <Sparkles className="w-4 h-4" />
              Quick Review
            </div>

            {relatedQuestions.length > 0 ? (
              <div className="space-y-4">
                <p className="text-xs text-gray-600 font-medium">
                  Test your understanding of this topic:
                </p>
                {relatedQuestions.slice(0, 3).map((q, i) => {
                  const qId = q.id || i;
                  const isRevealed = revealedAnswers[qId];
                  return (
                    <div key={qId} className="rounded-xl border border-gray-100 bg-gray-50/60 p-3 text-xs">
                      <p className="font-semibold text-gray-800 leading-snug">
                        {q.question_text || q.text || `Question ${i + 1}`}
                      </p>

                      <button
                        onClick={() =>
                          setRevealedAnswers((prev) => ({ ...prev, [qId]: !prev[qId] }))
                        }
                        className="mt-2.5 text-[11px] font-bold text-[#594fb6] hover:underline"
                      >
                        {isRevealed ? "Hide Answer" : "Show Answer"}
                      </button>

                      {isRevealed && (
                        <div className="mt-2 pt-2 border-t border-gray-200/60 text-emerald-700 font-medium">
                          {q.correct_answer || q.explanation || "Correct answer verified."}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-gray-500 leading-relaxed">
                <p className="mb-2 font-medium text-gray-700">Study Strategy:</p>
                <ul className="space-y-1.5 list-disc list-inside text-gray-600">
                  <li>Review the key definitions and formulas</li>
                  <li>Summarize each main point in your own words</li>
                  <li>Advance to the next subtopic to complete the chapter</li>
                </ul>
              </div>
            )}
          </div>

          {/* Practice Exam Connection */}
          {currentCourse && (
            <div className="rounded-2xl bg-gradient-to-br from-[#594fb6]/10 via-white to-purple-50 border border-[#594fb6]/20 p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-900 mb-1.5">
                <GraduationCap className="w-4 h-4 text-[#594fb6]" />
                Practice Exams
              </div>
              <p className="text-xs text-gray-600 mb-4 leading-relaxed">
                Ready to test what you learned? Practice real exit exam questions for this course.
              </p>
              <Link
                href="/exams"
                className="inline-flex items-center justify-between w-full rounded-xl bg-[#594fb6] px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#4a41a0] transition-colors"
              >
                <span>Find Related Exams</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
