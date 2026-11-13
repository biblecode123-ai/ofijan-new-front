"use client";

import { useParams } from "next/navigation";
import dynamic from "next/dynamic";

// Lazy-load the heavy ExamModeHandler (~300KB with framer-motion)
const ExamModeHandler = dynamic(() => import("@apps/exams/pages/ExamModeHandler"), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="text-white text-center">
        <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4" />
        <p className="text-lg">Loading exam...</p>
      </div>
    </div>
  ),
});

export default function ExamModePage() {
  const params = useParams();
  const id = params?.id as string;
  const mode = params?.mode as string;
  return <ExamModeHandler examId={id} mode={mode} />;
}
