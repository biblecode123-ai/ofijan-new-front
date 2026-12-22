import { permanentRedirect } from "next/navigation";

/**
 * Legacy model-exam URLs now point to the current Exit Exam practice hub,
 * which contains the published past and model exams by department.
 */
export default function LegacyModelExam() {
  permanentRedirect("/exams/exit-exam");
}
