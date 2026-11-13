import { redirect } from "next/navigation";

/**
 * COC is an admin-only category and is no longer offered to students —
 * redirect to the exams hub.
 */
export default function CocExamsPage() {
  redirect("/exams");
}
