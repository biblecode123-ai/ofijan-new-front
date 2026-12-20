/**
 * Apply student-department isolation only to department-first exam categories.
 *
 * Exit Exam and COC are browsed through a student's department. GAT/NGAT and
 * other shared categories are not: many valid exams have no department_id or
 * belong to another institution, and must remain visible to every student.
 */
export function filterCategoryExamsForStudent<T extends { departmentId?: string | number }>(
  exams: T[],
  isDepartmentScopedCategory: boolean,
  userDepartmentId?: string | number | null,
): T[] {
  if (!isDepartmentScopedCategory || userDepartmentId == null || userDepartmentId === "") {
    return exams;
  }

  return exams.filter(
    (exam) => String(exam.departmentId ?? "") === String(userDepartmentId),
  );
}
