"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  ChevronRight,
  ChevronDown,
  Clock,
  CheckCircle2,
  Menu,
  X,
  GraduationCap,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Search,
  Layers,
  FileText,
  FileCheck,
  PanelLeftClose,
  PanelLeftOpen,
  HelpCircle,
  Check,
  RotateCcw,
  Loader2,
} from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import { useDepartments } from "@shared/hooks/useDepartments";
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

// ─── Extended Note Type ────────────────────────────────────────────────────────

interface WorkspaceShortNote extends ShortNoteDetail {
  sub_topic_id?: number | string | null;
  body?: string | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getChapterTitle(ch: CurriculumChapter): string {
  return ch.title || ch.name || `Chapter ${ch.order_index ?? ch.sort_order ?? ch.id}`;
}

function getTopicTitle(tp: CurriculumTopic): string {
  return tp.topic_name || tp.name || `Topic ${tp.order_index ?? tp.id}`;
}

function getSubtopicTitle(st: CurriculumSubtopic): string {
  return st.title || st.name || `Subtopic ${st.order_index ?? st.sort_order ?? st.id}`;
}

interface FlattenedSubtopicEntry {
  subtopic: CurriculumSubtopic;
  topic: CurriculumTopic;
  chapter: CurriculumChapter;
  course: CurriculumCourse;
}

export default function HierarchicalShortNotesWorkspace() {
  const { user } = useAuth();
  const { departments } = useDepartments();
  const searchParams = useSearchParams();

  // ─── Department State ───────────────────────────────────────────────────────
  const userDeptId = user?.department_id ? String(user.department_id) : null;
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(userDeptId);

  useEffect(() => {
    if (userDeptId) {
      setSelectedDeptId(userDeptId);
    } else if (departments.length > 0 && !selectedDeptId) {
      setSelectedDeptId(String(departments[0].id));
    }
  }, [userDeptId, departments, selectedDeptId]);

  const activeDepartment = useMemo(() => {
    if (!selectedDeptId) return null;
    return departments.find((d) => String(d.id) === String(selectedDeptId)) || null;
  }, [selectedDeptId, departments]);

  const departmentName =
    activeDepartment?.name || user?.department?.name || "Academic Curriculum";

  // ─── Curriculum Data State ─────────────────────────────────────────────────
  const [courses, setCourses] = useState<CurriculumCourse[]>([]);
  const [notesSummary, setNotesSummary] = useState<WorkspaceShortNote[]>([]);
  const [loadingCurriculum, setLoadingCurriculum] = useState(true);
  const [curriculumError, setCurriculumError] = useState<string | null>(null);

  // Dynamic loading states for on-demand child fetching
  const [loadingCourseChapters, setLoadingCourseChapters] = useState<Record<number, boolean>>({});
  const [loadingChapterTopics, setLoadingChapterTopics] = useState<Record<number, boolean>>({});
  const [loadingTopicSubtopics, setLoadingTopicSubtopics] = useState<Record<number, boolean>>({});

  // ─── Selected Subtopic & Content State ─────────────────────────────────────
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<number | null>(null);
  const [activeNote, setActiveNote] = useState<WorkspaceShortNote | null>(null);
  const [noteLoading, setNoteLoading] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [relatedQuestions, setRelatedQuestions] = useState<RelatedQuestion[]>([]);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});

  // Caches to avoid duplicate requests
  const noteCacheRef = useRef<Map<number, WorkspaceShortNote | null>>(new Map());
  const questionsCacheRef = useRef<Map<number, RelatedQuestion[]>>(new Map());

  // ─── Navigation UI State ───────────────────────────────────────────────────
  const [expandedCourses, setExpandedCourses] = useState<Set<number>>(new Set());
  const [expandedChapters, setExpandedChapters] = useState<Set<number>>(new Set());
  const [expandedTopics, setExpandedTopics] = useState<Set<number>>(new Set());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Scroll ref for reading content container
  const readingContainerRef = useRef<HTMLDivElement>(null);

  // ─── 1. Load Department Courses & Notes Summary ─────────────────────────────
  useEffect(() => {
    if (!selectedDeptId) return;
    let isCancelled = false;

    async function fetchHierarchy() {
      setLoadingCurriculum(true);
      setCurriculumError(null);

      try {
        // Fetch courses list and short note summaries in parallel (fast, direct)
        const [courseList, notesRes] = await Promise.all([
          curriculumApi.getDepartmentCourses(selectedDeptId!),
          curriculumApi.listShortNotes({ department_id: selectedDeptId!, per_page: 50 }),
        ]);

        if (isCancelled) return;

        const notesData = (notesRes.data || []) as WorkspaceShortNote[];
        setCourses(courseList || []);
        setNotesSummary(notesData);

        // Populate note cache with notes that already contain sub_topic_id
        if (notesData.length > 0) {
          notesData.forEach((n) => {
            if (n.sub_topic_id) {
              const subId = Number(n.sub_topic_id);
              if (!noteCacheRef.current.has(subId)) {
                if (n.content || n.body) {
                  noteCacheRef.current.set(subId, n);
                }
              }
            }
          });
        }

        // Pre-fetch chapters for courses with notes so they are ready
        const coursesToPreload = (courseList || []).filter((c) =>
          notesData.some((n) => n.course?.id === c.id)
        );

        if (coursesToPreload.length > 0) {
          Promise.all(
            coursesToPreload.map(async (c) => {
              const chs = await curriculumApi.getChapters(c.id);
              return { courseId: c.id, chapters: chs };
            })
          ).then((results) => {
            if (isCancelled) return;
            setCourses((prevCourses) =>
              prevCourses.map((c) => {
                const match = results.find((r) => r.courseId === c.id);
                return match ? { ...c, chapters: match.chapters } : c;
              })
            );
          });
        }
      } catch (err) {
        if (!isCancelled) {
          setCurriculumError(
            err instanceof Error ? err.message : "Failed to load department curriculum."
          );
        }
      } finally {
        if (!isCancelled) {
          setLoadingCurriculum(false);
        }
      }
    }

    fetchHierarchy();

    return () => {
      isCancelled = true;
    };
  }, [selectedDeptId]);

  // ─── 2. Build Derived Index & Flattened Order ──────────────────────────────
  const {
    flattenedSubtopics,
    subtopicHierarchyMap,
    subtopicWithNotesSet,
    notesCountByCourse,
    notesCountByChapter,
    notesCountByTopic,
  } = useMemo(() => {
    const flattened: FlattenedSubtopicEntry[] = [];
    const hierarchyMap = new Map<number, FlattenedSubtopicEntry>();
    const notesSet = new Set<number>();
    const courseNotesCount: Record<number, number> = {};
    const chapterNotesCount: Record<number, number> = {};
    const topicNotesCount: Record<number, number> = {};

    // Populate notesSet from notesSummary
    notesSummary.forEach((n) => {
      if (n.sub_topic_id) {
        notesSet.add(Number(n.sub_topic_id));
      }
    });

    courses.forEach((course) => {
      let courseCount = 0;
      const chapters = course.chapters || [];

      chapters.forEach((chapter) => {
        let chapterCount = 0;
        const topics = chapter.topics || [];

        topics.forEach((topic) => {
          let topicCount = 0;
          const subtopics = topic.subTopics || topic.sub_topics || [];

          subtopics.forEach((st) => {
            const hasNote = notesSet.has(st.id) || Boolean(st.has_note) || Boolean(st.note_id);
            if (hasNote) {
              notesSet.add(st.id);
              topicCount += 1;
              chapterCount += 1;
              courseCount += 1;
            }

            const entry: FlattenedSubtopicEntry = {
              subtopic: st,
              topic,
              chapter,
              course,
            };
            flattened.push(entry);
            hierarchyMap.set(st.id, entry);
          });

          topicNotesCount[topic.id] = topicCount;
        });

        chapterNotesCount[chapter.id] = chapterCount;
      });

      // Also credit note count if notesSummary has notes for this course
      const directNotes = notesSummary.filter((n) => n.course?.id === course.id).length;
      courseNotesCount[course.id] = Math.max(courseCount, directNotes);
    });

    return {
      flattenedSubtopics: flattened,
      subtopicHierarchyMap: hierarchyMap,
      subtopicWithNotesSet: notesSet,
      notesCountByCourse: courseNotesCount,
      notesCountByChapter: chapterNotesCount,
      notesCountByTopic: topicNotesCount,
    };
  }, [courses, notesSummary]);

  // ─── 3. Deep Search Filtering & Auto-Expansion ──────────────────────────────
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        isSearching: false,
        matchingCourseIds: new Set<number>(),
        matchingChapterIds: new Set<number>(),
        matchingTopicIds: new Set<number>(),
        matchingSubtopicIds: new Set<number>(),
        totalMatches: 0,
      };
    }

    const matchCourses = new Set<number>();
    const matchChapters = new Set<number>();
    const matchTopics = new Set<number>();
    const matchSubtopics = new Set<number>();
    let total = 0;

    courses.forEach((course) => {
      const courseMatches =
        course.name.toLowerCase().includes(q) ||
        (course.code ? course.code.toLowerCase().includes(q) : false);

      if (courseMatches) {
        matchCourses.add(course.id);
        total += 1;
      }

      const chapters = course.chapters || [];
      chapters.forEach((chapter) => {
        const chapterTitle = getChapterTitle(chapter).toLowerCase();
        const chapterMatches = chapterTitle.includes(q);

        if (chapterMatches) {
          matchChapters.add(chapter.id);
          matchCourses.add(course.id);
          total += 1;
        }

        const topics = chapter.topics || [];
        topics.forEach((topic) => {
          const topicTitle = getTopicTitle(topic).toLowerCase();
          const topicMatches = topicTitle.includes(q);

          if (topicMatches) {
            matchTopics.add(topic.id);
            matchChapters.add(chapter.id);
            matchCourses.add(course.id);
            total += 1;
          }

          const subtopics = topic.subTopics || topic.sub_topics || [];
          subtopics.forEach((st) => {
            const stTitle = getSubtopicTitle(st).toLowerCase();
            const stMatches = stTitle.includes(q);

            if (stMatches) {
              matchSubtopics.add(st.id);
              matchTopics.add(topic.id);
              matchChapters.add(chapter.id);
              matchCourses.add(course.id);
              total += 1;
            }
          });
        });
      });
    });

    return {
      isSearching: true,
      matchingCourseIds: matchCourses,
      matchingChapterIds: matchChapters,
      matchingTopicIds: matchTopics,
      matchingSubtopicIds: matchSubtopics,
      totalMatches: total,
    };
  }, [courses, searchQuery]);

  // When searching, auto-expand matching hierarchy nodes
  useEffect(() => {
    if (searchResults.isSearching) {
      setExpandedCourses(new Set(searchResults.matchingCourseIds));
      setExpandedChapters(new Set(searchResults.matchingChapterIds));
      setExpandedTopics(new Set(searchResults.matchingTopicIds));
    }
  }, [searchResults]);

  // ─── 4. Subtopic Selection & Loading ─────────────────────────────────────────
  const selectSubtopic = useCallback(
    async (subtopicId: number, updateUrl = true) => {
      setSelectedSubtopicId(subtopicId);
      setMobileDrawerOpen(false);
      setRevealedAnswers({});

      // Scroll reading container to top
      if (readingContainerRef.current) {
        readingContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }

      // Automatically expand ancestors of the selected subtopic
      const entry = subtopicHierarchyMap.get(subtopicId);
      if (entry) {
        setExpandedCourses((prev) => new Set([...prev, entry.course.id]));
        setExpandedChapters((prev) => new Set([...prev, entry.chapter.id]));
        setExpandedTopics((prev) => new Set([...prev, entry.topic.id]));
      }

      // Update URL query parameter without full reload
      if (updateUrl && typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("subtopicId", String(subtopicId));
        window.history.pushState(null, "", url.toString());
      }

      // Check note cache
      if (noteCacheRef.current.has(subtopicId)) {
        const cached = noteCacheRef.current.get(subtopicId) ?? null;
        setActiveNote(cached);
        setNoteLoading(false);
        setNoteError(null);

        // Check cached related questions
        if (cached && questionsCacheRef.current.has(cached.id)) {
          setRelatedQuestions(questionsCacheRef.current.get(cached.id) || []);
        } else if (cached) {
          curriculumApi.getRelatedQuestions(cached.id).then((qs) => {
            questionsCacheRef.current.set(cached.id, qs);
            setRelatedQuestions(qs);
          });
        } else {
          setRelatedQuestions([]);
        }
        return;
      }

      // Fetch Note for this subtopic
      setNoteLoading(true);
      setNoteError(null);
      setActiveNote(null);
      setRelatedQuestions([]);

      try {
        // Query backend for short note belonging to this subtopic
        const notesRes = await curriculumApi.listShortNotes({
          sub_topic_id: subtopicId,
          per_page: 5,
        });
        const notes = (notesRes.data || []) as WorkspaceShortNote[];

        if (notes.length > 0) {
          const noteSummary = notes[0];
          let detailedNote: WorkspaceShortNote | null = null;
          if (noteSummary.content || noteSummary.body) {
            detailedNote = noteSummary;
          } else {
            detailedNote = (await curriculumApi.getShortNote(noteSummary.id)) as WorkspaceShortNote;
          }

          const finalNote = detailedNote || noteSummary;
          noteCacheRef.current.set(subtopicId, finalNote);
          setActiveNote(finalNote);

          // Fetch related questions
          if (finalNote.id) {
            const qs = await curriculumApi.getRelatedQuestions(finalNote.id);
            questionsCacheRef.current.set(finalNote.id, qs);
            setRelatedQuestions(qs);
          }
        } else {
          // No note exists for this subtopic
          noteCacheRef.current.set(subtopicId, null);
          setActiveNote(null);
        }
      } catch (err) {
        setNoteError(
          err instanceof Error ? err.message : "Failed to load short note for this subtopic."
        );
      } finally {
        setNoteLoading(false);
      }
    },
    [subtopicHierarchyMap]
  );

  // ─── 5. Initial URL Parameter Sync & Popstate ────────────────────────────────
  useEffect(() => {
    const paramId = searchParams.get("subtopicId") || searchParams.get("subtopic");
    if (paramId && flattenedSubtopics.length > 0) {
      const parsedId = Number(paramId);
      if (subtopicHierarchyMap.has(parsedId)) {
        selectSubtopic(parsedId, false);
      }
    }
  }, [searchParams, flattenedSubtopics, subtopicHierarchyMap, selectSubtopic]);

  // Handle browser back/forward buttons
  useEffect(() => {
    function handlePopState() {
      const params = new URLSearchParams(window.location.search);
      const paramId = params.get("subtopicId") || params.get("subtopic");
      if (paramId) {
        const id = Number(paramId);
        if (subtopicHierarchyMap.has(id)) {
          selectSubtopic(id, false);
        }
      } else {
        setSelectedSubtopicId(null);
        setActiveNote(null);
      }
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [subtopicHierarchyMap, selectSubtopic]);

  // ─── 6. On-Demand Fetch & Toggle Nodes ───────────────────────────────────────
  const toggleCourse = async (courseId: number) => {
    if (expandedCourses.has(courseId)) {
      setExpandedCourses((prev) => {
        const next = new Set(prev);
        next.delete(courseId);
        return next;
      });
      return;
    }

    // Expand course
    setExpandedCourses((prev) => new Set([...prev, courseId]));

    // Find course in state
    const course = courses.find((c) => c.id === courseId);
    if (!course || (course.chapters !== undefined && course.chapters !== null)) {
      return;
    }

    // Chapters not yet loaded: fetch on-demand
    setLoadingCourseChapters((prev) => ({ ...prev, [courseId]: true }));
    try {
      const fetchedChapters = await curriculumApi.getChapters(courseId);
      setCourses((prevCourses) =>
        prevCourses.map((c) => (c.id === courseId ? { ...c, chapters: fetchedChapters } : c))
      );
    } catch {
      // Graceful fallback
      setCourses((prevCourses) =>
        prevCourses.map((c) => (c.id === courseId ? { ...c, chapters: [] } : c))
      );
    } finally {
      setLoadingCourseChapters((prev) => ({ ...prev, [courseId]: false }));
    }
  };

  const toggleChapter = async (courseId: number, chapterId: number) => {
    if (expandedChapters.has(chapterId)) {
      setExpandedChapters((prev) => {
        const next = new Set(prev);
        next.delete(chapterId);
        return next;
      });
      return;
    }

    // Expand chapter
    setExpandedChapters((prev) => new Set([...prev, chapterId]));

    // Check if topics already loaded
    const course = courses.find((c) => c.id === courseId);
    const chapter = course?.chapters?.find((ch) => ch.id === chapterId);
    if (!chapter || (chapter.topics !== undefined && chapter.topics !== null)) {
      return;
    }

    // Topics not yet loaded: fetch on-demand
    setLoadingChapterTopics((prev) => ({ ...prev, [chapterId]: true }));
    try {
      const fetchedTopics = await curriculumApi.getTopics(chapterId);
      setCourses((prevCourses) =>
        prevCourses.map((c) => {
          if (c.id !== courseId || !c.chapters) return c;
          return {
            ...c,
            chapters: c.chapters.map((ch) =>
              ch.id === chapterId ? { ...ch, topics: fetchedTopics } : ch
            ),
          };
        })
      );
    } catch {
      setCourses((prevCourses) =>
        prevCourses.map((c) => {
          if (c.id !== courseId || !c.chapters) return c;
          return {
            ...c,
            chapters: c.chapters.map((ch) =>
              ch.id === chapterId ? { ...ch, topics: [] } : ch
            ),
          };
        })
      );
    } finally {
      setLoadingChapterTopics((prev) => ({ ...prev, [chapterId]: false }));
    }
  };

  const toggleTopic = async (courseId: number, chapterId: number, topicId: number) => {
    if (expandedTopics.has(topicId)) {
      setExpandedTopics((prev) => {
        const next = new Set(prev);
        next.delete(topicId);
        return next;
      });
      return;
    }

    // Expand topic
    setExpandedTopics((prev) => new Set([...prev, topicId]));

    // Check if subtopics already loaded
    const course = courses.find((c) => c.id === courseId);
    const chapter = course?.chapters?.find((ch) => ch.id === chapterId);
    const topic = chapter?.topics?.find((tp) => tp.id === topicId);
    const existingSubtopics = topic?.subTopics || topic?.sub_topics;
    if (!topic || (existingSubtopics !== undefined && existingSubtopics !== null)) {
      return;
    }

    // Subtopics not yet loaded: fetch on-demand
    setLoadingTopicSubtopics((prev) => ({ ...prev, [topicId]: true }));
    try {
      const fetchedSubtopics = await curriculumApi.getSubtopics(topicId);
      setCourses((prevCourses) =>
        prevCourses.map((c) => {
          if (c.id !== courseId || !c.chapters) return c;
          return {
            ...c,
            chapters: c.chapters.map((ch) => {
              if (ch.id !== chapterId || !ch.topics) return ch;
              return {
                ...ch,
                topics: ch.topics.map((tp) =>
                  tp.id === topicId ? { ...tp, subTopics: fetchedSubtopics } : tp
                ),
              };
            }),
          };
        })
      );
    } catch {
      setCourses((prevCourses) =>
        prevCourses.map((c) => {
          if (c.id !== courseId || !c.chapters) return c;
          return {
            ...c,
            chapters: c.chapters.map((ch) => {
              if (ch.id !== chapterId || !ch.topics) return ch;
              return {
                ...ch,
                topics: ch.topics.map((tp) =>
                  tp.id === topicId ? { ...tp, subTopics: [] } : tp
                ),
              };
            }),
          };
        })
      );
    } finally {
      setLoadingTopicSubtopics((prev) => ({ ...prev, [topicId]: false }));
    }
  };

  // ─── 7. Navigation: Previous & Next Subtopics ────────────────────────────────
  const activeSubtopicIndex = useMemo(() => {
    if (!selectedSubtopicId) return -1;
    return flattenedSubtopics.findIndex((item) => item.subtopic.id === selectedSubtopicId);
  }, [selectedSubtopicId, flattenedSubtopics]);

  const prevEntry = activeSubtopicIndex > 0 ? flattenedSubtopics[activeSubtopicIndex - 1] : null;
  const nextEntry =
    activeSubtopicIndex >= 0 && activeSubtopicIndex < flattenedSubtopics.length - 1
      ? flattenedSubtopics[activeSubtopicIndex + 1]
      : null;

  const currentEntry = selectedSubtopicId ? subtopicHierarchyMap.get(selectedSubtopicId) : null;

  // ─── 8. Reading Time Calculation ─────────────────────────────────────────────
  const readingTime = useMemo(() => {
    const rawContent = activeNote?.content || activeNote?.body;
    if (!rawContent) return null;
    const words = rawContent.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length;
    const minutes = Math.max(1, Math.ceil(words / 180));
    return `${minutes} min read`;
  }, [activeNote]);

  // ─── 9. Render Tree Sidebar Content ──────────────────────────────────────────
  const renderCurriculumTree = () => {
    if (loadingCurriculum) {
      return (
        <div className="p-3 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="animate-pulse space-y-2">
              <div className="h-5 bg-purple-100/70 rounded w-4/5" />
              <div className="h-3.5 bg-purple-50 rounded w-3/5 ml-2" />
            </div>
          ))}
        </div>
      );
    }

    if (curriculumError) {
      return (
        <div className="p-4 text-center">
          <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
          <p className="text-xs text-red-600 mb-3">{curriculumError}</p>
          <button
            onClick={() => setSelectedDeptId((prev) => (prev ? String(prev) : null))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#594fb6] rounded-md hover:bg-[#4a40a0]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      );
    }

    if (notesSummary.length === 0) {
      return (
        <div className="p-6 text-center text-gray-500 text-xs">
          <BookOpen className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p className="font-medium text-gray-700 mb-1">No short notes available</p>
          <p>Short notes will appear here when they are published for {departmentName}.</p>
        </div>
      );
    }

    if (courses.length === 0) {
      return (
        <div className="p-6 text-center text-gray-500 text-xs">
          <BookOpen className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p className="font-medium text-gray-700 mb-1">No courses available</p>
          <p>No courses found for {departmentName}.</p>
        </div>
      );
    }

    if (searchResults.isSearching && searchResults.totalMatches === 0) {
      return (
        <div className="p-6 text-center text-gray-500 text-xs">
          <Search className="w-7 h-7 text-gray-300 mx-auto mb-2" />
          <p className="font-medium text-gray-700 mb-1">No matches found</p>
          <p className="text-gray-400">Try searching with a different term.</p>
        </div>
      );
    }

    return (
      <div className="p-2 space-y-1">
        {courses.filter((course) => (notesCountByCourse[course.id] || 0) > 0).map((course) => {
          if (
            searchResults.isSearching &&
            !searchResults.matchingCourseIds.has(course.id)
          ) {
            return null;
          }

          const isCourseExpanded = expandedCourses.has(course.id);
          const chapters = course.chapters;
          const isFetchingChapters = Boolean(loadingCourseChapters[course.id]);
          const courseNotes = notesCountByCourse[course.id] || 0;

          return (
            <div key={course.id} className="rounded-lg transition-colors">
              {/* Course Header Button */}
              <button
                type="button"
                onClick={() => toggleCourse(course.id)}
                className={`w-full flex items-center justify-between px-2.5 py-2 text-left rounded-md transition-colors text-xs font-semibold ${
                  isCourseExpanded
                    ? "bg-purple-50/90 text-[#594fb6]"
                    : "text-gray-800 hover:bg-gray-100"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 pr-1">
                  <BookOpen className="w-4 h-4 text-[#594fb6] shrink-0" />
                  <div className="min-w-0">
                    <span className="truncate block font-semibold">
                      {course.code ? `${course.code}: ` : ""}
                      {course.name}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-1">
                  {courseNotes > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-medium bg-purple-100 text-[#594fb6] rounded-full">
                      {courseNotes} {courseNotes === 1 ? "note" : "notes"}
                    </span>
                  )}
                  {isFetchingChapters ? (
                    <Loader2 className="w-3.5 h-3.5 text-[#594fb6] animate-spin" />
                  ) : isCourseExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                  )}
                </div>
              </button>

              {/* Chapters List */}
              {isCourseExpanded && (
                <div className="ml-2 pl-2 border-l border-purple-100 my-1 space-y-0.5">
                  {isFetchingChapters ? (
                    <div className="flex items-center gap-2 py-1.5 px-2 text-[11px] text-purple-600">
                      <Loader2 className="w-3 h-3 animate-spin text-[#594fb6]" />
                      <span>Loading chapters...</span>
                    </div>
                  ) : chapters && chapters.length === 0 ? (
                    <div className="py-1.5 px-2 text-[11px] text-gray-400 italic">
                      No chapters available in this course yet
                    </div>
                  ) : chapters && chapters.length > 0 ? (
                    chapters.map((chapter) => {
                      if (
                        searchResults.isSearching &&
                        !searchResults.matchingChapterIds.has(chapter.id)
                      ) {
                        return null;
                      }

                      const isChapterExpanded = expandedChapters.has(chapter.id);
                      const chapterTitle = getChapterTitle(chapter);
                      const topics = chapter.topics;
                      const isFetchingTopics = Boolean(loadingChapterTopics[chapter.id]);
                      const chapterNotes = notesCountByChapter[chapter.id] || 0;

                      return (
                        <div key={chapter.id}>
                          {/* Chapter Header Button */}
                          <button
                            type="button"
                            onClick={() => toggleChapter(course.id, chapter.id)}
                            className={`w-full flex items-center justify-between px-2 py-1.5 text-left rounded transition-colors text-[11px] font-medium ${
                              isChapterExpanded
                                ? "text-[#594fb6] bg-purple-50/50"
                                : "text-gray-700 hover:bg-gray-100/70"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0 pr-1">
                              <Bookmark className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                              <span className="truncate">{chapterTitle}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {chapterNotes > 0 && (
                                <span className="text-[9px] px-1 bg-purple-50 text-[#594fb6] rounded border border-purple-100">
                                  {chapterNotes}
                                </span>
                              )}
                              {isFetchingTopics ? (
                                <Loader2 className="w-3 h-3 animate-spin text-[#594fb6]" />
                              ) : isChapterExpanded ? (
                                <ChevronDown className="w-3 h-3 text-gray-400" />
                              ) : (
                                <ChevronRight className="w-3 h-3 text-gray-400" />
                              )}
                            </div>
                          </button>

                          {/* Topics List */}
                          {isChapterExpanded && (
                            <div className="ml-2 pl-2 border-l border-purple-100 my-0.5 space-y-0.5">
                              {isFetchingTopics ? (
                                <div className="flex items-center gap-2 py-1 px-2 text-[10px] text-purple-600">
                                  <Loader2 className="w-3 h-3 animate-spin text-[#594fb6]" />
                                  <span>Loading topics...</span>
                                </div>
                              ) : topics && topics.length === 0 ? (
                                <div className="py-1 px-2 text-[10px] text-gray-400 italic">
                                  No topics in this chapter yet
                                </div>
                              ) : topics && topics.length > 0 ? (
                                topics.map((topic) => {
                                  if (
                                    searchResults.isSearching &&
                                    !searchResults.matchingTopicIds.has(topic.id)
                                  ) {
                                    return null;
                                  }

                                  const isTopicExpanded = expandedTopics.has(topic.id);
                                  const topicTitle = getTopicTitle(topic);
                                  const subtopics = topic.subTopics || topic.sub_topics;
                                  const isFetchingSubtopics = Boolean(
                                    loadingTopicSubtopics[topic.id]
                                  );
                                  const topicNotes = notesCountByTopic[topic.id] || 0;

                                  return (
                                    <div key={topic.id}>
                                      {/* Topic Header Button */}
                                      <button
                                        type="button"
                                        onClick={() => toggleTopic(course.id, chapter.id, topic.id)}
                                        className={`w-full flex items-center justify-between px-2 py-1.5 text-left rounded transition-colors text-[11px] ${
                                          isTopicExpanded
                                            ? "text-[#594fb6] font-medium"
                                            : "text-gray-600 hover:bg-gray-100/60"
                                        }`}
                                      >
                                        <div className="flex items-center gap-1.5 min-w-0 pr-1">
                                          <Layers className="w-3 h-3 text-indigo-400 shrink-0" />
                                          <span className="truncate">{topicTitle}</span>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                          {topicNotes > 0 && (
                                            <span className="text-[9px] text-[#594fb6] font-medium">
                                              {topicNotes}
                                            </span>
                                          )}
                                          {isFetchingSubtopics ? (
                                            <Loader2 className="w-2.5 h-2.5 animate-spin text-[#594fb6]" />
                                          ) : isTopicExpanded ? (
                                            <ChevronDown className="w-3 h-3 text-gray-400" />
                                          ) : (
                                            <ChevronRight className="w-3 h-3 text-gray-400" />
                                          )}
                                        </div>
                                      </button>

                                      {/* Subtopics List */}
                                      {isTopicExpanded && (
                                        <div className="ml-2 pl-2 border-l border-purple-100 my-0.5 space-y-0.5">
                                          {isFetchingSubtopics ? (
                                            <div className="flex items-center gap-2 py-1 px-2 text-[10px] text-purple-600">
                                              <Loader2 className="w-2.5 h-2.5 animate-spin text-[#594fb6]" />
                                              <span>Loading subtopics...</span>
                                            </div>
                                          ) : subtopics && subtopics.length === 0 ? (
                                            <div className="py-1 px-2 text-[10px] text-gray-400 italic">
                                              No subtopics in this topic yet
                                            </div>
                                          ) : subtopics && subtopics.length > 0 ? (
                                            subtopics.map((st) => {
                                              if (
                                                searchResults.isSearching &&
                                                !searchResults.matchingSubtopicIds.has(st.id)
                                              ) {
                                                return null;
                                              }

                                              const isSelected = selectedSubtopicId === st.id;
                                              const hasNote = subtopicWithNotesSet.has(st.id);
                                              const subtopicTitle = getSubtopicTitle(st);

                                              return (
                                                <button
                                                  key={st.id}
                                                  type="button"
                                                  onClick={() => selectSubtopic(st.id)}
                                                  className={`w-full flex items-center justify-between px-2 py-1.5 text-left rounded text-[11px] transition-all group ${
                                                    isSelected
                                                      ? "bg-[#594fb6] text-white font-medium shadow-xs"
                                                      : "text-gray-600 hover:text-gray-900 hover:bg-purple-50/60"
                                                  }`}
                                                >
                                                  <div className="flex items-center gap-1.5 min-w-0 pr-1">
                                                    {hasNote ? (
                                                      <FileCheck
                                                        className={`w-3 h-3 shrink-0 ${
                                                          isSelected
                                                            ? "text-purple-200"
                                                            : "text-emerald-500"
                                                        }`}
                                                      />
                                                    ) : (
                                                      <FileText
                                                        className={`w-3 h-3 shrink-0 ${
                                                          isSelected
                                                            ? "text-purple-200"
                                                            : "text-gray-400"
                                                        }`}
                                                      />
                                                    )}
                                                    <span className="truncate">{subtopicTitle}</span>
                                                  </div>
                                                  {hasNote && (
                                                    <span
                                                      className={`text-[9px] px-1 py-0.2 shrink-0 rounded font-normal ${
                                                        isSelected
                                                          ? "bg-purple-700 text-purple-100"
                                                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                      }`}
                                                    >
                                                      Note
                                                    </span>
                                                  )}
                                                </button>
                                              );
                                            })
                                          ) : null}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              ) : null}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : null}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // ─── 10. Main Content Area Rendering ─────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#fbfafd] flex flex-col">
      {/* ─── Mobile Header Bar (Screen < md) ─── */}
      <div className="md:hidden sticky top-0 z-30 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-2xs">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-[#594fb6] bg-purple-50 rounded-lg border border-purple-200"
        >
          <Menu className="w-4 h-4" />
          <span>Curriculum Outline</span>
        </button>

        {currentEntry && (
          <span className="text-xs text-gray-600 truncate max-w-[180px] font-medium">
            {getSubtopicTitle(currentEntry.subtopic)}
          </span>
        )}
      </div>

      {/* ─── Two-Panel Body Workspace (Docked flush to left edge) ─── */}
      <div className="flex-1 flex w-full">
        {/* ─── Left Sidebar (Desktop, Docked to left edge) ─── */}
        <aside
          className={`hidden md:flex flex-col border-r border-purple-100/80 bg-white transition-all duration-200 shrink-0 sticky top-16 h-[calc(100vh-4rem)] ${
            sidebarCollapsed ? "w-14 items-center" : "w-80"
          }`}
        >
          {sidebarCollapsed ? (
            /* Collapsed State: Minimal bar with expand trigger */
            <div className="flex flex-col items-center py-4 space-y-4">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                className="p-2 text-gray-500 hover:text-[#594fb6] hover:bg-purple-50 rounded-lg transition-colors"
                title="Expand Curriculum Navigation"
                aria-label="Expand Curriculum Navigation"
              >
                <PanelLeftOpen className="w-5 h-5 text-[#594fb6]" />
              </button>
              <div className="w-8 border-b border-gray-200" />
              <BookOpen className="w-5 h-5 text-purple-400" />
            </div>
          ) : (
            /* Expanded State: Full Tree Navigation */
            <div className="flex flex-col h-full w-full">
              {/* Sidebar Header: Department & Collapse Button */}
              <div className="p-3 border-b border-purple-100 flex items-center justify-between bg-purple-50/30">
                <div className="flex items-center gap-2 min-w-0">
                  <GraduationCap className="w-4 h-4 text-[#594fb6] shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-xs font-bold text-gray-900 truncate">
                      {departmentName}
                    </h2>
                    <p className="text-[10px] text-gray-500 truncate">Academic Curriculum</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-purple-100/50 rounded-md transition-colors"
                  title="Collapse Sidebar"
                  aria-label="Collapse Sidebar"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="p-2.5 border-b border-purple-50">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search courses, topics..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#594fb6] focus:border-[#594fb6]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {searchResults.isSearching && (
                  <p className="text-[10px] text-purple-600 mt-1 px-1">
                    Found {searchResults.totalMatches} match
                    {searchResults.totalMatches === 1 ? "" : "es"}
                  </p>
                )}
              </div>

              {/* Scrollable Tree */}
              <div className="flex-1 overflow-y-auto">{renderCurriculumTree()}</div>
            </div>
          )}
        </aside>

        {/* ─── Mobile Slide-out Drawer ─── */}
        {mobileDrawerOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-2xs transition-opacity"
              onClick={() => setMobileDrawerOpen(false)}
            />

            {/* Drawer Panel */}
            <div className="relative w-4/5 max-w-sm bg-white h-full flex flex-col shadow-xl z-10">
              <div className="p-3.5 border-b border-purple-100 flex items-center justify-between bg-purple-50/40">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#594fb6]" />
                  <h2 className="text-xs font-bold text-gray-900 truncate">
                    {departmentName}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-1 text-gray-400 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="p-3 border-b border-purple-50">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search courses, topics..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#594fb6]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Drawer Tree */}
              <div className="flex-1 overflow-y-auto">{renderCurriculumTree()}</div>
            </div>
          </div>
        )}

        {/* ─── Main Content Area (Clean centered reading layout) ─── */}
        <main
          ref={readingContainerRef}
          className="flex-1 h-[calc(100vh-4rem)] overflow-y-auto px-4 sm:px-6 lg:px-10 py-6"
        >
          {selectedSubtopicId && currentEntry ? (
            /* Subtopic Selected: Reading Interface */
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Breadcrumb Navigation */}
              <nav
                aria-label="Breadcrumb"
                className="flex items-center flex-wrap gap-1.5 text-xs text-gray-500 font-medium"
              >
                <button
                  type="button"
                  onClick={() => setSelectedSubtopicId(null)}
                  className="hover:text-[#594fb6] transition-colors"
                >
                  Short Notes
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-gray-700">{currentEntry.course.name}</span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-gray-700">{getChapterTitle(currentEntry.chapter)}</span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-gray-700">{getTopicTitle(currentEntry.topic)}</span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-[#594fb6] font-semibold">
                  {getSubtopicTitle(currentEntry.subtopic)}
                </span>
              </nav>

              {/* Subtopic Header */}
              <header className="border-b border-gray-200 pb-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                  {/* The page's h1 is rendered by the server route; this is a section heading. */}
                  <h2 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">
                    {getSubtopicTitle(currentEntry.subtopic)}
                  </h2>
                  {readingTime && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-purple-700 bg-purple-50 rounded-full border border-purple-200/80 shrink-0 self-start md:self-auto">
                      <Clock className="w-3.5 h-3.5" />
                      {readingTime}
                    </span>
                  )}
                </div>

                {currentEntry.subtopic.description && (
                  <p className="text-sm text-gray-600 leading-relaxed mt-1">
                    {currentEntry.subtopic.description}
                  </p>
                )}
              </header>

              {/* Reading Content Body */}
              {noteLoading ? (
                /* Loading Skeleton */
                <div className="space-y-4 py-4 animate-pulse">
                  <div className="h-6 bg-purple-100/80 rounded w-2/5" />
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-full" />
                    <div className="h-4 bg-gray-200 rounded w-11/12" />
                    <div className="h-4 bg-gray-200 rounded w-4/5" />
                  </div>
                  <div className="h-28 bg-purple-50/70 border border-purple-100 rounded-lg p-4" />
                  <div className="space-y-2 pt-2">
                    <div className="h-4 bg-gray-200 rounded w-full" />
                    <div className="h-4 bg-gray-200 rounded w-5/6" />
                  </div>
                </div>
              ) : noteError ? (
                /* Error State */
                <div className="p-6 bg-red-50 border border-red-200 rounded-xl text-center space-y-3">
                  <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
                  <p className="text-sm font-medium text-red-800">{noteError}</p>
                  <button
                    type="button"
                    onClick={() => selectSubtopic(selectedSubtopicId)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#594fb6] rounded-lg hover:bg-[#4a40a0]"
                  >
                    <RotateCcw className="w-4 h-4" /> Try Again
                  </button>
                </div>
              ) : activeNote && (activeNote.content || activeNote.body) ? (
                /* Note Content Rendered */
                <article className="prose prose-purple max-w-none space-y-6">
                  <ShortNoteContentRenderer content={activeNote.content || activeNote.body || ""} />

                  {/* Quick Review / Test Your Understanding Section */}
                  {relatedQuestions.length > 0 && (
                    <section className="mt-10 pt-8 border-t border-purple-100">
                      <div className="flex items-center gap-2 mb-4">
                        <Sparkles className="w-5 h-5 text-[#594fb6]" />
                        <h2 className="text-lg font-bold text-gray-900">
                          Quick Review — Test Your Understanding
                        </h2>
                      </div>
                      <div className="space-y-4">
                        {relatedQuestions.map((q, idx) => {
                          const isRevealed = Boolean(revealedAnswers[q.id]);
                          return (
                            <div
                              key={q.id}
                              className="bg-white border border-purple-100 rounded-xl p-5 shadow-2xs space-y-3"
                            >
                              <div className="flex items-start gap-3">
                                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-100 text-[#594fb6] text-xs font-bold shrink-0 mt-0.5">
                                  {idx + 1}
                                </span>
                                <p className="text-sm font-medium text-gray-900 leading-relaxed">
                                  {q.question_text || q.text}
                                </p>
                              </div>

                              <div className="pl-9">
                                {isRevealed ? (
                                  <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-lg text-xs space-y-1.5">
                                    <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                                      <Check className="w-4 h-4 text-emerald-600" />
                                      <span>Answer:</span>
                                    </div>
                                    <p className="text-emerald-950 leading-relaxed">
                                      {q.correct_answer}
                                    </p>
                                    {q.explanation && (
                                      <p className="text-emerald-700 pt-1 text-[11px] border-t border-emerald-100">
                                        {q.explanation}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealedAnswers((prev) => ({ ...prev, [q.id]: true }))
                                    }
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#594fb6] bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-md transition-colors"
                                  >
                                    <HelpCircle className="w-3.5 h-3.5" />
                                    <span>Show Answer</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </article>
              ) : (
                /* Subtopic Has No Note Empty State */
                <div className="bg-white border border-purple-100 rounded-2xl p-8 text-center max-w-lg mx-auto shadow-2xs space-y-4 my-8">
                  <div className="w-14 h-14 bg-purple-50 text-[#594fb6] rounded-2xl flex items-center justify-center mx-auto border border-purple-200/60">
                    <FileText className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-gray-900">
                      No Short Note Available Yet
                    </h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      A short note for &ldquo;{getSubtopicTitle(currentEntry.subtopic)}&rdquo; is
                      currently being prepared by the academic team.
                    </p>
                  </div>
                  {nextEntry && (
                    <button
                      type="button"
                      onClick={() => selectSubtopic(nextEntry.subtopic.id)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#594fb6] rounded-lg hover:bg-[#4a40a0] transition-colors"
                    >
                      <span>Continue to Next Subtopic</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Bottom Navigation: Previous & Next Subtopics */}
              <footer className="pt-8 pb-12 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                {prevEntry ? (
                  <button
                    type="button"
                    onClick={() => selectSubtopic(prevEntry.subtopic.id)}
                    className="w-full sm:w-auto inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:border-purple-300 text-gray-700 hover:text-[#594fb6] rounded-xl text-xs font-medium shadow-2xs transition-all"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <div className="text-left">
                      <span className="block text-[10px] text-gray-400">Previous</span>
                      <span className="font-semibold truncate max-w-[200px] block">
                        {getSubtopicTitle(prevEntry.subtopic)}
                      </span>
                    </div>
                  </button>
                ) : (
                  <div />
                )}

                {nextEntry && (
                  <button
                    type="button"
                    onClick={() => selectSubtopic(nextEntry.subtopic.id)}
                    className="w-full sm:w-auto inline-flex items-center justify-end gap-2 px-4 py-2.5 bg-[#594fb6] hover:bg-[#4a40a0] text-white rounded-xl text-xs font-medium shadow-xs transition-all"
                  >
                    <div className="text-right">
                      <span className="block text-[10px] text-purple-200">Next</span>
                      <span className="font-semibold truncate max-w-[200px] block">
                        {getSubtopicTitle(nextEntry.subtopic)}
                      </span>
                    </div>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </footer>
            </div>
          ) : (
            /* No Subtopic Selected: Welcome State */
            <div className="max-w-3xl mx-auto py-12 px-4 text-center space-y-8">
              <div className="w-20 h-20 bg-purple-100 text-[#594fb6] rounded-3xl flex items-center justify-center mx-auto shadow-sm">
                <BookOpen className="w-10 h-10" />
              </div>

              <div className="space-y-2 max-w-xl mx-auto">
                <span className="text-xs font-semibold text-[#594fb6] uppercase tracking-wider bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                  {departmentName}
                </span>
                <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight pt-2">
                  Hierarchical Academic Short Notes
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Navigate your curriculum from the sidebar to review concise, revision-ready
                  notes curated by course, chapter, topic, and subtopic.
                </p>
              </div>

              {/* Instructions & Features */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left max-w-2xl mx-auto">
                <div className="bg-white p-4 rounded-xl border border-purple-100 shadow-2xs space-y-1.5">
                  <div className="flex items-center gap-2 text-[#594fb6] font-semibold text-xs">
                    <BookOpen className="w-4 h-4" />
                    <span>Structured Lessons</span>
                  </div>
                  <p className="text-[11px] text-gray-500 leading-relaxed">
                    Browse courses, chapters, and topics organized to match university syllabi.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-purple-100 shadow-2xs space-y-1.5">
                  <div className="flex items-center gap-2 text-[#594fb6] font-semibold text-xs">
                    <Sparkles className="w-4 h-4" />
                    <span>Key Concepts</span>
                  </div>
                  <p className="text-[11px] text-gray-500 leading-relaxed">
                    Essential definitions, mathematical formulas, and quick revision highlights.
                  </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-purple-100 shadow-2xs space-y-1.5">
                  <div className="flex items-center gap-2 text-[#594fb6] font-semibold text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Quick Review</span>
                  </div>
                  <p className="text-[11px] text-gray-500 leading-relaxed">
                    Test your understanding with integrated concept questions and answers.
                  </p>
                </div>
              </div>

              {/* Recommended Reading for this department */}
              {notesSummary.length > 0 && (
                <div className="pt-6 max-w-xl mx-auto space-y-3">
                  <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    Available Short Notes
                  </h3>
                  <div className="space-y-2">
                    {notesSummary.slice(0, 5).map((note) => (
                      <div
                        key={note.id}
                        className="w-full flex items-center justify-between p-3.5 bg-white border border-purple-100 hover:border-[#594fb6] rounded-xl text-left transition-all shadow-2xs"
                      >
                        <div className="min-w-0 pr-3">
                          <span className="text-[10px] text-purple-600 block font-medium">
                            {note.course?.name || "Course"} &bull;{" "}
                            {note.chapter?.name || "Chapter"}
                          </span>
                          <span className="text-xs font-semibold text-gray-900 truncate block">
                            {note.title}
                          </span>
                        </div>
                        {note.sub_topic_id ? (
                          <button
                            type="button"
                            onClick={() => selectSubtopic(Number(note.sub_topic_id))}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#594fb6] text-white rounded-lg text-xs font-medium hover:bg-[#4a40a0] transition-colors shrink-0"
                          >
                            Read Note <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-[10px] text-gray-400 font-medium">
                            {note.material_type ? note.material_type.toUpperCase() : "Note"}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
