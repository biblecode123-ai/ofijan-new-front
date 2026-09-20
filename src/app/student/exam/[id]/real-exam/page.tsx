"use client";

import { useParams } from "next/navigation";
import StudentLayout from "@shared/components/StudentLayout";
import RealExamApp from "@shared/components/RealExamApp";

/**
 * /student/exam/[id]/real-exam
 *
 * Server-authoritative Real Exam environment. Password gate → fullscreen →
 * anti-cheat monitoring → server timer → submission → results.
 *
 * Security note: this page renders the exam UI only. All authorization,
 * timing, question access, answer validation, and grading happen server-side
 * via the RealExamAttemptController endpoints.
 */
export default function RealExamPage() {
  const params = useParams();
  const examId = params.id as string;

  return (
    <StudentLayout>
      <RealExamApp examId={examId} />
    </StudentLayout>
  );
}
