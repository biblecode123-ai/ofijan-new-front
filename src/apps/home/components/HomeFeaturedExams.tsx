"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, FileCheck as TestIcon } from "lucide-react";
import type { HomeExam } from "../lib/homeTypes";
import HomeExamModeModal from "./HomeExamModeModal";

export default function HomeFeaturedExams({ featured }: { featured: HomeExam[] }) {
  const [selectedExam, setSelectedExam] = useState<HomeExam | null>(null);

  return (
    <>
      <div className="mb-20">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-extrabold text-gray-900 mb-4 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">
            Featured Exams
          </h2>
          <p className="text-gray-600 text-xl font-medium">
            Most attempted and recommended for your level
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {featured.map((exam) => (
            <button
              key={exam.id}
              type="button"
              onClick={() => setSelectedExam(exam)}
              className="group bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all text-left border border-gray-100 hover:border-[#594fb6] relative overflow-hidden"
            >
              <div className="relative z-10">
                <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-6">
                  <TestIcon className="w-7 h-7 text-[#594fb6]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-[#594fb6] transition-colors">
                  {exam.name}
                </h3>
                <div className="flex flex-wrap gap-2 text-sm mb-4">
                  <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-medium">
                    {(exam.totalQuestions ?? 0) > 0 ? `${exam.totalQuestions ?? 0} Questions` : 'General'}
                  </span>
                  <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium">
                    {(exam.duration ?? 0) > 0 ? `${exam.duration ?? 0} min` : '—'}
                  </span>
                </div>
                <span className="text-[#594fb6] font-bold">Practice Now →</span>
              </div>
            </button>
          ))}
        </div>
        <div className="text-center mt-8">
          <Link
            href="/exams"
            className="inline-flex items-center gap-2 bg-[#594fb6] text-white px-8 py-4 rounded-2xl font-bold hover:bg-[#4a409d] transition-colors shadow-lg"
          >
            View All Exams <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </div>
      {selectedExam && (
        <HomeExamModeModal exam={selectedExam} onClose={() => setSelectedExam(null)} />
      )}
    </>
  );
}
