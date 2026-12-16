import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { Suspense } from "react";
import Loader from "@shared/components/Loader";
import ExamsCategoriesPage from "@apps/exams/pages/ExamsCategoriesPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Exit Exam and NGAT Practice Exams",
  description: "Practise Ethiopian university exit exam questions by department and NGAT (Graduate Admission Test) questions, with answers, explanations and timed mock tests on Ofijan.",
  path: "/exams",
});

export default function Exams() {
  return (
    <Suspense fallback={<Loader />}>
      <ExamsCategoriesPage />
    </Suspense>
  );
}
