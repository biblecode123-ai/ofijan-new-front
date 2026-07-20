"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles } from "lucide-react";
import type { HomeCategory, HomeDepartment, HomeExam } from "../../lib/homeTypes";
import { categoryToExamSlug } from "../../lib/categoryPaths";
import CategoryIcon from "../CategoryIcon";
import { BookOpen } from "lucide-react";

const CATS_PER_PAGE = 9;

export default function HomeCategoriesStats({ categories, departments, exams }: { categories: HomeCategory[]; departments: HomeDepartment[]; exams: HomeExam[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [selectedExam, setSelectedExam] = useState<string>("");
  const [isFocused, setIsFocused] = useState(false);

  if (categories.length === 0) return null;

  const selectedCategoryData = categories.find(cat => String(cat.id) === selectedCategory);
  
  console.log('=== Department Filtering Debug ===');
  console.log('Selected category ID:', selectedCategory);
  console.log('Sample department:', departments[0]);
  console.log('Sample department exams:', departments[0]?.exams);
  console.log('Sample department exam_category_id:', departments[0]?.exam_category_id);
  
  const filteredDepartments = selectedCategory
    ? departments.filter(dept => {
        console.log(`Checking department "${dept.name}":`);
        console.log(`  - exam_category_id: ${dept.exam_category_id}`);
        console.log(`  - exams array:`, dept.exams);
        
        // Filter by exam_category_id if present
        if (dept.exam_category_id && String(dept.exam_category_id) === selectedCategory) {
          console.log(`  -> Match by dept.exam_category_id`);
          return true;
        }
        // Otherwise filter by checking if department has exams with matching exam_category_id
        if (dept.exams && dept.exams.length > 0) {
          const hasMatchingExam = dept.exams.some(exam => {
            console.log(`    - exam.exam_category_id: ${exam.exam_category_id}`);
            return exam.exam_category_id && String(exam.exam_category_id) === selectedCategory;
          });
          console.log(`  -> Has matching exam: ${hasMatchingExam}`);
          return hasMatchingExam;
        }
        console.log(`  -> No match`);
        return false;
      })
    : departments;
  
  console.log('Filtered departments count:', filteredDepartments.length);
  console.log('====================================');
  
  const selectedDepartmentData = departments.find(dept => String(dept.id) === selectedDepartment);
  const filteredExams = selectedDepartment && selectedDepartmentData
    ? exams.filter(exam => String(exam.department_id) === selectedDepartment)
    : exams;
  const selectedExamData = exams.find(exam => exam.id === selectedExam);

  return (
    <div className="mb-20">
      <div className="text-center mb-8 sm:mb-10 md:mb-12 relative z-10">
        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[#594fb6]/10 to-[#7c6fe6]/10 px-4 py-2 rounded-full mb-4">
          <Sparkles className="w-4 h-4 text-[#594fb6]" />
          <span className="text-sm font-medium text-[#594fb6]">Personalized Learning</span>
        </div>
        <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold text-gray-900 mb-2 bg-gradient-to-r from-gray-900 via-[#594fb6] to-[#7c6fe6] bg-clip-text text-transparent animate-gradient">
          Start Your Study Journey
        </h3>
        <p className="text-gray-600 text-sm sm:text-base md:text-lg">Pick your exam category and customize your learning path</p>
      </div>

      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6 sm:p-8 md:p-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-gradient-to-br from-[#594fb6] to-[#7c6fe6] rounded-2xl flex items-center justify-center shadow-lg">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900">Choose Your Exam</h3>
              <p className="text-sm text-gray-500">Select from {categories.length} available categories</p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Select the exam categories you're interested in.
              </label>
              <div className={`relative transition-all duration-300 ${isFocused ? 'scale-[1.02]' : 'scale-100'}`}>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  className="w-full p-4 pr-12 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#594fb6]/20 focus:border-[#594fb6] bg-white text-gray-900 font-medium appearance-none cursor-pointer transition-all duration-300 hover:border-gray-300"
                >
                  <option value="">Select a category</option>
                  {categories.map((cat) => (
                    <option key={String(cat.id)} value={String(cat.id)} className="py-3">
                      {cat.name}
                    </option>
                  ))}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              {selectedCategory && (
                <div className="mt-4 flex items-center gap-2 text-sm text-green-600 font-medium animate-fade-in">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Category selected successfully
                </div>
              )}
            </div>

            {selectedCategory && (
              <div className="animate-fade-in">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Select your department
                </label>
                <div className="relative">
                  <select
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="w-full p-4 pr-12 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#594fb6]/20 focus:border-[#594fb6] bg-white text-gray-900 font-medium appearance-none cursor-pointer transition-all duration-300 hover:border-gray-300"
                  >
                    <option value="">Select a department</option>
                    {filteredDepartments.map((dept) => (
                      <option key={String(dept.id)} value={String(dept.id)} className="py-3">
                        {dept.name} {dept.college?.name && `(${dept.college.name})`}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>

                {selectedDepartment && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-green-600 font-medium animate-fade-in">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Department selected successfully
                  </div>
                )}
              </div>
            )}

            {selectedDepartment && (
              <div className="animate-fade-in">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Select an exam
                </label>
                <div className="relative">
                  <select
                    value={selectedExam}
                    onChange={(e) => setSelectedExam(e.target.value)}
                    className="w-full p-4 pr-12 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#594fb6]/20 focus:border-[#594fb6] bg-white text-gray-900 font-medium appearance-none cursor-pointer transition-all duration-300 hover:border-gray-300"
                  >
                    <option value="">Select an exam</option>
                    {filteredExams.map((exam) => (
                      <option key={exam.id} value={exam.id} className="py-3">
                        {exam.name} ({exam.totalQuestions} questions, {exam.duration} min)
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>

                {selectedExam && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-green-600 font-medium animate-fade-in">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Exam selected successfully
                  </div>
                )}
              </div>
            )}

            {selectedCategoryData && selectedDepartmentData && selectedExamData && (
              <div className="bg-gradient-to-br from-[#594fb6]/5 to-[#7c6fe6]/5 rounded-2xl p-6 border border-[#594fb6]/10 animate-fade-in">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/20 to-[#7c6fe6]/20 rounded-2xl flex items-center justify-center shrink-0">
                    <CategoryIcon iconKey={selectedCategoryData.iconKey} className="w-7 h-7 text-[#594fb6]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-lg font-bold text-gray-900">{selectedCategoryData.name}</h4>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">{selectedCategoryData.description}</p>
                    <div className="mt-2 flex items-center gap-2 text-sm text-[#594fb6] font-medium">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                      {selectedDepartmentData.name}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      {selectedExamData.name}
                    </div>
                  </div>
                </div>
                <Link
                  href={`/exams/${categoryToExamSlug(selectedCategoryData.name, selectedCategoryData.slug)}`}
                  className="inline-flex items-center gap-2 bg-[#594fb6] text-white px-5 py-3 rounded-xl font-medium hover:bg-[#4a3fa5] transition-all duration-300 shadow-lg shadow-[#594fb6]/30 hover:shadow-xl hover:shadow-[#594fb6]/40 hover:-translate-y-0.5"
                >
                  Start Exam
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
