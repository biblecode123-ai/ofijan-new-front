"use client";

import { ChevronRight, CircleDot, ListTree } from "lucide-react";
import type { BlueprintOutcome } from "../../lib/apiTypes";

interface BlueprintTopicProps {
  outcome: BlueprintOutcome;
  /** Index within the chapter for numbering. */
  index?: number;
  /** Whether the topic has subtopics to reveal. */
  collapsible?: boolean;
}

export function topicDisplayName(outcome: BlueprintOutcome): string {
  const topic = outcome.topic;
  return String(topic?.name || topic?.topic_name || "Untitled topic");
}

export function subtopicDisplayNames(outcome: BlueprintOutcome): string[] {
  const subtopic = outcome.subtopic;
  if (!subtopic) return [];
  return [String(subtopic.name || subtopic.title || "")]
    .filter(Boolean)
    .flatMap((s) => s.split("|").map((part) => part.trim()));
}

export default function BlueprintTopic({
  outcome,
  index,
  collapsible = false,
}: BlueprintTopicProps) {
  const subtopics = subtopicDisplayNames(outcome);
  const share = Number(outcome.outcome_share_percentage || 0);
  const objective = outcome.objective_statement?.trim();

  return (
    <li className="group/topic relative flex gap-3 rounded-xl px-3 py-2.5 bg-white border border-gray-100 hover:border-[#594fb6]/30 hover:bg-[#594fb6]/[0.03] transition-all print:border print:bg-white">
      {/* Connector + bullet */}
      <div className="relative flex flex-col items-center shrink-0">
        <CircleDot className="w-3.5 h-3.5 text-[#594fb6] mt-0.5 group-hover/topic:scale-110 transition-transform" />
        {index !== undefined && (
          <span className="mt-1 text-[10px] font-mono text-gray-300 tabular-nums">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h5 className="text-sm font-semibold text-gray-800">{topicDisplayName(outcome)}</h5>
          {share > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#594fb6]/10 text-[#594fb6] text-[10px] font-bold tabular-nums">
              {share}%
            </span>
          )}
        </div>

        {/* Share bar */}
        {share > 0 && (
          <div className="mt-1.5 w-full max-w-[200px]">
            <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#594fb6] to-[#7b6fd8] rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, share)}%` }}
              />
            </div>
          </div>
        )}

        {subtopics.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {subtopics.map((s, i) => (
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

        {collapsible && objective && (
          <details className="mt-1.5 group/details">
            <summary className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-gray-400 hover:text-[#594fb6] transition-colors list-none">
              <ChevronRight className="w-3 h-3 transition-transform group-open/details:rotate-90" />
              Learning objective
            </summary>
            <p className="mt-1 text-xs text-gray-600 leading-relaxed bg-gray-50 rounded-lg px-2.5 py-1.5">{objective}</p>
          </details>
        )}
      </div>
    </li>
  );
}
