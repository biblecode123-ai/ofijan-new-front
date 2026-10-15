"use client";

import StudentLayout from "@shared/components/StudentLayout";
import StudyPlanProgress from "../components/StudyPlanProgress";

export default function StudyPlanProgressPage() {
  return (
    <StudentLayout>
      <div className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-6 lg:px-8">
        <StudyPlanProgress />
      </div>
    </StudentLayout>
  );
}
