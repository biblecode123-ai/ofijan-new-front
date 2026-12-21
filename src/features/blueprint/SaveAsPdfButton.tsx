"use client";

import { FileDown } from "lucide-react";

/**
 * Opens the browser's print dialog, where "Save as PDF" is the default on
 * phones and desktops. The blueprint page has print styles, and the site
 * navbar, footer and ads are hidden when printing, so the PDF is just the
 * blueprint.
 */
export default function SaveAsPdfButton({ label = "Save as PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#463c9b] shadow-sm transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 print:hidden"
    >
      <FileDown className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
}
