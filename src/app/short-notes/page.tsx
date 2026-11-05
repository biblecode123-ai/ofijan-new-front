"use client";

import React, { Suspense } from "react";
import HierarchicalShortNotesWorkspace from "@features/short-notes/components/HierarchicalShortNotesWorkspace";

function ShortNotesLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#fbfafd] flex items-center justify-center p-8">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-3 border-purple-200 border-t-[#594fb6] rounded-full animate-spin" />
        <p className="text-xs font-medium text-gray-500">Loading curriculum notes...</p>
      </div>
    </div>
  );
}

export default function ShortNotesPage() {
  return (
    <Suspense fallback={<ShortNotesLoadingFallback />}>
      <HierarchicalShortNotesWorkspace />
    </Suspense>
  );
}
