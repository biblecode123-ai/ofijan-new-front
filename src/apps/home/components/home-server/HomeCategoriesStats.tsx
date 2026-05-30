"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HomeCategory } from "../../lib/homeTypes";
import { categoryToExamSlug } from "../../lib/categoryPaths";
import CategoryIcon from "../CategoryIcon";

const CATS_PER_PAGE = 9;

export default function HomeCategoriesStats({ categories }: { categories: HomeCategory[] }) {
  const [page, setPage] = useState(1);

  if (categories.length === 0) return null;

  const totalPages = Math.ceil(categories.length / CATS_PER_PAGE);
  const paginated = categories.slice((page - 1) * CATS_PER_PAGE, page * CATS_PER_PAGE);

  return (
    <div className="mb-20">
      <div className="mb-10">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Exam Categories</h2>
        <p className="text-gray-500">Browse all exam categories with statistics</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {paginated.map((cat) => {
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
