import type { StudyPlan, StudyPlanTask } from "@shared/lib/apiTypes";

export interface StudyPlanState {
  activePlan: StudyPlan | null;
  tasks: StudyPlanTask[];
  loading: boolean;
  error: string | null;
  selectedGoal: string | null;
  selectedDepartment: { id: string | number; name: string; courseCount?: number } | null;
  selectedBlueprint: { id: string | number; courses: { name: string; questions: number }[] } | null;
  examDate: string;
  dailyHours: number;
}

/** Priority Score = Blueprint Weight * 2.0 + Course Importance * 1.5 + Student Weakness * 3.0 + Time Urgency */
export function calculateTopicPriorityScore(
  blueprintWeight: number,
  courseImportance: number,
  studentWeaknessScore: number,
  daysRemaining: number
): number {
  const timeUrgency = Math.max(1, 100 - daysRemaining);
  return (
    blueprintWeight * 2.0 +
    courseImportance * 1.5 +
    studentWeaknessScore * 3.0 +
    timeUrgency * 1.0
  );
}

export function sortTopicsByPriority<T extends { weight: number; importance?: number; weakness?: number }>(
  topics: T[],
  daysRemaining: number
): T[] {
  return [...topics].sort((a, b) => {
    const scoreA = calculateTopicPriorityScore(a.weight, a.importance || 5, a.weakness || 0, daysRemaining);
    const scoreB = calculateTopicPriorityScore(b.weight, b.importance || 5, b.weakness || 0, daysRemaining);
    return scoreB - scoreA;
  });
}
