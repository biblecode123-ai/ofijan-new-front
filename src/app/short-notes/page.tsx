import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import ShortNotesClient from "./ShortNotesClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Short Notes for Exit Exam Revision",
  description: "Revision short notes for Ethiopian exit exam courses, organised by course, chapter and topic.",
  path: "/short-notes",
});

/**
 * The heading and intro render on the server; the notes workspace (which
 * reads the URL and the student's department) loads in the browser.
 */
export default function Page() {
  return (
    <>
      <header className="border-b border-purple-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
            Short notes for exit exam revision
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Concise, revision-ready notes for your department&apos;s courses, organised by course, chapter, topic and
            subtopic.
          </p>
        </div>
      </header>
      <ShortNotesClient />
    </>
  );
}
