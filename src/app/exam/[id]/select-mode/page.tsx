"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import ExamModeSelection from '@/apps/exams/pages/ExamModeSelection';

/**
 * Public mode selection (logged-out flow). Backend-driven when the student
 * API resolves; the backend re-validates the chosen mode on attempt start.
 */
export default function PublicSelectModePage() {
  const params = useParams();
  const examId = params.id as string;

  return <ExamModeSelection examId={examId} variant="public" />;
}
