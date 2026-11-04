import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { API_BASE_URL } from "@shared/lib/config";
import { getUserBySessionToken } from "@shared/lib/auth/server";

const BASE_URL = API_BASE_URL;

const DEFAULT_PER_PAGE = 12;

function getExamType(exam: any): "Model Exam" | "Exit Exam" {
  const typeFields = [
    exam.exam_type,
    exam.type,
    exam.examType,
    exam.category_type,
  ];
  for (const tf of typeFields) {
    if (typeof tf === "string" && tf.trim()) {
      const t = tf.trim().toLowerCase();
      if (t.includes("model")) return "Model Exam";
      if (t.includes("exit")) return "Exit Exam";
    }
  }
  const cat = exam.category;
  if (cat && typeof cat === "object") {
    const catName = (cat.name || cat.category_name || "").toString().toLowerCase();
    if (catName.includes("model")) return "Model Exam";
    if (catName.includes("exit")) return "Exit Exam";
  }
  if (typeof cat === "string") {
    const c = cat.toLowerCase();
    if (c.includes("model")) return "Model Exam";
    if (c.includes("exit")) return "Exit Exam";
  }
  const title = (exam.exam_title || exam.title || exam.name || exam.topic || "").toString().toLowerCase();
  if (title.includes("model")) return "Model Exam";
  if (title.includes("exit")) return "Exit Exam";
  return "Exit Exam";
}

function slimExam(raw: any): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;

  const departmentData = raw.department;
  const categoryData = raw.category;

  let departmentName: string | null = null;
  let departmentId: string | number | null = null;
  if (departmentData && typeof departmentData === "object") {
    departmentName = departmentData.name || null;
    departmentId = departmentData.id ?? null;
  }
  if (!departmentId && raw.department_id != null) departmentId = raw.department_id;
  if (!departmentName && raw.department_name) departmentName = String(raw.department_name);

  let categoryName: string | null = null;
  let categoryId: string | number | null = null;
  if (typeof categoryData === "string") {
    categoryName = categoryData;
  } else if (categoryData && typeof categoryData === "object") {
    categoryName = categoryData.name || categoryData.category_name || null;
    categoryId = categoryData.id ?? null;
  }
  if (!categoryName && raw.category_name) categoryName = String(raw.category_name);
  if (!categoryId && raw.category_id != null) categoryId = raw.category_id;

  const academicYearRaw =
    raw.academic_year != null && String(raw.academic_year).trim() !== ""
      ? String(raw.academic_year).trim()
      : null;

  return {
    id: raw.id ?? raw.exam_id,
    name: raw.exam_title ?? raw.name ?? raw.title ?? `Exam #${raw.id}`,
    exam_title: raw.exam_title ?? raw.name ?? null,
    category: categoryName,
    category_name: categoryName,
    category_id: categoryId,
    topic: raw.topic ?? raw.exam_type ?? "General",
    academicYear: academicYearRaw,
    academic_year: academicYearRaw,
    year: raw.year ?? null,
    departmentName,
    department_id: departmentId,
    departmentId,
    department: departmentName ? { id: departmentId, name: departmentName } : undefined,
    isPremium: Boolean(raw.is_premium ?? raw.isPremium ?? false),
    is_premium: Boolean(raw.is_premium ?? raw.isPremium ?? false),
    audience: raw.audience ?? null,
    total_time: raw.total_time ?? null,
    duration: Number(raw.duration ?? raw.total_time ?? 0) || null,
    totalQuestions: Number(
      raw.questions_count ?? raw.question_count ?? raw.totalQuestions ?? raw.total_questions ?? 0,
    ) || null,
    questions_count: raw.questions_count ?? raw.question_count ?? null,
  };
}

export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get("ofijan_token")?.value;

  if (!token) {
    return NextResponse.json(
      { success: false, message: "Authentication required", exams: [], pagination: null },
      { status: 401 },
    );
  }

  let user;
  try {
    user = await getUserBySessionToken(token);
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid session", exams: [], pagination: null },
      { status: 401 },
    );
  }

  if (!user || !user.department_id) {
    return NextResponse.json(
      { success: false, message: "Department required", exams: [], pagination: null },
      { status: 403 },
    );
  }

  const deptId = String(user.department_id);
  const { searchParams } = new URL(req.url);
  const requestedYear = searchParams.get("year");
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const perPage = Math.max(1, Number(searchParams.get("per_page")) || DEFAULT_PER_PAGE);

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
    } else {
      return NextResponse.json(
        { success: false, message: "Unable to load department exams", exams: [], pagination: null },
        { status: res.status },
      );
    }
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to load department exams", exams: [], pagination: null },
      { status: 502 },
    );
  }

  const normalized = exams
    .map((raw) => slimExam(raw))
    .filter(Boolean) as Record<string, unknown>[];

  let filtered = normalized.filter((exam) => {
    const examDeptId = exam.department_id ?? exam.departmentId;
    if (examDeptId != null && String(examDeptId) !== deptId) return false;

    const isUnknown = requestedYear === "unknown" || requestedYear === "__none__";
    if (isUnknown) {
      const rawYear = exam.academic_year ?? exam.academicYear ?? exam.year;
      return rawYear == null || String(rawYear).trim() === "";
    }

    const rawYear = exam.academic_year ?? exam.academicYear ?? exam.year;
    if (rawYear == null || String(rawYear).trim() === "") return false;
    return String(rawYear).trim() === String(requestedYear).trim();
  });

  const total = filtered.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(page, lastPage);
  const start = (currentPage - 1) * perPage;
  const pageItems = filtered.slice(start, start + perPage);

  return NextResponse.json(
    {
      success: true,
      exams: pageItems,
      total,
      pagination: {
        total,
        per_page: perPage,
        current_page: currentPage,
        last_page: lastPage,
      },
      department_id: deptId,
      year: requestedYear,
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
