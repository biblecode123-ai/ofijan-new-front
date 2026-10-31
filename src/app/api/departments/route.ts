import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL } from '@shared/lib/config';
import { KNOWN_BLUEPRINT_DEPARTMENT_IDS } from '@features/blueprint/constants';

const BASE_URL = API_BASE_URL;

/**
 * Field allowlist for exams crossing into the browser.
 *
 * The backend's exams relation serializes every column (timestamps,
 * deleted_at, real_exam_settings JSON, password hashes are hidden server-side
 * but the rest is dead weight) — while the client reads only the fields the
 * shared mapRawExams() consumes. Whitelisting here keeps the RSC/fetch
 * payload small and the API contract explicit.
 */
function slimExam(raw: any): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  return {
    id: raw.id,
    exam_title: raw.exam_title ?? raw.name ?? null,
    academic_year: raw.academic_year ?? null,
    year: raw.year ?? null,
    is_premium: raw.is_premium ?? raw.isPremium ?? false,
    audience: raw.audience ?? null,
    questions_count: raw.questions_count ?? raw.question_count ?? null,
    total_time: raw.total_time ?? null,
    department_id: raw.department_id ?? raw.department?.id ?? null,
    department: raw.department ? { id: raw.department.id, name: raw.department.name } : undefined,
    category_id: raw.category_id ?? raw.category?.id ?? null,
    category: raw.category ? { id: raw.category.id, name: raw.category.name } : undefined,
  };
}

/** Field allowlist for department objects crossing into the browser. */
function slimDepartment(raw: any): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const college = raw.college
    ? {
        id: raw.college.id,
        name: raw.college.name,
        abbreviation: raw.college.abbreviation ?? null,
      }
    : null;
  const category = raw.examCategory ?? raw.exam_category ?? null;
  const exams = Array.isArray(raw.exams)
    ? raw.exams.map(slimExam).filter(Boolean)
    : undefined;

  return {
    id: raw.id,
    name: raw.name,
    abbreviation: raw.abbreviation ?? null,
    college,
    exam_category_id: raw.exam_category_id ?? category?.id ?? raw.category_id ?? null,
    category_id: raw.category_id ?? raw.exam_category_id ?? null,
    exam_category: category ? { id: category.id, name: category.name, slug: category.slug ?? null } : null,
    exams_count: raw.exams_count ?? (exams ? exams.length : undefined),
    questions_count: raw.questions_count ?? null,
    materials_count: raw.materials_count ?? null,
    blueprints_count: raw.blueprints_count != null ? Number(raw.blueprints_count) : (KNOWN_BLUEPRINT_DEPARTMENT_IDS.has(Number(raw.id)) ? 1 : 0),
    // Premium-ready decoration (backend dept-list): available-question pool
    // for the department + the configured threshold + the eligibility flag.
    // Absent on endpoints that don't decorate (optional fields, not nulls).
    ...(raw.premium_available_questions != null ? { premium_available_questions: raw.premium_available_questions } : {}),
    ...(raw.premium_min_questions != null ? { premium_min_questions: raw.premium_min_questions } : {}),
    ...(typeof raw.premium_eligible === 'boolean' ? { premium_eligible: raw.premium_eligible } : {}),
    ...(exams ? { exams } : {}),
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Forward the caller's bearer token so the backend applies the SAME
    // department isolation to this server-side fetch. Without it every proxy
    // request looked like a guest and the API could not scope the response.
    const authorization = request.headers.get('authorization');
    const authHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authorization) authHeaders.Authorization = authorization;

    if (id) {
      // Fetch specific department. The v1 endpoint is tried FIRST: it returns
      // the department WITH its exams (including `academic_year`), which the
      // dept-list fallback lacks — dept-list entries have no `exams` relation,
      // so preferring it would push every department page into the
      // category-pool fallback (the whole category's exam pool, other
      // departments' exams included).
      let response: Response | null = null;
      try {
        response = await fetch(`${BASE_URL}/v1/departments/${id}`, {
          headers: authHeaders,
          cache: 'no-store',
        });
      } catch { /* network error */ }

      // If the v1 endpoint fails, fall back to the legacy public endpoint and
      // then the dept-list (dept metadata only, no exams).
      if (!response || !response.ok) {
        try {
          response = await fetch(`${BASE_URL}/departments/${id}`, {
            headers: authHeaders,
            cache: 'no-store',
          });
        } catch { /* network error */ }
      }

      if (!response || !response.ok) {
        try {
          const listResponse = await fetch(`${BASE_URL}/dept-list`, {
            headers: {
              'Content-Type': 'application/json',
            },
            cache: 'no-store',
          });

          if (listResponse.ok) {
            const listData = await listResponse.json();
            const departments = listData.data || listData;
            const department = Array.isArray(departments)
              ? departments.find((d: any) => String(d.id) === String(id))
              : null;

            if (department) {
              return NextResponse.json({ data: slimDepartment(department) });
            }
          }
        } catch { /* fall through */ }

        // Last resort: scan allexams for exams belonging to this department and
        // reconstruct the department object from embedded exam data.
        // This handles departments that exist in the backend but are not in the
        // public dept-list (e.g. newly created departments like id=89).
        try {
          const allexamsResponse = await fetch(`${BASE_URL}/v1/allexams?page=1`, {
            headers: { 'Content-Type': 'application/json' },
            cache: 'no-store',
          });
          if (allexamsResponse.ok) {
            const allexamsData = await allexamsResponse.json();
            const exams: any[] = allexamsData?.data ?? (Array.isArray(allexamsData) ? allexamsData : []);
            const matchingExam = exams.find((e: any) => {
              const examDeptId = e.department?.id ?? e.department_id;
              return String(examDeptId) === String(id);
            });
            if (matchingExam?.department) {
              return NextResponse.json({ data: slimDepartment(matchingExam.department) });
            }
          }
        } catch { /* ignore */ }

        return NextResponse.json({ data: null }, { status: 404 });
      }

      const data = await response.json();
      return NextResponse.json({ data: slimDepartment(data.data || data) });
    } else {
      // Fetch department list (server-side filtered + paginated).
      // The backend /dept-list endpoint ignores page/per_page params and
      // returns the full list, so slicing happens here in the proxy — the
      // browser only ever receives one page of departments.
      let response: Response | null = null;
      try {
        response = await fetch(`${BASE_URL}/dept-list`, {
          headers: {
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });
      } catch { /* network error */ }

      if (!response || !response.ok) {
        return NextResponse.json({ data: [] }, { status: response?.status || 502 });
      }

      const data = await response.json();
      let departments = Array.isArray(data) ? data : (data.data || []);

      // Optional filters (applied before pagination so counts stay accurate)
      const categoryId = searchParams.get('exam_category_id') || searchParams.get('category_id');
      if (categoryId) {
        departments = departments.filter(
          (d: any) =>
            String(d.exam_category_id ?? d.category_id ?? '') === String(categoryId),
        );
      }

      const q = (searchParams.get('q') || '').trim().toLowerCase();
      if (q) {
        departments = departments.filter((d: any) =>
          String(d.name || '').toLowerCase().includes(q),
        );
      }

      // Filter: only depts that have exams (blueprint data)
      if (searchParams.get('has_exams') === '1') {
        departments = departments.filter(
          (d: any) => (d.exams_count ?? d.exams?.length ?? 0) > 0,
        );
      }

      // Filter: only depts that have study materials (short notes)
      if (searchParams.get('has_materials') === '1') {
        departments = departments.filter(
          (d: any) => (d.materials_count ?? 0) > 0,
        );
      }

      // Filter: only depts that have official blueprints
      if (searchParams.get('has_blueprints') === '1') {
        departments = departments.filter((d: any) => {
          if (d.blueprints_count != null) {
            return Number(d.blueprints_count) > 0;
          }
          return KNOWN_BLUEPRINT_DEPARTMENT_IDS.has(Number(d.id));
        });
      }

      const perPageRaw = searchParams.get('per_page');
      if (perPageRaw === null) {
        // Backward compatible: no per_page → return the full (filtered) list.
        const slimList = departments.map(slimDepartment);
        return NextResponse.json({
          data: slimList,
          pagination: {
            total: slimList.length,
            per_page: slimList.length,
            current_page: 1,
            last_page: 1,
          },
        });
      }

      const perPage = Math.max(1, Number(perPageRaw) || 10);
      const total = departments.length;
      const lastPage = Math.max(1, Math.ceil(total / perPage));
      const page = Math.max(1, Number(searchParams.get('page')) || 1);
      const currentPage = Math.min(page, lastPage);
      const start = (currentPage - 1) * perPage;
      const pageItems = departments.slice(start, start + perPage);

      return NextResponse.json({
        data: pageItems.map(slimDepartment),
        pagination: {
          total,
          per_page: perPage,
          current_page: currentPage,
          last_page: lastPage,
        },
      });
    }
  } catch {
    return NextResponse.json({ data: [] }, { status: 500 });
  }
}
