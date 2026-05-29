import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { HomeCategory } from "../../lib/homeTypes";
import { categoryToExamSlug } from "../../lib/categoryPaths";
import CategoryIcon from "../CategoryIcon";

export default function HomePopularCategories({ categories }: { categories: HomeCategory[] }) {
  const popular = categories
    .filter((cat) => Number(cat.attempt_count || cat.exam_count) > 0)
    .sort(
      (a, b) =>
        Number(b.attempt_count || b.exam_count) - Number(a.attempt_count || a.exam_count),
    )
    .slice(0, 3);

  if (popular.length === 0) return null;

  return (
    <div className="mb-20">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">
          Popular Exam Categories
        </h2>
        <p className="text-gray-600 mt-1 text-lg font-medium">
          Most attempted exam categories by our students
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {popular.map((cat) => {
          const slug = categoryToExamSlug(cat.name, cat.slug);
          return (
            <Link
              key={String(cat.id)}
              href={`/exams/${slug}`}
              className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] text-center"
            >
              <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <CategoryIcon iconKey={cat.iconKey} className="w-7 h-7 text-[#594fb6]" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-[#594fb6] transition-colors">
                {cat.name}
              </h3>
              <div className="flex items-center justify-center gap-3 text-sm text-gray-500">
                <span>
                  {cat.attempt_count || cat.exam_count}{" "}
                  {cat.attempt_count ? "attempts" : "exams"}
                </span>
                {cat.total_questions > 0 && (
                  <>
                    <span className="w-1 h-1 bg-gray-300 rounded-full" />
                    <span>{cat.total_questions} questions</span>
                  </>
                )}
              </div>
            </Link>
          );
        })}
      </div>
      <div className="text-center mt-8">
        <Link
          href="/exams"
          className="inline-flex items-center gap-2 text-[#594fb6] font-bold hover:underline text-lg"
        >
          View All Categories <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
