import { redirect } from "next/navigation";

/**
 * Grade 6 is an admin-only category and is no longer offered to students —
 * redirect to the exams hub.
 */
export default function Grade6ExamsPage() {
  redirect("/exams");
}
