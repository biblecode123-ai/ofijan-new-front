"use client";

import StudentLayout from "@shared/components/StudentLayout";
import StudyPlanWizard from "../components/StudyPlanWizard";

export default function StudyPlanCreatePage() {
  return (
    <StudentLayout>
      <div className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-6 lg:px-8">
        <StudyPlanWizard />
      </div>
    </StudentLayout>
  );
}
