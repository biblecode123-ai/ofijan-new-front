"use client";

import Link from "next/link";
import { BookOpen, History, MapPin } from "lucide-react";
import type { ReviewNote, ReviewPlace } from "@shared/lib/apiTypes";

/**
 * Where a reviewed question sits in the curriculum, which version was
 * answered, and the published short notes to read next.
 *
 * A question can be filed under several topics. The main one is shown as
 * "Topic"; any others as "Also covers", so two places never read as two
 * different answers.
 */
export default function ReviewQuestionContext({
  places,
  notes,
  versionChanged,
  compact = false,
}: {
  places?: ReviewPlace[] | null;
  notes?: ReviewNote[] | null;
  versionChanged?: boolean;
  compact?: boolean;
}) {
  const list = places ?? [];
  const main = list.find((p) => p.role === "primary") ?? list[0];
  const others = list.filter((p) => p !== main);
  const related = notes ?? [];

  if (!main && !related.length && !versionChanged) return null;

  return (
    <div className={`space-y-2 ${compact ? "mt-3" : "mt-4"}`}>
      {versionChanged && (
        <p className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
          <History className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          This question has been edited since your attempt. You are seeing it exactly as you answered it.
        </p>
      )}

      {main && (
        <div className="text-xs text-gray-600 space-y-0.5">
          <p className="flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 mt-0.5 text-gray-400 flex-shrink-0" />
            <span>
              <span className="font-semibold text-gray-700">Topic: </span>
              {main.label}
            </span>
          </p>
          {others.length > 0 && (
            <p className="pl-5">
              <span className="font-semibold text-gray-700">Also covers: </span>
              {others.map((p) => p.label).join("; ")}
            </p>
          )}
        </div>
      )}

      {related.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-700">
            <BookOpen className="w-3.5 h-3.5 text-primary" /> Read:
          </span>
          {related.map((n) => (
            <Link
              key={n.id}
              href={`/short-notes/${n.id}`}
              className="text-xs font-semibold text-primary bg-primary/5 border border-primary/15 rounded-full px-2.5 py-1 hover:bg-primary/10 transition-colors"
            >
              {n.title}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
