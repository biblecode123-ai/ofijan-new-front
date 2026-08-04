"use client";

import { Building2, BookOpen, ChevronRight, Loader2 } from "lucide-react";
import { useDepartments } from "@features/blueprint/hooks";

interface DepartmentSelectorProps {
  selectedId: number | string | null;
  onSelect: (dept: { id: number | string; name: string; college?: string | null }) => void;
}

export default function DepartmentSelector({ selectedId, onSelect }: DepartmentSelectorProps) {
  const { departments, isLoading, error } = useDepartments();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-gray-100 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-gray-100 rounded" />
                <div className="h-3 w-1/2 bg-gray-100 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
        <p className="text-sm text-red-700">Failed to load departments.</p>
      </div>
    );
  }

  if (departments.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
        <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-600 font-medium">No departments available.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
      {departments.map((dept: any) => {
        const isSelected = selectedId != null && String(dept.id) === String(selectedId);
        return (
          <button
            key={dept.id}
            onClick={() => onSelect({ id: dept.id, name: dept.name, college: dept.college?.name || null })}
            className={`group bg-white border rounded-xl p-4 text-left transition-all hover:-translate-y-0.5 ${
              isSelected
                ? "border-[#594fb6] shadow-md ring-1 ring-[#594fb6]/20"
                : "border-gray-200 hover:border-[#594fb6]/40 hover:shadow-lg"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 ${
                isSelected ? "bg-[#594fb6] text-white" : "bg-gradient-to-br from-[#594fb6]/10 to-[#7b6fd8]/20 text-[#594fb6]"
              }`}>
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-gray-900 leading-snug group-hover:text-[#594fb6] transition-colors line-clamp-2">
                  {dept.name}
                </h3>
                {dept.college?.name && (
                  <p className="text-[10px] font-semibold text-gray-400 mt-0.5 truncate">
                    {dept.college.name}
                  </p>
                )}
              </div>
              <ChevronRight className={`w-4 h-4 shrink-0 transition-colors ${isSelected ? "text-[#594fb6]" : "text-gray-300 group-hover:text-[#594fb6]"}`} />
            </div>
          </button>
        );
      })}
    </div>
  );
}
