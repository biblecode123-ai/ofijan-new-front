"use client";

import { BookMarked, ChevronRight } from "lucide-react";
import type { BlueprintOutcome } from "../../lib/apiTypes";
import BlueprintTopic, { topicDisplayName } from "./BlueprintTopic";

interface BlueprintChapterProps {
  name: string;
  /** All outcomes belonging to this chapter (may repeat the same topic). */
  outcomes: BlueprintOutcome[];
  /** Optional chapter ordering number. */
  orderIndex?: number | null;
  defaultOpen?: boolean;
}

export default function BlueprintChapter({
  name,
  outcomes,
  orderIndex,
  defaultOpen = true,
}: BlueprintChapterProps) {
  const seen = new Map<string, BlueprintOutcome>();
  for (const outcome of outcomes) {
    const key = topicDisplayName(outcome);
    const existing = seen.get(key);
    if (!existing || Number(outcome.outcome_share_percentage || 0) > Number(existing.outcome_share_percentage || 0)) {
      seen.set(key, outcome);
    }
  }
  const topics = Array.from(seen.values());

  if (topics.length === 0) return null;

  const totalShare = topics.reduce((acc, t) => acc + Number(t.outcome_share_percentage || 0), 0);

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50/60 overflow-hidden print:border print:bg-white">
      <details className="group" open={defaultOpen}>
        <summary className="flex items-center gap-2 px-3.5 py-2.5 cursor-pointer select-none list-none hover:bg-[#594fb6]/[0.04] transition-colors">
          <BookMarked className="w-4 h-4 text-[#594fb6] shrink-0" />
          <span className="flex-1 min-w-0">
            <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">
              {orderIndex !== null && orderIndex !== undefined ? `${orderIndex}. ` : ""}
              {name}
            </span>
            <span className="ml-2 text-[11px] font-semibold text-gray-400">
              {topics.length} topic{topics.length === 1 ? "" : "s"}
            </span>
          </span>
          {totalShare > 0 && (
            <span className="text-[10px] font-bold text-[#594fb6] bg-[#594fb6]/10 px-1.5 py-0.5 rounded-md tabular-nums">
              {totalShare}%
            </span>
          )}
          <ChevronRight className="w-4 h-4 text-gray-400 transition-transform group-open:rotate-90 shrink-0" />
        </summary>
        <ul className="px-3 pb-3 space-y-1.5">
          {topics.map((outcome, i) => (
            <BlueprintTopic key={`${outcome.id}-${i}`} outcome={outcome} index={i} collapsible />
          ))}
        </ul>
      </details>
    </div>
  );
}
