import { Suspense } from "react";
import StudentProfile from "@apps/exams/pages/student/StudentProfile";

// Suspense boundary required because StudentProfile reads query params
// (?focus=academic deep link from the profile-setup banner).
export default function StudentProfilePage() {
  return (
    <Suspense fallback={null}>
      <StudentProfile />
    </Suspense>
  );
}
