"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, FileText, ChevronRight } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import { curriculumApi } from "@shared/lib/curriculumApi";
import type { ShortNoteDetail } from "@shared/lib/apiClient";

interface HomeStudyShortNotesSectionProps {
  notes?: ShortNoteDetail[];
  departmentName?: string | null;
  onAvailabilityChange?: (available: boolean) => void;
}

export default function HomeStudyShortNotesSection({
  notes: propNotes,
  departmentName: propDeptName,
  onAvailabilityChange,
}: HomeStudyShortNotesSectionProps) {
  const { user, isLoggedIn } = useAuth();
  const isPremium = isLoggedIn && (user?.is_premium === true || user?.is_tutorial === true);
  const userDeptId = user?.department_id ?? user?.department?.id;
  const userDeptName = propDeptName || user?.department?.name;

  const [notes, setNotes] = useState<ShortNoteDetail[]>(propNotes || []);
  const [totalCount, setTotalCount] = useState<number>(propNotes ? propNotes.length : 0);
  const [loading, setLoading] = useState<boolean>(propNotes === undefined);

  useEffect(() => {
    if (propNotes !== undefined) {
      setNotes(propNotes);
      setTotalCount(propNotes.length);
      setLoading(false);
      onAvailabilityChange?.(isPremium && propNotes.length > 0);
      return;
    }

    if (!isPremium || !userDeptId) {
      setNotes([]);
      setTotalCount(0);
      setLoading(false);
      onAvailabilityChange?.(false);
      return;
    }

    let cancelled = false;
    async function fetchDepartmentNotes() {
      try {
        setLoading(true);
        const res = await curriculumApi.listShortNotes({
          department_id: userDeptId,
          per_page: 5,
        });
        if (cancelled) return;
        const list = res.data || [];
        setNotes(list);
        const metaTotal =
          (res.meta as any)?.total ??
          (res.meta as any)?.pagination?.total ??
          list.length;
        setTotalCount(metaTotal);
        onAvailabilityChange?.(list.length > 0);
      } catch {
        if (!cancelled) {
          setNotes([]);
          onAvailabilityChange?.(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchDepartmentNotes();
    return () => {
      cancelled = true;
    };
  }, [isPremium, userDeptId, propNotes, onAvailabilityChange]);

  // STRICT REQUIREMENT: Only for premium students, and only if the department has short notes
  if (!isPremium || !userDeptId || loading || notes.length === 0) {
    return null;
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#594fb6]/10 via-white to-[#7b6fd8]/15 border border-[#594fb6]/20 p-5 sm:p-6 shadow-md hover:shadow-lg transition-all h-full flex flex-col justify-between">
      {/* Decorative background shape */}
      <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-[#594fb6]/10 blur-2xl pointer-events-none" />

      <div>
        {/* Header Badge */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#594fb6] text-white text-xs font-bold tracking-wide shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            New Learning Experience
          </span>
          {totalCount > 0 && (
            <span className="text-[11px] font-semibold text-[#594fb6] bg-[#594fb6]/10 px-2 py-0.5 rounded-full">
              {totalCount} Note{totalCount !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        <h3 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight mb-1">
          Study Short Notes
        </h3>

        <p className="text-gray-600 text-xs sm:text-sm leading-relaxed mb-4 font-medium line-clamp-2">
          {userDeptName
            ? `Quickly review important concepts from your ${userDeptName} courses.`
            : "Quickly review important concepts from your courses."}
        </p>

        {/* Display Actual Short Notes */}
        <div className="space-y-2 mb-5">
          {notes.slice(0, 4).map((note) => {
            const courseLabel = note.course?.name || note.topic?.name || "Lesson";
            return (
              <Link
                key={note.id}
                href={`/short-notes/${note.id}`}
                className="group/item flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/80 hover:bg-white border border-gray-100 hover:border-[#594fb6]/40 shadow-xs hover:shadow-sm transition-all"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#594fb6]/10 group-hover/item:bg-[#594fb6] text-[#594fb6] group-hover/item:text-white flex items-center justify-center shrink-0 transition-colors">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-gray-900 group-hover/item:text-[#594fb6] transition-colors truncate">
                      {note.title}
                    </h4>
                    <p className="text-[11px] text-gray-500 truncate">
                      {courseLabel}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover/item:text-[#594fb6] group-hover/item:translate-x-0.5 transition-all shrink-0" />
              </Link>
            );
          })}
        </div>
      </div>

      <div className="pt-2">
        <Link
          href="/short-notes"
          className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-[#4a41a0] hover:shadow-lg transition-all"
        >
          <span>Browse Short Notes</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
