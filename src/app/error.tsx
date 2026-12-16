"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Error is logged to console by Next.js
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl" aria-hidden="true">⚠️</span>
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Something went wrong</h1>
        <p className="text-gray-500 text-sm mb-6">
          An unexpected error occurred. Please try again. If it keeps happening,
          let us know what you were doing.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-6 py-2.5 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl transition-colors"
          >
            Try again
          </button>
          <Link
            href="/"
            className="px-6 py-2.5 border border-gray-300 hover:border-[#594fb6] text-gray-800 font-bold rounded-xl transition-colors"
          >
            Home page
          </Link>
          <Link href="/contact" className="px-2 py-2.5 text-[#594fb6] font-semibold underline">
            Contact support
          </Link>
        </div>
      </div>
    </div>
  );
}
