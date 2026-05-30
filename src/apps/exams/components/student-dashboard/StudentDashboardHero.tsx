"use client";

import SearchBar from "@shared/components/SearchBar";

export default function StudentDashboardHero() {
  return (
    <>
      {/* Hero */}
      <div className="text-center mb-8 sm:mb-12 md:mb-16 lg:mb-20">
        <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-gray-900 mb-6 sm:mb-8 bg-gradient-to-r from-gray-900 via-[#594fb6] to-gray-900 bg-clip-text text-transparent leading-tight">
          Browse by Department
        </h1>
        <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl text-gray-600 max-w-4xl sm:max-w-5xl lg:max-w-6xl mx-auto leading-relaxed px-4 font-normal">
          Find exams tailored to your field of study
        </p>
      </div>

      {/* Search */}
      <div className="max-w-2xl mx-auto mb-10">
        <SearchBar />
      </div>
    </>
  );
}
