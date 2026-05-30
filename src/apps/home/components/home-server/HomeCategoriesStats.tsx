import Link from "next/link";
import type { HomeCategory } from "../../lib/homeTypes";
import { categoryToExamSlug } from "../../lib/categoryPaths";
import CategoryIcon from "../CategoryIcon";

export default function HomeCategoriesStats({ categories }: { categories: HomeCategory[] }) {
  if (categories.length === 0) return null;

  return (
    <div className="mb-20">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">
          Exam Categories
        </h2>
        <p className="text-gray-600 mt-1 text-lg font-medium">
          Browse all exam categories with statistics
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((cat) => {
          const slug = categoryToExamSlug(cat.name, cat.slug);
          return (
            <Link
              key={String(cat.id)}
              href={`/exams/${slug}`}
              className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6]"
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                  <CategoryIcon iconKey={cat.iconKey} className="w-7 h-7 text-[#594fb6]" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-gray-900 group-hover:text-[#594fb6] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{cat.description}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-gray-100">
                <div className="text-center">
                  <div className="text-lg font-bold text-[#594fb6]">{cat.exam_count}</div>
                  <div className="text-xs text-gray-500">Exams</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-[#594fb6]">{cat.total_questions || 0}</div>
                  <div className="text-xs text-gray-500">Questions</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-[#594fb6]">{cat.attempt_count || 0}</div>
                  <div className="text-xs text-gray-500">Attempts</div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
