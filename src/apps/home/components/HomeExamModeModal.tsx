"use client";

import {
  BookOpen as StudyIcon,
  FileCheck as TestIcon,
  Gamepad2 as GameIcon,
  X,
} from "lucide-react";
import type { HomeExam } from "../lib/homeTypes";
import { trackExamAttempt } from "@shared/lib/trackExamAttempt";

export default function HomeExamModeModal({
  exam,
  onClose,
}: {
  exam: HomeExam;
  onClose: () => void;
}) {
  const go = (mode: "study" | "test" | "game") => {
    // Count this as an attempt so the homepage Featured Exams reflect real usage.
    trackExamAttempt(exam.id);
    window.location.href = `/exam/${exam.id}?mode=${mode}`;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">Choose Study Mode</h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="mb-6">
          <h4 className="font-semibold text-gray-900 mb-2">{exam.name}</h4>
          <p className="text-sm text-gray-600">
            {(exam.totalQuestions ?? 0) > 0 ? `${exam.totalQuestions ?? 0} Questions` : 'General'} •{' '}
            {(exam.duration ?? 0) > 0 ? `${exam.duration ?? 0} minutes` : '—'}
          </p>
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => go("study")}
            className="w-full p-4 bg-blue-50 text-blue-700 rounded-xl hover:bg-blue-100 text-left flex items-center gap-3"
          >
            <StudyIcon className="w-5 h-5" />
            <div>
              <div className="font-semibold">Study Mode</div>
              <div className="text-sm opacity-80">Learn with immediate feedback</div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => go("test")}
            className="w-full p-4 bg-green-50 text-green-700 rounded-xl hover:bg-green-100 text-left flex items-center gap-3"
          >
            <TestIcon className="w-5 h-5" />
            <div>
              <div className="font-semibold">Test Mode</div>
              <div className="text-sm opacity-80">Exam simulation with timer</div>
            </div>
          </button>
          {exam.hasGamingMode && (
            <button
              type="button"
              onClick={() => go("game")}
              className="w-full p-4 bg-purple-50 text-purple-700 rounded-xl hover:bg-purple-100 text-left flex items-center gap-3"
            >
              <GameIcon className="w-5 h-5" />
              <div>
                <div className="font-semibold">Gaming Mode</div>
                <div className="text-sm opacity-80">Gamified learning experience</div>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
