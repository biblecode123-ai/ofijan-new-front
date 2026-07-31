"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Building2 } from "lucide-react";
import type { HomeDepartment } from "../../lib/homeTypes";

const DEPTS_PER_PAGE = 12;

export default function HomeDepartmentsGrid({ departments }: { departments: HomeDepartment[] }) {
  // Sort departments by exam count (assuming there is an exam count property, or similar metric) 
  // and take top 10. Adjust sorting logic based on actual data structure.
  const topDepartments = [...departments]
    .sort((a, b) => (b.exams?.length || 0) - (a.exams?.length || 0))
    .slice(0, 10);

  if (topDepartments.length === 0) return null;

  return (
    <div className="mb-16">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Top Departments</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {topDepartments.map((dept) => (
          <Link
            key={String(dept.id)}
            href={`/exams/department/${dept.id}`}
            className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[#594fb6]/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="relative z-10">
              <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Building2 className="w-7 h-7 text-[#594fb6]" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-[#594fb6] transition-colors">
                {dept.name}
              </h3>
              {dept.college?.name && <p className="text-sm text-gray-500 mb-3">{dept.college.name}</p>}
              <div className="flex items-center justify-end pt-4 border-t border-gray-100">
                <span className="text-[#594fb6] text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                  Browse <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
