import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@shared/lib/seo";
import StudyPlanClient from "./StudyPlanClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Ethiopian Exit Exam and NGAT Study Planner",
  description:
    "Plan your Ethiopian university Exit Exam or NGAT preparation with a daily study schedule, focused revision and regular practice on Ofijan.",
  path: "/study-plan",
});

export default function Page() {
  return (
    <>
      <StudyPlanClient />
      <section aria-labelledby="study-plan-guide" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 id="study-plan-guide" className="text-xl font-bold text-gray-900">
            Build a practical study plan for your Exit Exam or NGAT
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-700">
            A useful study plan turns a large syllabus into manageable daily tasks. Start by identifying the
            examination you are preparing for, the time you have available and the subjects or reasoning areas
            that need the most attention. Set realistic study sessions and leave time to review mistakes.
          </p>
          <h3 className="mt-6 text-base font-semibold text-gray-900">A simple weekly preparation routine</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
            <li>Map your subjects and topics against the relevant exam requirements or department blueprint.</li>
            <li>Schedule focused revision sessions for the topics you find most challenging.</li>
            <li>Practise questions regularly and use timed tests to develop exam-time discipline.</li>
            <li>Review incorrect answers, record weak areas and adjust the next week&apos;s plan.</li>
            <li>Keep a realistic rest schedule so your routine is consistent and sustainable.</li>
          </ol>
          <h3 className="mt-6 text-base font-semibold text-gray-900">Useful Ofijan preparation resources</h3>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            Plan your revision around the <Link href="/exams/exit-exam" className="font-semibold text-purple-700 underline">Exit Exam practice questions</Link>
            {" "}or <Link href="/exams/gat" className="font-semibold text-purple-700 underline">NGAT (GAT) reasoning practice</Link>.
            {" "}Exit Exam candidates can also consult the <Link href="/blueprint" className="font-semibold text-purple-700 underline">department blueprint directory</Link>
            {" "}to organise course coverage. Use the resources to practise and review, while following the latest
            official examination instructions for your session.
          </p>
        </div>
      </section>
    </>
  );
}
