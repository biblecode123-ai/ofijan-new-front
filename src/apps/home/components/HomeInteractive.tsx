"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BookOpen, Building2 } from "lucide-react";
import SearchBar from "@shared/components/SearchBar";
import StatsSection from "./StatsSection";
import { filterCategoriesForDisplay } from "../lib/normalizeHomeData";
import type { HomepageViewModel } from "../lib/homeTypes";

interface HomeInteractiveProps {
  data: HomepageViewModel;
  categoriesView: ReactNode;
  departmentsView: ReactNode;
  modeCards: ReactNode;
  featuredExams: ReactNode;
  popularCategories: ReactNode;
}

export default function HomeInteractive({
  data,
  categoriesView,
  departmentsView,
  modeCards,
  featuredExams,
  popularCategories,
}: HomeInteractiveProps) {
  const [activeTab, setActiveTab] = useState<"categories" | "departments">("categories");
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem("user") || "{}");
      setIsPremium(
        Boolean(
          u.is_premium ||
            u.premium_expires_at ||
            u.subscription?.status === "active" ||
            u.has_premium_access,
        ),
      );
    } catch {
      /* guest */
    }
  }, []);

  const categories = useMemo(
    () => filterCategoriesForDisplay(data.categories, isPremium),
    [data.categories, isPremium],
  );

  const stats = {
    examCount: data.exams.length,
    categoryCount: categories.length,
    questionCount: data.exams.reduce((s, e) => s + e.totalQuestions, 0),
  };

  return (
    <>
      <div className="text-center mb-8 sm:mb-12 md:mb-16 lg:mb-20">
        <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-gray-900 mb-6 sm:mb-8 bg-gradient-to-r from-gray-900 via-[#594fb6] to-gray-900 bg-clip-text text-transparent leading-tight">
          {activeTab === "categories"
            ? "Choose Your Exam Category"
            : "Browse by Department"}
        </h1>
        <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl text-gray-600 max-w-4xl sm:max-w-5xl lg:max-w-6xl mx-auto leading-relaxed px-4 font-normal">
          {activeTab === "categories" ? (
            <>
              Select a category to explore available exams and start your preparation journey
              with <span className="font-bold text-[#594fb6]">confidence</span>
            </>
          ) : (
            "Find exams tailored to your field of study"
          )}
        </p>
      </div>

      <StatsSection derivedCounts={stats} />

      <div className="flex items-center justify-center gap-4 mb-8">
        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={`px-8 py-3 rounded-2xl font-bold text-lg transition-all ${
            activeTab === "categories"
              ? "bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/30"
              : "bg-white text-gray-600 border border-gray-200 hover:border-[#594fb6] hover:text-[#594fb6]"
          }`}
        >
          <BookOpen className="w-5 h-5 inline-block mr-2 -mt-0.5" />
          Categories
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("departments")}
          className={`px-8 py-3 rounded-2xl font-bold text-lg transition-all ${
            activeTab === "departments"
              ? "bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/30"
              : "bg-white text-gray-600 border border-gray-200 hover:border-[#594fb6] hover:text-[#594fb6]"
          }`}
        >
          <Building2 className="w-5 h-5 inline-block mr-2 -mt-0.5" />
          Departments
        </button>
      </div>

      <div className="max-w-2xl mx-auto mb-10">
        <SearchBar />
      </div>

      {activeTab === "categories" ? (
        <>
          {categoriesView}
          {modeCards}
          {featuredExams}
          {popularCategories}
        </>
      ) : (
        departmentsView
      )}
    </>
  );
}
