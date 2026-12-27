import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/SEO/JsonLd";
import { buildPageMetadata, faqJsonLd } from "@shared/lib/seo";
import StudyPlanClient from "./StudyPlanClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Ethiopian Exit Exam Study Planner",
  description:
    "Build a practical daily schedule for your Ethiopian university Exit Exam. Set your exam date and weekly availability, organise department study sessions and track completed tasks on Ofijan.",
  path: "/study-plan",
});

const studyPlanFaqs = [
  {
    question: "What do I need to create an Exit Exam study plan?",
    answer:
      "Choose your university department, set your target exam date if known, and select the days and time windows when you can study. The planner uses these details to organise your study sessions.",
  },
  {
    question: "Does the current Ofijan study planner support NGAT or GAT plans?",
    answer:
      "The current study planner is designed for university Exit Exam preparation. NGAT and GAT practice is available separately through Ofijan's NGAT/GAT exam section.",
  },
  {
    question: "What if my department does not have a published blueprint?",
    answer:
      "Blueprint coverage varies by department. Use the department courses and available practice exams to organise revision, and check the latest official examination instructions for your session.",
  },
];

export default function Page() {
  return (
    <>
      <StudyPlanClient />
      <JsonLd data={faqJsonLd(studyPlanFaqs)} />
      <section aria-labelledby="study-plan-guide" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <article className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 id="study-plan-guide" className="text-xl font-bold text-gray-900">
            Build a practical study plan for your university Exit Exam
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-700">
            Preparing for an Ethiopian university Exit Exam means covering a large department syllabus while
            keeping time for question practice and review. A study plan breaks that work into manageable sessions.
            Start with your department, choose a target date if you know it, and set the days and time windows
            you can realistically study each week.
          </p>

          <h3 className="mt-6 text-base font-semibold text-gray-900">How the Ofijan study planner works</h3>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            Create a plan around your department and weekly availability. Ofijan organises study tasks into a
            schedule that you can follow, then lets you mark sessions complete or skipped and review your progress.
            Use the schedule as a guide: if your classes, work or exam date change, revisit the plan and adjust
            your available study time.
          </p>

          <h3 className="mt-6 text-base font-semibold text-gray-900">A simple weekly preparation routine</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
            <li>Map your department subjects and topics against the published Exit Exam blueprint where one is available.</li>
            <li>Schedule focused revision sessions for courses and topics that need the most attention.</li>
            <li>Practise department questions regularly and use timed tests to build exam-time discipline.</li>
            <li>Review incorrect answers, record weak areas and use them to guide your next study sessions.</li>
            <li>Keep realistic breaks and rest periods so the routine is sustainable until exam day.</li>
          </ol>

          <h3 className="mt-6 text-base font-semibold text-gray-900">Use reliable department resources</h3>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            Start with Ofijan&apos;s <Link href="/exams/exit-exam" className="font-semibold text-purple-700 underline">Exit Exam practice questions</Link>
            {" "}and consult the <Link href="/blueprint" className="font-semibold text-purple-700 underline">department blueprint directory</Link>
            {" "}when a blueprint is published for your department. Blueprint coverage and available practice material
            can differ between departments, so confirm important requirements against the latest official
            examination instructions for your session.
          </p>

          <h3 className="mt-6 text-base font-semibold text-gray-900">Frequently asked questions</h3>
          <div className="mt-3 space-y-4">
            {studyPlanFaqs.map((faq) => (
              <div key={faq.question}>
                <h4 className="text-sm font-semibold text-gray-900">{faq.question}</h4>
                <p className="mt-1 text-sm leading-relaxed text-gray-700">{faq.answer}</p>
              </div>
            ))}
          </div>

          <p className="mt-6 text-sm leading-relaxed text-gray-700">
            The planner is currently focused on university Exit Exam preparation. For separate aptitude practice,
            visit the <Link href="/exams/gat" className="font-semibold text-purple-700 underline">NGAT/GAT exam section</Link>.
          </p>
        </article>
      </section>
    </>
  );
}
