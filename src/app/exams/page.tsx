import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { Suspense } from "react";
import Loader from "@shared/components/Loader";
import ExamsCategoriesPage from "@apps/exams/pages/ExamsCategoriesPage";

export const metadata: Metadata = buildPageMetadata({
  title: "All Exams: Exit Exam, GAT, Grade 12 and More",
  description: "Browse every exam on Ofijan: university exit exams by department, GAT, Grade 12 natural and social science, job exams and freshman courses, with answers and mock tests.",
  path: "/exams",
});

export default function Exams() {
  return (
    <Suspense fallback={<Loader />}>
      <ExamsCategoriesPage />
    </Suspense>
  );
}
