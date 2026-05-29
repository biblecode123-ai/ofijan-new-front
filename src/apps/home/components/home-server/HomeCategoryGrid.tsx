import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { HomeCategory } from "../../lib/homeTypes";
import { categoryNameToPath } from "../../lib/categoryPaths";
import CategoryIcon from "../CategoryIcon";

export default function HomeCategoryGrid({ categories }: { categories: HomeCategory[] }) {
  return (
    <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6 md:gap-8 lg:gap-10 mb-12 sm:mb-16 md:mb-20">
      {categories.map((category) => (
        <Link
          key={String(category.id)}
          href={categoryNameToPath(category.name)}
          className="group bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all border border-gray-200 hover:border-[#594fb6] hover:scale-[1.02] duration-300 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#594fb6]/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="relative z-10">
            <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-lg">
              <CategoryIcon iconKey={category.iconKey} className="w-8 h-8 text-[#594fb6]" />
            </div>
            <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-3 group-hover:text-[#594fb6] transition-colors">
              {category.name}
            </h3>
            <p className="text-gray-600 text-sm sm:text-base mb-6 leading-relaxed line-clamp-2">
              {category.description}
            </p>
            <div className="flex items-center justify-between mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-[#594fb6]">{category.exam_count}</div>
                <div className="text-xs text-gray-500 uppercase tracking-wide">Exams Available</div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <span className="text-sm text-gray-500">
                {category.avg_duration ? `Avg: ${category.avg_duration} min` : "Various durations"}
              </span>
              <div className="flex items-center gap-2 text-[#594fb6] group-hover:translate-x-2 transition-transform">
                <span className="text-sm font-semibold">Start Practice</span>
                <div className="w-6 h-6 bg-[#594fb6] rounded-full flex items-center justify-center">
                  <ArrowLeft className="w-3 h-3 rotate-180 text-white" />
                </div>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
