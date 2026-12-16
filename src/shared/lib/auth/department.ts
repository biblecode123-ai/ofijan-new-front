import "server-only";
import { API_BASE_URL } from '../config';
import { getUserBySessionToken } from './server';

export async function checkDepartmentAccess(
  token: string | null,
  resourceDepartmentId: number | string | null | undefined
): Promise<{ allowed: boolean; reason?: string }> {
  if (!token) {
    return { allowed: true }; // Rely on backend for public/guest access
  }

  // Need full user profile for department_id
  const user = await getUserBySessionToken(token);
  if (!user) {
    return { allowed: true }; 
  }

  if (resourceDepartmentId === null || resourceDepartmentId === undefined) {
    return { allowed: true }; // Content not scoped to a department
  }

  if (!user.department_id) {
    // User hasn't selected a department. Access should probably be denied 
    // for department-specific content.
    return { allowed: false, reason: "DEPARTMENT_REQUIRED" };
  }

  if (String(user.department_id) !== String(resourceDepartmentId)) {
    return { allowed: false, reason: "WRONG_DEPARTMENT" };
  }

  return { allowed: true };
}
