import { Suspense } from "react";
import StudentProfile from "@apps/exams/pages/student/StudentProfile";
import StudentLayout from "@shared/components/StudentLayout";

// Suspense boundary required because StudentProfile reads query params
// (?focus=academic deep link from the profile-setup banner).
export default function StudentProfilePage() {
  return (
    <StudentLayout>
      <Suspense fallback={null}>
        <StudentProfile />
      </Suspense>
    </StudentLayout>
  );
}
