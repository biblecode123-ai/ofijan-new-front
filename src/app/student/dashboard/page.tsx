import { redirect } from "next/navigation";

// The index page is the single dashboard for all users (guest, logged-in,
// premium). This legacy route redirects there so old links still work.
export default function StudentDashboardRedirect() {
  redirect("/");
}
