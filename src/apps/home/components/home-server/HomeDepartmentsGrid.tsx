import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";
import type { HomeDepartment } from "../../lib/homeTypes";

export default function HomeDepartmentsGrid({ departments, limit = 8 }: { departments: HomeDepartment[]; limit?: number }) {
  if (departments.length === 0) return null;

  const shown = departments.slice(0, limit);

  return (
    <div className="mb-16">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {shown.map((dept) => (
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
                <ArrowRight className="w-4 h-4 text-[#594fb6]" />
              </div>
            </div>
          </Link>
        ))}
      </div>
      {departments.length > limit && (
        <div className="text-center mt-8">
          <Link
            href="/departments"
            className="inline-flex items-center gap-2 text-[#594fb6] font-bold hover:underline text-lg"
          >
            View All Departments ({departments.length}) <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
