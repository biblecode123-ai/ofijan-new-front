"use client";

import { useState } from "react";
import { ChevronDown, CircleDot, ListTree, BookMarked } from "lucide-react";
import type { BlueprintOutcome } from "@shared/lib/apiTypes";

interface OutcomeTreeProps {
  outcomes: BlueprintOutcome[];
}

interface ChapterGroup {
  name: string;
  orderIndex?: number | null;
  topics: Map<string, { name: string; share: number; subtopics: string[]; objective?: string }>;
}

export default function OutcomeTree({ outcomes }: OutcomeTreeProps) {
  // Group outcomes by chapter → topic
  const chapters = new Map<string, ChapterGroup>();

  for (const outcome of outcomes) {
    const chapterName = outcome.chapter?.name || "Other";
    const topicName = outcome.topic?.name || outcome.topic?.topic_name || "Untitled";
    const subtopicName = outcome.subtopic?.name || outcome.subtopic?.title || "";
    const share = Number(outcome.outcome_share_percentage || 0);

    if (!chapters.has(chapterName)) {
      chapters.set(chapterName, {
        name: chapterName,
        orderIndex: outcome.chapter?.order_index,
        topics: new Map(),
      });
    }

    const chapter = chapters.get(chapterName)!;
    if (!chapter.topics.has(topicName)) {
      chapter.topics.set(topicName, {
        name: topicName,
        share,
        subtopics: [],
        objective: outcome.objective_statement?.trim() || undefined,
      });
    }

    const topic = chapter.topics.get(topicName)!;
    if (subtopicName && !topic.subtopics.includes(subtopicName)) {
      topic.subtopics.push(subtopicName);
    }
    // Keep highest share for duplicate topics
    if (share > topic.share) {
      topic.share = share;
    }
  }

  const chapterList = Array.from(chapters.values()).sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));

  if (chapterList.length === 0) {
    return (
      <p className="text-xs text-gray-400 italic">No outcomes mapped yet.</p>
    );
  }

  return (
    <div className="space-y-2">
      {chapterList.map((chapter) => (
        <ChapterNode key={chapter.name} chapter={chapter} />
      ))}
    </div>
  );
}

function ChapterNode({ chapter }: { chapter: ChapterGroup }) {
  const [open, setOpen] = useState(true);
  const topicCount = chapter.topics.size;

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50/60 overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3.5 py-2.5 hover:bg-[#594fb6]/[0.04] transition-colors text-left"
      >
        <BookMarked className="w-4 h-4 text-[#594fb6] shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">
            {chapter.orderIndex != null ? `${chapter.orderIndex}. ` : ""}
            {chapter.name}
          </span>
          <span className="ml-2 text-[11px] font-semibold text-gray-400">
            {topicCount} topic{topicCount === 1 ? "" : "s"}
          </span>
        </span>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>

      {open && (
        <ul className="px-3 pb-3 space-y-1.5">
          {Array.from(chapter.topics.values()).map((topic) => (
            <TopicNode key={topic.name} topic={topic} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TopicNode({ topic }: { topic: { name: string; share: number; subtopics: string[]; objective?: string } }) {
  const [showObjective, setShowObjective] = useState(false);

  return (
    <li className="flex gap-3 rounded-xl px-3 py-2.5 bg-white border border-gray-100 hover:border-[#594fb6]/30 transition-all">
      <div className="relative flex flex-col items-center shrink-0">
        <CircleDot className="w-3.5 h-3.5 text-[#594fb6] mt-0.5" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h5 className="text-sm font-semibold text-gray-800">{topic.name}</h5>
          {topic.share > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#594fb6]/10 text-[#594fb6] text-[10px] font-bold tabular-nums">
              {topic.share}%
            </span>
          )}
        </div>

        {/* Share bar */}
        {topic.share > 0 && (
          <div className="mt-1.5 w-full max-w-[200px]">
            <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#594fb6] to-[#7b6fd8] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, topic.share)}%` }}
              />
            </div>
          </div>
        )}

        {/* Subtopics */}
        {topic.subtopics.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {topic.subtopics.map((s, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-50 border border-gray-200 text-[11px] font-medium text-gray-600"
              >
                <ListTree className="w-3 h-3 text-gray-400" />
                {s}
              </span>
            ))}
          </div>
        )}

        {/* Learning objective */}
        {topic.objective && (
          <button
            onClick={() => setShowObjective(!showObjective)}
            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-gray-400 hover:text-[#594fb6] transition-colors"
          >
            <ChevronDown className={`w-3 h-3 transition-transform ${showObjective ? "" : "-rotate-90"}`} />
            Learning objective
          </button>
        )}
        {showObjective && topic.objective && (
          <p className="mt-1 text-xs text-gray-600 leading-relaxed bg-gray-50 rounded-lg px-2.5 py-1.5">
            {topic.objective}
          </p>
        )}
      </div>
    </li>
  );
}
