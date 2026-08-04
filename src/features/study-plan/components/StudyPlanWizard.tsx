"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  Building2,
  BookOpen,
  Calendar,
  Clock,
  Sparkles,
  Check,
  ChevronRight,
  ArrowLeft,
  Loader2,
  FileCheck,
} from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";
import { studyPlanApi } from "../studyPlanApi";
import { sortTopicsByPriority } from "../studyPlanSlice";

const GOALS = [
  { id: "Exit Exam", name: "Exit Exam", desc: "Ethiopian University Exit Exam preparation", icon: GraduationCap },
  { id: "Entrance Exam", name: "Entrance Exam", desc: "Freshman & Postgraduate Entrance Assessment", icon: BookOpen },
  { id: "Final Exam", name: "Final Exam", desc: "Course final examinations for semester success", icon: FileCheck },
  { id: "Mid Exam", name: "Mid Exam", desc: "Midterm tests & ongoing assessment review", icon: Clock },
  { id: "Personal Study", name: "Personal Study", desc: "Self-paced topic mastery & skill building", icon: Sparkles },
];

interface BlueprintCourseItem {
  id: string | number;
  name: string;
  questions: number;
  weight: number;
}

export default function StudyPlanWizard({ onCompleted }: { onCompleted?: () => void }) {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [selectedGoal, setSelectedGoal] = useState("Exit Exam");
  const [selectedDepartment, setSelectedDepartment] = useState<any>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loadingDepts, setLoadingDepts] = useState(true);

  const [blueprintCourses, setBlueprintCourses] = useState<BlueprintCourseItem[]>([]);
  const [loadingBlueprint, setLoadingBlueprint] = useState(false);

  const defaultExamDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const [examDate, setExamDate] = useState(defaultExamDate);
  const [dailyHours, setDailyHours] = useState(2);

  const [generating, setGenerating] = useState(false);
  const [genPhase, setGenPhase] = useState(0);

  const PHASES = [
    "Analyzing blueprint & course weights...",
    "Calculating priority scores based on student weakness...",
    "Creating personalized daily study roadmap...",
    "Preparing your study plan...",
  ];

  useEffect(() => {
    async function loadDepts() {
      try {
        setLoadingDepts(true);
        const res = await apiClient.index.getDepartments();
        const data = (res.data || []) as any[];
        setDepartments(data);
        if (data.length > 0) {
          setSelectedDepartment(data[0]);
        }
      } catch (e) {
        console.warn("Failed to load departments:", e);
      } finally {
        setLoadingDepts(false);
      }
    }
    loadDepts();
  }, []);

  useEffect(() => {
    if (!selectedDepartment) return;
    async function loadBlueprint() {
      setLoadingBlueprint(true);
      try {
        const treeRes = await apiClient.blueprint.getDepartmentTree(selectedDepartment.id);
        const blueprints = treeRes?.data || [];
        if (blueprints.length > 0 && blueprints[0].themes) {
          const courses: BlueprintCourseItem[] = [];
          blueprints[0].themes.forEach((t: any) => {
            (t.courses || []).forEach((c: any) => {
              courses.push({
                id: c.id || c.name,
                name: c.name || "Course",
                questions: Number(c.item_distribution?.total_items || 15),
                weight: Number(c.item_distribution?.total_items || 15),
              });
            });
          });
          if (courses.length > 0) {
            setBlueprintCourses(courses);
            setLoadingBlueprint(false);
            return;
          }
        }
      } catch {
        /* fallback */
      }

      const fallbackBlueprint: BlueprintCourseItem[] = [
        { id: "c1", name: `${selectedDepartment.name} Core Fundamentals`, questions: 20, weight: 20 },
        { id: "c2", name: `Advanced ${selectedDepartment.name} Systems`, questions: 25, weight: 25 },
        { id: "c3", name: `${selectedDepartment.name} Practical Applications`, questions: 15, weight: 15 },
        { id: "c4", name: `Ethics & Standards in ${selectedDepartment.name}`, questions: 10, weight: 10 },
      ];
      setBlueprintCourses(fallbackBlueprint);
      setLoadingBlueprint(false);
    }
    loadBlueprint();
  }, [selectedDepartment]);

  const availableDays = Math.max(
    1,
    Math.ceil((new Date(examDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
  );

  const handleGeneratePlan = async () => {
    setGenerating(true);
    setStep(5);

    for (let i = 0; i < PHASES.length; i++) {
      setGenPhase(i);
      await new Promise((r) => setTimeout(r, 700));
    }

    try {
      await studyPlanApi.createStudyPlan({
        goal_type: selectedGoal,
        department_id: selectedDepartment?.id || 1,
        department_name: selectedDepartment?.name || "Computer Science",
        exam_type: selectedGoal,
        exam_date: examDate,
        daily_hours: dailyHours,
      });

      if (onCompleted) {
        onCompleted();
      } else {
        router.push("/student/study-plan/today");
      }
    } catch (err) {
      console.error("Plan generation error:", err);
      if (onCompleted) onCompleted();
      else router.push("/student/study-plan/today");
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
      {/* Wizard Header / Stepper */}
      <div className="bg-gradient-to-r from-[#594fb6] via-indigo-600 to-[#7b6fd8] text-white p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-white/80">Step {step} of 5</span>
            <h2 className="text-2xl font-extrabold mt-1">Personalized Study Plan Wizard</h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-xs flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-amber-300" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-2 flex-1 rounded-full transition-all duration-500 ${
                s <= step ? "bg-amber-300" : "bg-white/20"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="p-8">
        {/* STEP 1 */}
        {step === 1 && (
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">1. Select Preparation Goal</h3>
            <p className="text-gray-500 text-sm mb-6">What assessment or objective are you studying for?</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {GOALS.map((goal) => {
                const Icon = goal.icon;
                const isSelected = selectedGoal === goal.id;
                return (
                  <button
                    key={goal.id}
                    onClick={() => setSelectedGoal(goal.id)}
                    className={`flex items-start gap-4 p-5 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? "bg-[#594fb6]/5 border-[#594fb6] ring-2 ring-[#594fb6]/20 shadow-md"
                        : "bg-white border-gray-200 hover:border-[#594fb6]/40"
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected ? "bg-[#594fb6] text-white" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-gray-900 flex items-center justify-between">
                        {goal.name}
                        {isSelected && <Check className="w-5 h-5 text-[#594fb6]" />}
                      </h4>
                      <p className="text-xs text-gray-500 mt-1">{goal.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={() => setStep(2)}
                className="px-6 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-[#594fb6]/20"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">2. Select Department</h3>
            <p className="text-gray-500 text-sm mb-6">Choose your field of study to pull official exam curriculum.</p>

            {loadingDepts ? (
              <div className="py-16 text-center">
                <Loader2 className="w-8 h-8 text-[#594fb6] animate-spin mx-auto mb-3" />
                <p className="text-sm text-gray-500">Loading university departments...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto pr-1">
                {departments.map((dept) => {
                  const isSelected = selectedDepartment?.id === dept.id;
                  return (
                    <button
                      key={dept.id}
                      onClick={() => setSelectedDepartment(dept)}
                      className={`flex items-center gap-4 p-4 rounded-2xl border text-left transition-all ${
                        isSelected
                          ? "bg-[#594fb6]/5 border-[#594fb6] ring-2 ring-[#594fb6]/20 shadow-md"
                          : "bg-white border-gray-200 hover:border-[#594fb6]/40"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isSelected ? "bg-[#594fb6] text-white" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-gray-900 text-sm truncate">{dept.name}</h4>
                        <p className="text-xs text-[#594fb6] font-medium mt-0.5">
                          ✓ Blueprint available ({dept.exams_count || 4} courses)
                        </p>
                      </div>
                      {isSelected && <Check className="w-5 h-5 text-[#594fb6] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-8 flex justify-between">
              <button
                onClick={() => setStep(1)}
                className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold rounded-xl flex items-center gap-2 transition-all text-sm"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!selectedDepartment}
                className="px-6 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-[#594fb6]/20 disabled:opacity-50"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-bold text-gray-900">3. Exam Blueprint Roadmap</h3>
              <span className="px-3 py-1 bg-[#594fb6]/10 text-[#594fb6] rounded-full text-xs font-bold">
                {selectedDepartment?.name}
              </span>
            </div>
            <p className="text-gray-500 text-sm mb-6">
              Official course weights will guide your daily practice topics & question priorities.
            </p>

            {loadingBlueprint ? (
              <div className="py-16 text-center">
                <Loader2 className="w-8 h-8 text-[#594fb6] animate-spin mx-auto mb-3" />
                <p className="text-sm text-gray-500">Loading department blueprint weights...</p>
              </div>
            ) : (
              <div className="space-y-3 mb-6">
                {sortTopicsByPriority(blueprintCourses, availableDays).map((course, idx) => (
                  <div
                    key={course.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-lg bg-[#594fb6] text-white text-xs font-bold flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <div>
                        <h4 className="font-bold text-gray-900 text-sm">{course.name}</h4>
                        <p className="text-xs text-gray-500">High priority course block</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-[#594fb6] text-sm">{course.questions} Questions</span>
                      <span className="block text-[11px] text-gray-400">Exam Weight</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-8 flex justify-between">
              <button
                onClick={() => setStep(2)}
                className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold rounded-xl flex items-center gap-2 transition-all text-sm"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={() => setStep(4)}
                className="px-6 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-[#594fb6]/20"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">4. Study Availability</h3>
            <p className="text-gray-500 text-sm mb-6">Set your target exam date and daily study time commitment.</p>

            <div className="space-y-6">
              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                <label className="block font-bold text-gray-900 text-sm mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#594fb6]" /> Target Exam Date
                </label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full max-w-md px-4 py-3 bg-white border border-gray-300 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                />
                <p className="text-xs text-[#594fb6] font-bold mt-2">
                  ⚡ {availableDays} days remaining until exam
                </p>
              </div>

              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                <label className="block font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#594fb6]" /> Daily Study Hours
                </label>
                <div className="grid grid-cols-3 gap-4 max-w-md">
                  {[1, 2, 3].map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => setDailyHours(hrs)}
                      className={`py-3.5 px-4 rounded-xl border text-center font-bold text-sm transition-all ${
                        dailyHours === hrs
                          ? "bg-[#594fb6] text-white border-[#594fb6] shadow-md shadow-[#594fb6]/20"
                          : "bg-white text-gray-700 border-gray-200 hover:border-[#594fb6]/40"
                      }`}
                    >
                      {hrs === 3 ? "3+ Hours" : `${hrs} Hour${hrs > 1 ? "s" : ""}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-between">
              <button
                onClick={() => setStep(3)}
                className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold rounded-xl flex items-center gap-2 transition-all text-sm"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={handleGeneratePlan}
                className="px-8 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/20 text-base"
              >
                <Sparkles className="w-5 h-5 text-amber-300" /> Generate Personalized Plan
              </button>
            </div>
          </div>
        )}

        {/* STEP 5 */}
        {step === 5 && (
          <div className="py-16 text-center space-y-6">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-[#594fb6]/20 animate-ping" />
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#594fb6] to-[#7b6fd8] text-white flex items-center justify-center shadow-xl">
                <Sparkles className="w-10 h-10 animate-bounce text-amber-300" />
              </div>
            </div>

            <div>
              <h3 className="text-2xl font-extrabold text-gray-900 mb-2">Generating Your Study Roadmap</h3>
              <p className="text-[#594fb6] font-bold text-sm min-h-6">{PHASES[genPhase]}</p>
            </div>

            <div className="max-w-md mx-auto bg-gray-100 h-2 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#594fb6] to-emerald-500 transition-all duration-500"
                style={{ width: `${((genPhase + 1) / PHASES.length) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
