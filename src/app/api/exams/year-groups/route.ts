import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { API_BASE_URL } from "@shared/lib/config";
import { getUserBySessionToken } from "@shared/lib/auth/server";

const BASE_URL = API_BASE_URL;

/**
 * GET /api/exams/year-groups
 *
 * Returns the authenticated student's department-specific academic-year
 * groups with eligible exam counts, plus an unclassified (year not specified)
 * count.
 *
 * Department filtering happens server-side: the department is resolved from
 * the session cookie, never from a client-supplied parameter. Only exams
 * belonging to the student's registered department are counted.
 */
export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get("ofijan_token")?.value;

  // Guests and users without a department get no year groups.
  if (!token) {
    return NextResponse.json({ years: [], unclassifiedCount: 0 });
  }

  let user;
  try {
    user = await getUserBySessionToken(token);
  } catch {
    return NextResponse.json({ years: [], unclassifiedCount: 0 });
  }

  if (!user || !user.department_id) {
    return NextResponse.json({ years: [], unclassifiedCount: 0 });
  }

  const deptId = String(user.department_id);

  // Fetch the department's exams from the backend. The v1 department endpoint
  // returns the department with its exams relation — only this department's
  // exams ever cross the boundary, so no other department's metadata leaks.
  let exams: any[] = [];
  try {
    const res = await fetch(`${BASE_URL}/v1/departments/${deptId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (res.ok) {
      const data = await res.json();
      const dept = data.data || data;
      const rawExams = Array.isArray(dept.exams) ? dept.exams : [];
      exams = rawExams;
    }
  } catch {
    // Fall through — return empty result rather than leaking data.
  }

  // Group by academic year. Only confirmed years get a card; null/empty
  // academic_year values are counted separately as unclassified.
  const yearMap = new Map<string, number>();
  let unclassifiedCount = 0;

  for (const exam of exams) {
    const examDeptId = exam.department_id ?? exam.department?.id;
    // Department isolation: skip any exam that doesn't belong to the user's
    // department (defence in depth, in case the backend returns foreign rows).
    if (examDeptId != null && String(examDeptId) !== deptId) continue;

    const rawYear =
      exam.academic_year != null && String(exam.academic_year).trim() !== ""
        ? String(exam.academic_year).trim()
        : null;

    if (rawYear === null) {
      unclassifiedCount++;
      continue;
    }

    const key = rawYear;
    yearMap.set(key, (yearMap.get(key) || 0) + 1);
  }

  // Sort newest to oldest (numeric descending).
  const years = Array.from(yearMap.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => Number(b.year) - Number(a.year) || b.year.localeCompare(a.year));

  return NextResponse.json(
    { years, unclassifiedCount },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
