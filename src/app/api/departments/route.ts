import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL } from '@shared/lib/config';

const BASE_URL = API_BASE_URL;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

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
          headers: {
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });
      } catch { /* network error */ }

      // If the v1 endpoint fails, fall back to the legacy public endpoint and
      // then the dept-list (dept metadata only, no exams).
      if (!response || !response.ok) {
        try {
          response = await fetch(`${BASE_URL}/departments/${id}`, {
            headers: {
              'Content-Type': 'application/json',
            },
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
              return NextResponse.json({ data: department });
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
              return NextResponse.json({ data: matchingExam.department });
            }
          }
        } catch { /* ignore */ }

        return NextResponse.json({ data: null }, { status: 404 });
      }

      const data = await response.json();
      return NextResponse.json({ data: data.data || data });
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

      const perPageRaw = searchParams.get('per_page');
      if (perPageRaw === null) {
        // Backward compatible: no per_page → return the full (filtered) list.
        return NextResponse.json({
          data: departments,
          pagination: {
            total: departments.length,
            per_page: departments.length,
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
        data: pageItems,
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
