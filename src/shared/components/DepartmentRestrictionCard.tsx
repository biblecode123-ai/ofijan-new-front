"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";

interface DepartmentRestrictionCardProps {
  studentDepartmentName?: string;
  examDepartmentName?: string;
  onReturn?: () => void;
  returnUrl?: string;
}

export default function DepartmentRestrictionCard({
  studentDepartmentName,
  examDepartmentName,
  onReturn,
  returnUrl = "/student/exam",
}: DepartmentRestrictionCardProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-white/95 backdrop-blur-sm rounded-3xl border border-purple-100 shadow-xl max-w-lg mx-auto text-center">
      <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mb-6 border border-amber-200">
        <AlertTriangle className="w-10 h-10 text-amber-500" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-3">
        Department Access Restricted
      </h2>
      <p className="text-base font-medium text-gray-800 mb-3">
        This is not your department&apos;s exam. You can only access exams assigned to your department.
      </p>
      {examDepartmentName && studentDepartmentName ? (
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          This examination is designated for <strong>{examDepartmentName}</strong>, but your registered department is <strong>{studentDepartmentName}</strong>.
        </p>
      ) : (
        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
          Please select an examination assigned to your department to proceed.
        </p>
      )}
      <div className="flex flex-col gap-3 w-full">
        {onReturn ? (
          <button
            onClick={onReturn}
            className="w-full py-3.5 px-6 rounded-2xl bg-[#594fb6] hover:bg-[#463c9b] text-white font-bold flex items-center justify-center gap-2 shadow-lg transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
            Return to Exam List
          </button>
        ) : (
          <Link
            href={returnUrl}
            className="w-full py-3.5 px-6 rounded-2xl bg-[#594fb6] hover:bg-[#463c9b] text-white font-bold flex items-center justify-center gap-2 shadow-lg transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
            Return to Exam List
          </Link>
        )}
      </div>
    </div>
  );
}
