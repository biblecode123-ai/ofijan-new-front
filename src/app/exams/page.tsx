import { Suspense } from "react";
import ExamsCategoriesPage from "@apps/exams/pages/ExamsCategoriesPage";

export default function Exams() {
  return (
    <Suspense fallback={<div>Loading Exam Categories...</div>}>
      <ExamsCategoriesPage />
    </Suspense>
  );
}
