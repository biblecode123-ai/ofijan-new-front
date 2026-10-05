'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  GraduationCap,
  Building2,
  BookOpen,
  Clock,
  Sparkles,
  Check,
  ChevronRight,
  ArrowLeft,
  Loader2,
  FileCheck,
  AlertTriangle,
  Target,
  CalendarDays,
  Zap,
} from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';
import DepartmentSelector from '@shared/components/student/blueprint/DepartmentSelector';
import { studyPlanApi } from '../studyPlanApi';
import { sortTopicsByPriority } from '../studyPlanSlice';
import { cn } from '@shared/components/ui/utils';

const GOALS = [
  { id: 'Exit Exam', name: 'Exit Exam', desc: 'Ethiopian University Exit Exam preparation', icon: GraduationCap },
  { id: 'Entrance Exam', name: 'Entrance Exam', desc: 'Grade 12 Entrance Exam for university admission', icon: BookOpen },
  { id: 'Final Exam', name: 'Final Exam', desc: 'Course-specific final exam preparation', icon: FileCheck },
  { id: 'Mid Exam', name: 'Mid Exam', desc: 'Midterm exam preparation', icon: Clock },
  { id: 'Personal Study', name: 'Personal Study', desc: 'Self-paced study for specific courses', icon: Sparkles },
];

interface CourseItem {
  id: string | number;
  name: string;
  questions: number;
  weight: number;
  themes?: any[];
}

export default function StudyPlanWizard({ onCompleted }: { onCompleted?: () => void }) {
  const router = useRouter();
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);

  // Step 1: Department
  const [studentDept, setStudentDept] = useState<any>(null);
  const [deptConfirmed, setDeptConfirmed] = useState(false);
  const [showDeptPicker, setShowDeptPicker] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<any>(null);

  // Step 2: Goal
  const [selectedGoal, setSelectedGoal] = useState('');

  // Step 3: Blueprint / Course
  const [blueprintCourses, setBlueprintCourses] = useState<CourseItem[]>([]);
  const [loadingBlueprint, setLoadingBlueprint] = useState(false);
  const [blueprintError, setBlueprintError] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [selectedChapter, setSelectedChapter] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [courseChapters, setCourseChapters] = useState<any[]>([]);

  // Step 4: Weekly Schedule
  interface DaySlot { enabled: boolean; start: string; end: string; }
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
  const defaultEndDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [weeklySchedule, setWeeklySchedule] = useState<Record<string, DaySlot>>({
    Monday:    { enabled: true,  start: '08:00', end: '10:00' },
    Tuesday:   { enabled: true,  start: '08:00', end: '10:00' },
    Wednesday: { enabled: true,  start: '08:00', end: '10:00' },
    Thursday:  { enabled: true,  start: '08:00', end: '10:00' },
    Friday:    { enabled: true,  start: '08:00', end: '10:00' },
    Saturday:  { enabled: false, start: '09:00', end: '11:00' },
    Sunday:    { enabled: false, start: '09:00', end: '11:00' },
  });

  // Step 5: Generating
  const [generating, setGenerating] = useState(false);
  const [genPhase, setGenPhase] = useState(0);
  const [genError, setGenError] = useState('');
  const PHASES = [
    'Analyzing blueprint & course weights...',
    'Calculating priority scores...',
    'Creating personalized daily study roadmap...',
    'Preparing your study plan...',
  ];

  const isCourseSpecific = selectedGoal === 'Final Exam' || selectedGoal === 'Mid Exam' || selectedGoal === 'Personal Study';
  const isExamGoal = selectedGoal === 'Exit Exam' || selectedGoal === 'Entrance Exam';

  // Derived: enabled days + total weekly hours
  const enabledDays = DAYS.filter((d) => weeklySchedule[d].enabled);
  const weeklyHours = enabledDays.reduce((sum, d) => {
    const s = weeklySchedule[d];
    const mins = (new Date(`2000-01-01T${s.end}`).getTime() - new Date(`2000-01-01T${s.start}`).getTime()) / 60000;
    return sum + Math.max(0, mins / 60);
  }, 0);
  const avgDailyHours = enabledDays.length > 0 ? Math.round((weeklyHours / enabledDays.length) * 10) / 10 : 2;

  const availableDays = Math.max(
    1,
    Math.ceil((new Date(endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  // Step 1: Check student profile for department
  useEffect(() => {
    async function checkProfile() {
      setLoading(true);
      try {
        const res = await apiClient.auth.getProfile();
        const profile = res.user || res;
        const dept = profile.department || profile.department_name;
        const deptId = profile.department_id;

        if (dept && deptId) {
          setStudentDept({ id: deptId, name: dept });
          setSelectedDepartment({ id: deptId, name: dept });
        }
      } catch {
        /* no profile or no department */
      } finally {
        setLoading(false);
      }
    }
    checkProfile();
  }, []);

  // Load blueprint when department is confirmed and goal is exam-based
  const loadBlueprint = useCallback(async (deptId: any) => {
    setLoadingBlueprint(true);
    setBlueprintError('');
    setBlueprintCourses([]);
    try {
      const treeRes = await apiClient.blueprint.getDepartmentTree(deptId);
      const blueprints = treeRes?.data || [];
      if (blueprints.length > 0 && blueprints[0].themes) {
        const courses: CourseItem[] = [];
        blueprints[0].themes.forEach((t: any) => {
          (t.courses || []).forEach((c: any) => {
            courses.push({
              id: c.id || c.name,
              name: c.name || 'Course',
              questions: Number(c.item_distribution?.total_items || 15),
              weight: Number(c.item_distribution?.total_items || 15),
              themes: t.courses || [],
            });
          });
        });
        if (courses.length > 0) {
          setBlueprintCourses(courses);
          setLoadingBlueprint(false);
          return;
        }
      }
    } catch (e) {
      setBlueprintError('Could not load blueprint data for this department.');
    }
    setLoadingBlueprint(false);
  }, []);

  // Load courses for course-specific goals
  const loadCourses = useCallback(async (deptId: any) => {
    setLoadingBlueprint(true);
    setBlueprintError('');
    try {
      const res = await apiClient.blueprint.getDepartmentTree(deptId);
      const blueprints = res?.data || [];
      if (blueprints.length > 0 && blueprints[0].themes) {
        const courses: CourseItem[] = [];
        blueprints[0].themes.forEach((t: any) => {
          (t.courses || []).forEach((c: any) => {
            const chapters = c.outcomes?.map((o: any) => ({
              id: o.chapter_id,
              name: o.chapter?.name || `Chapter ${o.chapter_id}`,
              topics: c.outcomes?.filter((oo: any) => oo.chapter_id === o.chapter_id)
                .map((oo: any) => ({ id: oo.topic_id, name: oo.topic?.name || `Topic ${oo.topic_id}` })) || [],
            })).filter((ch: any, i: number, arr: any[]) => arr.findIndex((x: any) => x.id === ch.id) === i) || [];
            courses.push({
              id: c.id || c.name,
              name: c.name || 'Course',
              questions: Number(c.item_distribution?.total_items || 15),
              weight: Number(c.item_distribution?.total_items || 15),
              themes: chapters,
            });
          });
        });
        if (courses.length > 0) {
          setBlueprintCourses(courses);
          setLoadingBlueprint(false);
          return;
        }
      }
    } catch (e) {
      setBlueprintError('Could not load course data for this department.');
    }
    setLoadingBlueprint(false);
  }, []);

  useEffect(() => {
    if (!selectedDepartment || step !== 3) return;
    if (isExamGoal) {
      loadBlueprint(selectedDepartment.id);
    } else if (isCourseSpecific) {
      loadCourses(selectedDepartment.id);
    }
  }, [selectedDepartment, step, isExamGoal, isCourseSpecific, loadBlueprint, loadCourses]);

  useEffect(() => {
    if (selectedCourse?.themes) {
      setCourseChapters(selectedCourse.themes);
    }
  }, [selectedCourse]);

  const handleGeneratePlan = async () => {
    setGenerating(true);
    setGenError('');
    setStep(5);

    for (let i = 0; i < PHASES.length; i++) {
      setGenPhase(i);
      await new Promise((r) => setTimeout(r, 700));
    }

    try {
      await studyPlanApi.createStudyPlan({
        goal_type: selectedGoal,
        department_id: selectedDepartment?.id || 1,
        department_name: selectedDepartment?.name || 'General',
        exam_type: selectedGoal,
        blueprint_id: selectedCourse?.id,
        chapter_name: selectedChapter || undefined,
        topic_name: selectedTopic || undefined,
        exam_date: endDate,
        daily_hours: avgDailyHours,
        weekly_schedule: weeklySchedule,
      });

      setGenerating(false);
      if (onCompleted) onCompleted();
      else router.push('/student/study-plan/today');
    } catch (err) {
      // Backend rejection (validation, 422, …) — show it instead of silently
      // navigating away. Network failures fall back client-side inside
      // createStudyPlan, so reaching this branch means the API answered.
      setGenerating(false);
      setGenError(err instanceof Error ? err.message : 'Could not create your study plan. Please try again.');
    }
  };

  const retryGenerate = () => {
    setGenError('');
    setStep(4);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-gray-100 p-16 text-center">
        <Loader2 className="w-10 h-10 text-[#594fb6] animate-spin mx-auto mb-4" />
        <p className="text-gray-500">Loading your profile...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#594fb6] via-indigo-600 to-[#7b6fd8] text-white p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-white/80">Step {Math.min(step, 5)} of 5</span>
            <h2 className="text-2xl font-extrabold mt-1">Create Your Study Plan</h2>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-amber-300" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={cn(
                'h-2 flex-1 rounded-full transition-all duration-500',
                s <= Math.min(step, 5) ? 'bg-amber-300' : 'bg-white/20'
              )}
            />
          ))}
        </div>
      </div>

      <div className="p-8">
        {/* STEP 1: Department */}
        {step === 1 && (
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">1. Your Department</h3>
            <p className="text-gray-500 text-sm mb-6">
              {studentDept
                ? 'We found your department from your profile. Confirm or change it.'
                : 'Select your department to get started.'}
            </p>

            {studentDept && !showDeptPicker && !deptConfirmed && (
              <div className="bg-gradient-to-br from-[#594fb6]/5 to-indigo-50 rounded-2xl border border-[#594fb6]/20 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-[#594fb6]/10 rounded-2xl flex items-center justify-center">
                    <Building2 className="w-7 h-7 text-[#594fb6]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Your Department</p>
                    <p className="text-lg font-bold text-gray-900 mt-0.5">{studentDept.name}</p>
                  </div>
                </div>
                <div className="flex gap-3 mt-5">
                  <button
                    onClick={() => {
                      setDeptConfirmed(true);
                      setSelectedDepartment(studentDept);
                      setStep(2);
                    }}
                    className="flex-1 px-4 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl transition-all shadow-lg shadow-[#594fb6]/20"
                  >
                    <Check className="w-4 h-4 inline mr-2" />
                    Yes, continue with {studentDept.name}
                  </button>
                  <button
                    onClick={() => setShowDeptPicker(true)}
                    className="px-4 py-3 border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold rounded-xl transition-all text-sm"
                  >
                    Change
                  </button>
                </div>
              </div>
            )}

            {(showDeptPicker || !studentDept || deptConfirmed === false && showDeptPicker) && (
              <DepartmentSelector
                selectedId={selectedDepartment?.id ?? null}
                onSelect={(dept) => setSelectedDepartment(dept)}
              />
            )}

            <div className="mt-8 flex justify-end">
              <button
                onClick={() => {
                  if (!studentDept && !selectedDepartment) return;
                  if (showDeptPicker && selectedDepartment) {
                    setDeptConfirmed(true);
                  }
                  setStep(2);
                }}
                disabled={!selectedDepartment}
                className="px-6 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-[#594fb6]/20 disabled:opacity-50"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Goal */}
        {step === 2 && (
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">2. Study Purpose</h3>
            <p className="text-gray-500 text-sm mb-6">What are you preparing for?</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {GOALS.map((goal) => {
                const Icon = goal.icon;
                const isSelected = selectedGoal === goal.id;
                return (
                  <button
                    key={goal.id}
                    onClick={() => setSelectedGoal(goal.id)}
                    className={cn(
                      'flex items-start gap-4 p-5 rounded-2xl border text-left transition-all',
                      isSelected
                        ? 'bg-[#594fb6]/5 border-[#594fb6] ring-2 ring-[#594fb6]/20 shadow-md'
                        : 'bg-white border-gray-200 hover:border-[#594fb6]/40'
                    )}
                  >
                    <div
                      className={cn(
                        'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
                        isSelected ? 'bg-[#594fb6] text-white' : 'bg-gray-100 text-gray-600'
                      )}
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

            <div className="mt-8 flex justify-between">
              <button
                onClick={() => setStep(1)}
                className="px-5 py-3 border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold rounded-xl flex items-center gap-2 transition-all text-sm"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!selectedGoal}
                className="px-6 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-[#594fb6]/20 disabled:opacity-50"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Blueprint / Course Selection */}
        {step === 3 && (
          <div>
            {isExamGoal && (
              <>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xl font-bold text-gray-900">3. Exam Blueprint</h3>
                  <span className="px-3 py-1 bg-[#594fb6]/10 text-[#594fb6] rounded-full text-xs font-bold">
                    {selectedDepartment?.name}
                  </span>
                </div>
                <p className="text-gray-500 text-sm mb-6">
                  Official exam blueprint courses that will guide your study.
                </p>

                {loadingBlueprint && (
                  <div className="py-16 text-center">
                    <Loader2 className="w-8 h-8 text-[#594fb6] animate-spin mx-auto mb-3" />
                    <p className="text-sm text-gray-500">Loading blueprint for {selectedGoal}...</p>
                  </div>
                )}

                {!loadingBlueprint && blueprintError && (
                  <div className="py-12 text-center bg-red-50 rounded-2xl border border-red-200">
                    <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-3" />
                    <h4 className="text-lg font-bold text-red-800 mb-2">Blueprint Not Available</h4>
                    <p className="text-sm text-red-600 max-w-md mx-auto">
                      We don&apos;t have a {selectedGoal} blueprint for <strong>{selectedDepartment?.name}</strong> yet.
                      Please wait — our team is working on adding it soon.
                    </p>
                    <button
                      onClick={() => setStep(2)}
                      className="mt-6 px-5 py-2.5 bg-white border border-red-300 text-red-700 rounded-xl text-sm font-bold hover:bg-red-50 transition-colors"
                    >
                      Go Back & Choose Different Goal
                    </button>
                  </div>
                )}

                {!loadingBlueprint && !blueprintError && blueprintCourses.length > 0 && (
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
              </>
            )}

            {isCourseSpecific && (
              <>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xl font-bold text-gray-900">3. Select Course</h3>
                  <span className="px-3 py-1 bg-[#594fb6]/10 text-[#594fb6] rounded-full text-xs font-bold">
                    {selectedDepartment?.name}
                  </span>
                </div>
                <p className="text-gray-500 text-sm mb-4">
                  Choose the course you want to study{selectedGoal === 'Personal Study' ? '' : ` for ${selectedGoal}`}.
                </p>

                {loadingBlueprint && (
                  <div className="py-16 text-center">
                    <Loader2 className="w-8 h-8 text-[#594fb6] animate-spin mx-auto mb-3" />
                    <p className="text-sm text-gray-500">Loading courses...</p>
                  </div>
                )}

                {!loadingBlueprint && blueprintCourses.length > 0 && !selectedCourse && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                    {blueprintCourses.map((course) => (
                      <button
                        key={String(course.id)}
                        onClick={() => setSelectedCourse(course)}
                        className="flex items-center gap-3 p-4 rounded-2xl border border-gray-200 hover:border-[#594fb6]/40 text-left transition-all"
                      >
                        <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center shrink-0">
                          <BookOpen className="w-5 h-5 text-gray-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-gray-900 text-sm truncate">{course.name}</h4>
                          <p className="text-xs text-gray-500">{course.questions} questions</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {!loadingBlueprint && !blueprintError && blueprintCourses.length === 0 && (
                  <div className="py-12 text-center bg-amber-50 rounded-2xl border border-amber-200">
                    <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto mb-3" />
                    <h4 className="text-lg font-bold text-amber-800 mb-2">No Courses Available</h4>
                    <p className="text-sm text-amber-600">
                      No courses found for this department. Please try a different department.
                    </p>
                  </div>
                )}

                {selectedCourse && (
                  <div className="mt-4">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="px-3 py-1 bg-[#594fb6]/10 text-[#594fb6] rounded-full text-sm font-bold">
                        {selectedCourse.name}
                      </span>
                      <button
                        onClick={() => { setSelectedCourse(null); setSelectedChapter(''); setSelectedTopic(''); }}
                        className="text-xs text-gray-500 hover:text-[#594fb6] underline"
                      >
                        Change
                      </button>
                    </div>

                    {courseChapters.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold text-gray-700 mb-2">Do you want to focus on a specific chapter?</p>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          <button
                            onClick={() => { setSelectedChapter(''); setSelectedTopic(''); }}
                            className={cn(
                              'w-full text-left px-4 py-2.5 rounded-xl border text-sm font-medium transition-all',
                              !selectedChapter
                                ? 'bg-[#594fb6]/5 border-[#594fb6] text-[#594fb6]'
                                : 'border-gray-200 text-gray-600 hover:border-gray-300'
                            )}
                          >
                            All Chapters (Full Course)
                          </button>
                          {courseChapters.map((ch: any, i: number) => (
                            <button
                              key={i}
                              onClick={() => { setSelectedChapter(ch.name); setSelectedTopic(''); }}
                              className={cn(
                                'w-full text-left px-4 py-2.5 rounded-xl border text-sm font-medium transition-all',
                                selectedChapter === ch.name
                                  ? 'bg-[#594fb6]/5 border-[#594fb6] text-[#594fb6]'
                                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
                              )}
                            >
                              {ch.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedChapter && courseChapters.find((ch: any) => ch.name === selectedChapter)?.topics?.length > 0 && (
                      <div className="mt-4">
                        <p className="text-sm font-semibold text-gray-700 mb-2">Select a specific topic?</p>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                          <button
                            onClick={() => setSelectedTopic('')}
                            className={cn(
                              'w-full text-left px-4 py-2.5 rounded-xl border text-sm font-medium transition-all',
                              !selectedTopic
                                ? 'bg-[#594fb6]/5 border-[#594fb6] text-[#594fb6]'
                                : 'border-gray-200 text-gray-600 hover:border-gray-300'
                            )}
                          >
                            All Topics in {selectedChapter}
                          </button>
                          {courseChapters.find((ch: any) => ch.name === selectedChapter)?.topics?.map((t: any, i: number) => (
                            <button
                              key={i}
                              onClick={() => setSelectedTopic(t.name)}
                              className={cn(
                                'w-full text-left px-4 py-2.5 rounded-xl border text-sm font-medium transition-all',
                                selectedTopic === t.name
                                  ? 'bg-[#594fb6]/5 border-[#594fb6] text-[#594fb6]'
                                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
                              )}
                            >
                              {t.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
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
                disabled={isExamGoal ? blueprintCourses.length === 0 && !loadingBlueprint && !blueprintError : !selectedCourse}
                className="px-6 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-[#594fb6]/20 disabled:opacity-50"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Weekly Schedule */}
        {step === 4 && (
          <div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">4. Your Weekly Schedule</h3>
            <p className="text-gray-500 text-sm mb-6">
              Pick which days you&apos;re available and what hours you can study each day.
            </p>

            {/* Days of the Week */}
            <div className="mb-6">
              <label className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#594fb6]" />
                Available Days
              </label>
              <div className="grid grid-cols-7 gap-2">
                {DAYS.map((day) => {
                  const slot = weeklySchedule[day];
                  return (
                    <button
                      key={day}
                      onClick={() => setWeeklySchedule((prev) => ({
                        ...prev,
                        [day]: { ...prev[day], enabled: !prev[day].enabled },
                      }))}
                      className={cn(
                        'p-3 rounded-2xl border text-center transition-all',
                        slot.enabled
                          ? 'bg-[#594fb6]/5 border-[#594fb6] ring-2 ring-[#594fb6]/20 shadow-md'
                          : 'border-gray-200 hover:border-[#594fb6]/40'
                      )}
                    >
                      <span className={cn(
                        'text-xs font-bold block',
                        slot.enabled ? 'text-[#594fb6]' : 'text-gray-500'
                      )}>
                        {day.slice(0, 3)}
                      </span>
                      <span className={cn(
                        'w-5 h-5 rounded-full border-2 flex items-center justify-center mx-auto mt-2 transition-all',
                        slot.enabled
                          ? 'bg-[#594fb6] border-[#594fb6]'
                          : 'border-gray-300'
                      )}>
                        {slot.enabled && <Check className="w-3 h-3 text-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time Slots for Enabled Days */}
            {enabledDays.length > 0 && (
              <div className="mb-6">
                <label className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#594fb6]" />
                  Study Hours per Day
                </label>
                <div className="space-y-3">
                  {enabledDays.map((day) => {
                    const slot = weeklySchedule[day];
                    const mins = (new Date(`2000-01-01T${slot.end}`).getTime() - new Date(`2000-01-01T${slot.start}`).getTime()) / 60000;
                    const hours = Math.max(0, mins / 60);
                    return (
                      <div
                        key={day}
                        className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100"
                      >
                        <span className="w-24 font-bold text-sm text-gray-900 shrink-0">{day}</span>
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="time"
                            value={slot.start}
                            onChange={(e) => setWeeklySchedule((prev) => ({
                              ...prev,
                              [day]: { ...prev[day], start: e.target.value },
                            }))}
                            className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 focus:border-[#594fb6]"
                          />
                          <span className="text-gray-400 text-sm font-medium">to</span>
                          <input
                            type="time"
                            value={slot.end}
                            onChange={(e) => setWeeklySchedule((prev) => ({
                              ...prev,
                              [day]: { ...prev[day], end: e.target.value },
                            }))}
                            className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 focus:border-[#594fb6]"
                          />
                        </div>
                        <span className={cn(
                          'px-3 py-1 rounded-full text-xs font-bold shrink-0',
                          hours >= 2 ? 'bg-[#594fb6]/10 text-[#594fb6]' : 'bg-amber-100 text-amber-700'
                        )}>
                          {hours}h
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {enabledDays.length === 0 && (
              <div className="py-8 text-center bg-amber-50 rounded-2xl border border-amber-200 mb-6">
                <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-2" />
                <p className="text-sm text-amber-700 font-medium">Select at least one day to continue.</p>
              </div>
            )}

            {/* End Date */}
            <div className="mb-6">
              <label className="text-sm font-semibold text-gray-700 mb-3 block flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#594fb6]" />
                Study Until (End Date)
              </label>
              <input
                type="date"
                value={endDate}
                min={new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full md:w-auto px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 focus:border-[#594fb6]"
              />
            </div>

            {/* Summary */}
            <div className="bg-gradient-to-br from-[#594fb6]/5 to-indigo-50 rounded-2xl border border-[#594fb6]/20 p-5">
              <h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Target className="w-4 h-4 text-[#594fb6]" />
                Weekly Study Summary
              </h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">Department:</span>
                  <span className="ml-2 font-semibold text-gray-900">{selectedDepartment?.name}</span>
                </div>
                <div>
                  <span className="text-gray-500">Goal:</span>
                  <span className="ml-2 font-semibold text-gray-900">{selectedGoal}</span>
                </div>
                <div>
                  <span className="text-gray-500">Days/Week:</span>
                  <span className="ml-2 font-semibold text-gray-900">{enabledDays.length} days</span>
                </div>
                <div>
                  <span className="text-gray-500">Weekly Hours:</span>
                  <span className="ml-2 font-semibold text-gray-900">{weeklyHours}h total</span>
                </div>
                <div>
                  <span className="text-gray-500">Avg/Day:</span>
                  <span className="ml-2 font-semibold text-gray-900">{avgDailyHours}h</span>
                </div>
                <div>
                  <span className="text-gray-500">Duration:</span>
                  <span className="ml-2 font-semibold text-gray-900">{availableDays} days</span>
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
                disabled={enabledDays.length === 0}
                className="px-8 py-3 bg-gradient-to-r from-[#594fb6] to-[#7b6fd8] hover:from-[#4a409d] hover:to-[#6a5fc7] text-white font-bold rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-[#594fb6]/20 disabled:opacity-50"
              >
                <Zap className="w-5 h-5" />
                Generate My Study Plan
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Generating */}
        {step === 5 && generating && (
          <div className="py-16 text-center">
            <div className="w-20 h-20 bg-[#594fb6]/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Loader2 className="w-10 h-10 text-[#594fb6] animate-spin" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Generating Your Study Plan</h3>
            <div className="max-w-md mx-auto space-y-3">
              {PHASES.map((phase, i) => (
                <div
                  key={i}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-500',
                    i === genPhase
                      ? 'bg-[#594fb6]/10 text-[#594fb6] font-bold'
                      : i < genPhase
                        ? 'bg-green-50 text-green-700'
                        : 'bg-gray-50 text-gray-400'
                  )}
                >
                  {i < genPhase ? (
                    <Check className="w-5 h-5 text-green-500 shrink-0" />
                  ) : i === genPhase ? (
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-gray-300 shrink-0" />
                  )}
                  <span className="text-sm">{phase}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 5: Generation error */}
        {step === 5 && !generating && genError && (
          <div className="py-14 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-3xl flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">We couldn&apos;t create your study plan</h3>
            <p className="text-sm text-red-600 max-w-md mx-auto mb-6">{genError}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={retryGenerate}
                className="px-5 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold rounded-xl text-sm transition-colors"
              >
                ← Back to Schedule
              </button>
              <button
                onClick={handleGeneratePlan}
                className="px-5 py-2.5 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl text-sm transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
