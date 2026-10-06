"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import ExamModeSelection from '@/apps/exams/pages/ExamModeSelection';

/**
 * Student mode selection (logged-in flow). Fetches the backend's per-exam
 * allowed-modes list and renders only modes the backend will accept.
 */
export default function StudentSelectModePage() {
  const params = useParams();
  const examId = params.id as string;

  return <ExamModeSelection examId={examId} variant="student" />;
}
