import { redirect } from "next/navigation";

/**
 * Grade 8 is an admin-only category and is no longer offered to students —
 * redirect to the exams hub.
 */
export default function Grade8ExamsPage() {
  redirect("/exams");
}
