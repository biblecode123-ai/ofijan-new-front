"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles, Clock, BookOpen, X, User, Lock } from "lucide-react";
import Link from "next/link";
import type { HomeCategory, HomeDepartment, HomeExam } from "../../lib/homeTypes";
import CategoryIcon from "../CategoryIcon";
import { useAuth } from "@shared/contexts/AuthContext";

interface Question {
  id: string;
  question_text: string;
  options: { key: string; text: string }[];
  correct_answer: string;
}

export default function HomeCategoriesStats({ categories, departments, exams }: { categories: HomeCategory[]; departments: HomeDepartment[]; exams: HomeExam[] }) {
  const { isLoggedIn } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [selectedExam, setSelectedExam] = useState<string>("");
  const [isFocused, setIsFocused] = useState(false);

  const selectedExamData = exams.find(exam => exam.id === selectedExam);

  // Exam Session States
  const [isExamStarted, setIsExamStarted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: string }>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<{ [key: number]: boolean }>({});
  const [showAnswer, setShowAnswer] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isModeModalOpen, setIsModeModalOpen] = useState(false);
  const [selectedMode, setSelectedMode] = useState<'study' | 'test'>('study');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');

  // Initialize timer when exam starts
  useEffect(() => {
    if (isExamStarted) {
      const examDuration = selectedExamData?.total_time || selectedExamData?.duration;
      // Use 50 minutes (3000 seconds) as default for illustration
      // If examDuration exists and is reasonable (less than 1000), assume it's in minutes
      const initialTime = examDuration && examDuration < 1000 ? examDuration * 60 : 50 * 60;
      setTimeLeft(initialTime);
    }
  }, [isExamStarted, selectedExamData]);

  // Countdown timer (by seconds)
  useEffect(() => {
    if (!isExamStarted || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000); // Update every second

    return () => clearInterval(timer);
  }, [isExamStarted, timeLeft]);

  // Format time as HH:MM:SS
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Check if user needs to login to continue
  const checkAuthRequired = (targetIndex: number) => {
    if (targetIndex >= 10 && !isLoggedIn) {
      setIsAuthModalOpen(true);
      return true;
    }
    return false;
  };

  const handleQuestionNavigation = (targetIndex: number) => {
    if (checkAuthRequired(targetIndex)) return;
    setCurrentQuestionIndex(targetIndex);
    setShowAnswer(false);
  };

  const [examQuestions] = useState<Question[]>([
    {
      id: "1",
      question_text: "Which subatomic particle has a negative charge?",
      options: [
        { key: "A", text: "Proton" },
        { key: "B", text: "Neutron" },
        { key: "C", text: "Electron" },
        { key: "D", text: "Isotope" },
      ],
      correct_answer: "C",
    },
  ]);

  if (categories.length === 0) return null;

  const selectedCategoryData = categories.find(cat => String(cat.id) === selectedCategory);
  
  const filteredDepartments = selectedCategory
    ? departments.filter(dept => {
        if (dept.exam_category_id && String(dept.exam_category_id) === selectedCategory) return true;
        if (dept.exams && dept.exams.length > 0) {
          return dept.exams.some(exam => exam.category && String(exam.category) === selectedCategory);
        }
        return false;
      })
    : departments;
  
  const selectedDepartmentData = departments.find(dept => String(dept.id) === selectedDepartment);
  
  const filteredExams = selectedDepartment && selectedCategory
    ? exams.filter(exam =>
        exam.category_id && String(exam.category_id) === selectedCategory &&
        exam.department_id && String(exam.department_id) === selectedDepartment
      )
    : [];

  if (isExamStarted) {
    const currentQ = examQuestions[currentQuestionIndex] || examQuestions[0];
    const totalQuestions = 51;

    return (
      <>
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center text-xs sm:text-sm text-[#594fb6] font-medium mb-4">
            Login for better experiance
          </div>

          {/* Selected Exam Details */}
          <div className="bg-gradient-to-br from-[#594fb6]/5 to-[#7c6fe6]/5 rounded-2xl p-4 border border-[#594fb6]/10 flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              {selectedCategoryData?.iconKey && (
                <CategoryIcon iconKey={selectedCategoryData.iconKey} className="w-7 h-7 text-[#594fb6]" />
              )}
              <div>
                <h4 className="text-lg font-bold text-gray-900">{selectedCategoryData?.name}</h4>
                <p className="text-sm text-gray-600">{selectedExamData?.exam_title || selectedExamData?.name || selectedExamData?.title}</p>
              </div>
            </div>

            {/* Mode Badge in Center */}
            <div className="px-4 py-2 bg-[#594fb6] text-white rounded-full font-semibold text-sm uppercase tracking-wide">
              {selectedMode === 'study' ? 'Study Mode' : 'Test Mode'}
            </div>

            <div className="flex items-center gap-4">
              {/* Timer */}
              <div className="flex items-center gap-2 border border-red-500 px-4 py-2 rounded-sm bg-white shadow-sm text-red-600 font-semibold text-sm">
                <Clock className="w-4 h-4" />
                <span>{formatTime(timeLeft)}</span>
              </div>
              <button
                onClick={() => setIsExamStarted(false)}
                className="text-sm text-gray-600 hover:text-gray-900 font-medium"
              >
                Exit Exam
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Main Question Area */}
            <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-4 items-start">

              {/* Left Box: Question Number & Flag Option */}
              <div className="bg-gray-200 p-6 flex flex-col justify-between h-full min-h-[220px]">
                <div>
                  <h4 className="text-gray-900 font-bold text-xl sm:text-2xl">Question</h4>
                  <p className="text-gray-900 font-bold text-lg sm:text-xl">{currentQuestionIndex + 1}/{totalQuestions}</p>
                </div>
                <button
                  onClick={() => setFlaggedQuestions(prev => ({ ...prev, [currentQuestionIndex]: !prev[currentQuestionIndex] }))}
                  className={`text-left text-sm font-medium mt-6 transition-colors ${
                    flaggedQuestions[currentQuestionIndex] ? 'text-red-600 font-bold' : 'text-[#594fb6] hover:underline'
                  }`}
                >
                  {flaggedQuestions[currentQuestionIndex] ? 'Unflag Question' : 'Flag Question'}
                </button>
              </div>

              {/* Right Box: Question Card & Options */}
              <div className="md:col-span-3 bg-[#e0f2f1]/60 p-6 sm:p-8 relative flex flex-col justify-between min-h-[350px] border border-gray-100">
                <div>
                  <h3 className="text-gray-800 text-base sm:text-lg font-medium mb-6">
                    {currentQ?.question_text}
                  </h3>

                  <div className="space-y-3 mb-8">
                    {currentQ?.options?.map((option) => {
                      const isSelected = selectedAnswers[currentQuestionIndex] === option.key;
                      const isCorrect = showAnswer && option.key === currentQ.correct_answer;

                      return (
                        <label
                          key={option.key}
                          className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${
                            isCorrect ? 'bg-green-100 border border-green-400' : 'hover:bg-black/5'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${currentQuestionIndex}`}
                            checked={isSelected}
                            onChange={() => {
                              setSelectedAnswers({ ...selectedAnswers, [currentQuestionIndex]: option.key });
                              setShowAnswer(false);
                            }}
                            className="w-4 h-4 text-[#594fb6]"
                          />
                          <span className="text-gray-800 text-sm sm:text-base">
                            {option.key}. {option.text}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Clear Choice & Show Answer utilities */}
                <div className="flex justify-between items-center text-xs sm:text-sm pt-4 text-gray-500 font-medium">
                  <button
                    onClick={() => {
                      const updated = { ...selectedAnswers };
                      delete updated[currentQuestionIndex];
                      setSelectedAnswers(updated);
                      setShowAnswer(false);
                    }}
                    className="hover:text-gray-800"
                  >
                    Clear Choice
                  </button>
                  <button
                    onClick={() => setShowAnswer(true)}
                    className="hover:text-gray-800"
                  >
                    Show me answer
                  </button>
                </div>
              </div>
            </div>

            {/* Right Sidebar: Exam Navigation Grid matching the split bottom color box layout */}
            <div className="bg-gray-200 p-3 border border-gray-300 shadow-sm">
              <h4 className="text-center font-bold text-gray-800 mb-3 text-sm border-b border-gray-300 pb-2">Exam Navigation</h4>
              <div className="grid grid-cols-9 gap-1">
                {Array.from({ length: totalQuestions }, (_, i) => {
                  const qNum = i + 1;
                  const isCurrent = currentQuestionIndex === i;
                  const isAnswered = selectedAnswers[i] !== undefined;
                  const isFlagged = flaggedQuestions[i];

                  return (
                    <button
                      key={qNum}
                      onClick={() => handleQuestionNavigation(i)}
                      type="button"
                      className={`h-10 text-xs font-semibold relative transition-all border flex flex-col overflow-hidden ${
                        isCurrent
                          ? 'border-gray-800 ring-1 ring-gray-600'
                          : 'border-gray-400'
                      }`}
                    >
                      {/* Red Flag triangle ribbon on top-left corner if flagged */}
                      {isFlagged && (
                        <span className="absolute top-0 left-0 w-0 h-0 border-t-[8px] border-t-red-600 border-r-[8px] border-r-transparent z-10"></span>
                      )}

                      {/* Top half containing the number */}
                      <div className={`h-1/2 w-full flex items-center justify-center bg-gray-200 text-gray-800`}>
                        {qNum}
                      </div>

                      {/* Bottom half: solid dark grey bar if answered, otherwise matches top background */}
                      <div className={`h-1/2 w-full ${isAnswered ? 'bg-gray-600' : 'bg-gray-200'}`}></div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Navigation Controls */}
          <div className="flex justify-between items-center mt-6">
            <button
              onClick={() => {
                if (currentQuestionIndex > 0) {
                  handleQuestionNavigation(currentQuestionIndex - 1);
                }
              }}
              disabled={currentQuestionIndex === 0}
              className="bg-gray-300 text-gray-700 px-6 py-2.5 font-medium hover:bg-gray-400 disabled:opacity-40 transition-all rounded-none"
            >
              Previous
            </button>

            <button
              onClick={() => {
                if (currentQuestionIndex < totalQuestions - 1) {
                  handleQuestionNavigation(currentQuestionIndex + 1);
                }
              }}
              disabled={currentQuestionIndex === totalQuestions - 1}
              className="bg-[#594fb6] text-white px-8 py-2.5 font-medium hover:bg-[#4a3fa5] disabled:opacity-40 transition-all rounded-none"
            >
              Next
            </button>
          </div>
        </div>

        {/* Authentication Modal */}
        {isAuthModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-900">Continue to Question 11</h3>
                <button
                  onClick={() => setIsAuthModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full transition"
                >
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="p-6">
                <p className="text-sm text-gray-600 mb-6">
                  You've reached question 11! To continue and access all features, please log in or create an account.
                </p>

                <div className="space-y-3">
                  <Link
                    href="/login"
                    className="w-full flex items-center justify-center gap-3 py-3 bg-[#594fb6] text-white rounded-xl hover:bg-[#4a3fa5] transition font-medium"
                  >
                    <User className="w-5 h-5" />
                    <span>Login</span>
                  </Link>

                  <Link
                    href="/register"
                    className="w-full flex items-center justify-center gap-3 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 transition font-medium text-gray-700"
                  >
                    <Lock className="w-5 h-5 text-gray-600" />
                    <span>Create Account</span>
                  </Link>
                </div>

                <p className="text-xs text-center text-gray-500 mt-4">
                  Join thousands of Ethiopian students learning with OFIJAN
                </p>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // Initial Form Selection View
  return (
    <div className="mb-20">
      <div className="text-center mb-8 sm:mb-10 md:mb-12 relative z-10">
        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-[#594fb6]/10 to-[#7c6fe6]/10 px-4 py-2 rounded-full mb-4">
          <Sparkles className="w-4 h-4 text-[#594fb6]" />
          <span className="text-sm font-medium text-[#594fb6]">Personalized Learning</span>
        </div>
        <h3 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold text-gray-900 mb-2">
          Start Your Study Journey
        </h3>
        <p className="text-gray-600 text-sm sm:text-base md:text-lg">Pick your exam category and customize your learning path</p>
      </div>

      <div className="max-w-6xl mx-auto space-y-8">
        {/* Category Cards */}
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6 sm:p-8">
          <h3 className="text-xl font-bold text-gray-900 mb-6">Choose an Exam Category</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {categories.map((cat) => (
              <button
                key={String(cat.id)}
                onClick={() => {
                  setSelectedCategory(String(cat.id));
                  setSelectedDepartment('');
                  setSelectedExam('');
                }}
                className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center text-center gap-3 ${
                  selectedCategory === String(cat.id)
                    ? 'border-[#594fb6] bg-[#594fb6]/5'
                    : 'border-gray-200 hover:border-[#594fb6] bg-gray-50'
                }`}
              >
                <CategoryIcon iconKey={cat.iconKey} className="w-8 h-8 text-[#594fb6]" />
                <span className="font-semibold text-gray-900">{cat.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Department Cards (Visible when category is selected) */}
        {selectedCategory && (
          <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6 sm:p-8">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Select a Department</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDepartments.map((dept) => (
                <button
                  key={String(dept.id)}
                  onClick={() => {
                    setSelectedDepartment(String(dept.id));
                    setSelectedExam('');
                  }}
                  className={`p-4 rounded-xl border transition-all text-left ${
                    selectedDepartment === String(dept.id)
                      ? 'border-[#594fb6] bg-[#594fb6]/5'
                      : 'border-gray-200 hover:border-[#594fb6] hover:bg-gray-50'
                  }`}
                >
                  <span className="font-medium text-gray-800">{dept.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Exam Selection (Visible when department is selected) */}
        {selectedDepartment && (
          <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6 sm:p-8">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Select an Exam</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredExams.map((exam) => (
                <button
                  key={exam.id}
                  onClick={() => setSelectedExam(exam.id)}
                  className={`p-4 rounded-xl border transition-all text-left ${
                    selectedExam === exam.id
                      ? 'border-[#594fb6] bg-[#594fb6]/5'
                      : 'border-gray-200 hover:border-[#594fb6] hover:bg-gray-50'
                  }`}
                >
                  <span className="font-medium text-gray-800">{exam.exam_title || exam.name || exam.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Start Exam Button */}
        {selectedCategoryData && selectedDepartmentData && selectedExamData && (
          <div className="bg-gradient-to-br from-[#594fb6] to-[#7c6fe6] rounded-3xl p-8 text-white shadow-xl flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-2xl">
                <CategoryIcon iconKey={selectedCategoryData.iconKey} className="w-8 h-8 text-white" />
              </div>
              <div>
                <h4 className="text-xl font-bold">{selectedCategoryData.name}</h4>
                <p className="text-white/80">{selectedExamData.name}</p>
              </div>
            </div>
            <button
              onClick={() => setIsModeModalOpen(true)}
              className="bg-white text-[#594fb6] px-8 py-4 rounded-2xl font-bold hover:bg-gray-100 transition-all flex items-center gap-2 shadow-lg"
            >
              Start Exam <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Mode Selection Modal */}
      {isModeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">Select Exam Mode</h3>
              <button
                onClick={() => setIsModeModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full transition"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600 mb-4">
                Choose how you want to take this exam:
              </p>

              <button
                onClick={() => {
                  setSelectedMode('study');
                  setIsModeModalOpen(false);
                  setIsExamStarted(true);
                }}
                className={`w-full p-6 rounded-xl border-2 transition-all ${
                  selectedMode === 'study'
                    ? 'border-[#594fb6] bg-[#594fb6]/5'
                    : 'border-gray-200 hover:border-[#594fb6] hover:bg-[#594fb6]/5'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[#594fb6] rounded-xl flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-left">
                    <h4 className="font-bold text-gray-900">Study Mode</h4>
                    <p className="text-sm text-gray-600">Learn with instant feedback and explanations</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  setSelectedMode('test');
                  setIsModeModalOpen(false);
                  setIsExamStarted(true);
                }}
                className={`w-full p-6 rounded-xl border-2 transition-all ${
                  selectedMode === 'test'
                    ? 'border-[#594fb6] bg-[#594fb6]/5'
                    : 'border-gray-200 hover:border-[#594fb6] hover:bg-[#594fb6]/5'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[#594fb6] rounded-xl flex items-center justify-center">
                    <Clock className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-left">
                    <h4 className="font-bold text-gray-900">Test Mode</h4>
                    <p className="text-sm text-gray-600">Simulate real exam conditions with timer</p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Authentication Modal */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">Continue to Question 11</h3>
              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full transition"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm text-gray-600 mb-6">
                You've reached question 11! To continue and access all features, please log in or create an account.
              </p>

              <div className="space-y-3">
                <Link
                  href="/login"
                  className="w-full flex items-center justify-center gap-3 py-3 bg-[#594fb6] text-white rounded-xl hover:bg-[#4a3fa5] transition font-medium"
                >
                  <User className="w-5 h-5" />
                  <span>Login</span>
                </Link>

                <Link
                  href="/register"
                  className="w-full flex items-center justify-center gap-3 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 transition font-medium text-gray-700"
                >
                  <Lock className="w-5 h-5 text-gray-600" />
                  <span>Create Account</span>
                </Link>
              </div>

              <p className="text-xs text-center text-gray-500 mt-4">
                Join thousands of Ethiopian students learning with OFIJAN
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}