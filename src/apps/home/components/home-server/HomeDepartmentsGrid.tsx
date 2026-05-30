"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Building2 } from "lucide-react";
import type { HomeDepartment } from "../../lib/homeTypes";

const DEPTS_PER_PAGE = 12;

export default function HomeDepartmentsGrid({ departments }: { departments: HomeDepartment[] }) {
  const [page, setPage] = useState(1);

  if (departments.length === 0) return null;

  const totalPages = Math.ceil(departments.length / DEPTS_PER_PAGE);
  const paginated = departments.slice((page - 1) * DEPTS_PER_PAGE, page * DEPTS_PER_PAGE);

  return (
    <div className="mb-16">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Departments</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {paginated.map((dept) => (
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
              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-[#594fb6]">{dept.exams_count}</span>
                  <span className="text-gray-500 text-sm">
                    Exam{dept.exams_count !== 1 ? "s" : ""}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#594fb6]" />
              </div>
            </div>
          </Link>
        ))}
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`w-9 h-9 rounded-lg border text-sm font-medium transition-all ${
                p === page
                  ? "bg-[#594fb6] text-white border-[#594fb6]"
                  : "border-gray-200 text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6]"
              }`}
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
