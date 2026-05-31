"use client";

import { type ReactNode } from "react";
import SearchBar from "@shared/components/SearchBar";
import type { HomepageViewModel } from "../lib/homeTypes";

interface HomeInteractiveProps {
  data: HomepageViewModel;
  departmentsView: ReactNode;
  modeCards: ReactNode;
  featuredExams: ReactNode;
  categoriesStats: ReactNode;
}

export default function HomeInteractive({
  data,
  departmentsView,
  modeCards,
  featuredExams,
  categoriesStats,
}: HomeInteractiveProps) {
  return (
    <>
      <div className="text-center mb-8 sm:mb-12 md:mb-16 lg:mb-20">
        <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-gray-900 mb-6 sm:mb-8 bg-gradient-to-r from-gray-900 via-[#594fb6] to-gray-900 bg-clip-text text-transparent leading-tight">
          Welcome, Ethiopian Students!
        </h1>
        <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl text-gray-600 max-w-4xl sm:max-w-5xl lg:max-w-6xl mx-auto leading-relaxed px-4 font-normal mb-8">
          Learn, study and test your limits with OFIJAN!
        </p>
        <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-gray-900 mb-4 sm:mb-6 bg-gradient-to-r from-gray-900 via-[#594fb6] to-gray-900 bg-clip-text text-transparent leading-tight">
          Browse by Department
        </h2>
        <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl text-gray-600 max-w-4xl sm:max-w-5xl lg:max-w-6xl mx-auto leading-relaxed px-4 font-normal">
          Find exams tailored to your field of study
        </p>
      </div>

      <div className="max-w-2xl mx-auto mb-10">
        <SearchBar />
      </div>

      {categoriesStats}
      {departmentsView}
      {modeCards}
      {featuredExams}
    </>
  );
}
