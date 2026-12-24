import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@shared/lib/seo";
import ShortNotesClient from "./ShortNotesClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Exit Exam Short Notes by Course and Topic",
  description:
    "Revise Ethiopian university exit exam subjects with short notes organised by department, course, chapter, topic and subtopic on Ofijan.",
  path: "/short-notes",
  noIndex: true,
});

export default function Page() {
  return (
    <>
      <header className="border-b border-purple-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
            Short notes for exit exam revision
          </h1>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-gray-600">
            Find concise revision material for your department&apos;s courses. The curriculum workspace organises
            notes by course, chapter, topic and subtopic so you can move from a broad subject to the exact area
            you need to review.
          </p>
        </div>
      </header>
      <ShortNotesClient />

      <section aria-labelledby="using-short-notes" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 id="using-short-notes" className="text-xl font-bold text-gray-900">
            How to use short notes for exit exam preparation
          </h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
            <li>Select your department and open the course you want to revise.</li>
            <li>Move through its chapters and topics to locate the relevant subtopic notes.</li>
            <li>Review the key ideas, then test your understanding with related practice questions where available.</li>
            <li>Return to topics you find difficult and use a timed exam to check whether you can apply what you studied.</li>
          </ol>
          <h3 className="mt-6 text-base font-semibold text-gray-900">Combine revision notes with exam practice</h3>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            Short notes are a revision aid, not a replacement for your course materials or the latest guidance from
            your university. Use them to organise your review, then practise questions to identify gaps in your
            understanding. You can find department-based <Link href="/exams/exit-exam" className="font-semibold text-purple-700 underline">Exit Exam questions and model exams</Link>
            {" "}and review the <Link href="/blueprint" className="font-semibold text-purple-700 underline">department exam blueprints</Link>
            {" "}to plan your preparation. Read the <Link href="/guides/ethiopian-exit-exam-study-plan" className="font-semibold text-purple-700 underline">Exit Exam study-planning guide</Link>
            {" "}to connect course revision with regular question practice.
          </p>
        </div>
      </section>
    </>
  );
}
