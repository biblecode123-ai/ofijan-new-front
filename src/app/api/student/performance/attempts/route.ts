import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_URL } from '@shared/lib/config';
import {
  normalizeAttempt,
  computeAttemptOverview,
  type AttemptRow,
} from '@shared/lib/realExamReportService';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  let authHeader = req.headers.get('authorization');
  if (!authHeader) {
    const cookieToken = req.cookies.get('ofijan_token')?.value || req.cookies.get('token')?.value;
    if (cookieToken) {
      authHeader = `Bearer ${cookieToken}`;
    }
  }

  if (!authHeader) {
    return NextResponse.json(
      { success: false, message: 'Authentication required.' },
      { status: 401 }
    );
  }

  const url = new URL(req.url);
  const search = url.searchParams.get('search')?.toLowerCase().trim() || '';
  const statusFilter = url.searchParams.get('status')?.toLowerCase().trim() || 'all';
  const typeFilter = url.searchParams.get('type')?.toLowerCase().trim() || 'all';
  const categoryFilter = url.searchParams.get('category')?.toLowerCase().trim() || '';
  const departmentFilter = url.searchParams.get('department')?.toLowerCase().trim() || '';
  const page = Math.max(1, Number(url.searchParams.get('page') || 1));
  const perPage = Math.min(50, Math.max(5, Number(url.searchParams.get('per_page') || 10)));
  const startDate = url.searchParams.get('start_date');
  const endDate = url.searchParams.get('end_date');

  let rawAttempts: Record<string, unknown>[] = [];

  try {
    const requestAttempts = async (endpoint: string, requestedPage = 1) => fetch(
      `${BACKEND_URL}${endpoint}?per_page=100&page=${requestedPage}`,
      {
        headers: { Authorization: authHeader!, Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      }
    );

    let endpoint = '/api/v1/student/exam-attempts';
    let backendRes = await requestAttempts(endpoint);
    // The legacy endpoint is a compatibility fallback only when the versioned route is absent.
    if (backendRes.status === 404) {
      endpoint = '/api/student/exam-attempts';
      backendRes = await requestAttempts(endpoint);
    }

    if (!backendRes.ok) {
      const status = backendRes.status === 401 || backendRes.status === 403 ? backendRes.status : 502;
      return NextResponse.json(
        { success: false, message: status === 401 ? 'Your session has expired. Please sign in again.' : status === 403 ? 'You do not have permission to view these results.' : 'Student exam history is temporarily unavailable.' },
        { status }
      );
    }

    const firstJson = await backendRes.json();
    const extractPage = (json: any) => {
      const payload = json?.data;
      const rows = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(json)
            ? json
            : null;
      const meta = payload?.meta || json?.meta || {};
      return {
        rows,
        lastPage: Math.max(1, Number(meta.last_page || meta.lastPage || 1)),
      };
    };

    const firstPage = extractPage(firstJson);
    if (!firstPage.rows) {
      console.error('Unexpected student exam-attempts response shape.');
      return NextResponse.json(
        { success: false, message: 'The exam history response was invalid. Please try again later.' },
        { status: 502 }
      );
    }

    rawAttempts = firstPage.rows;
    // Load every backend page before calculating totals. Otherwise the KPI cards
    // silently describe only the first 10/100 attempts while claiming to be complete.
    if (firstPage.lastPage > 1) {
      const remainingPages = await Promise.all(
        Array.from({ length: firstPage.lastPage - 1 }, (_, index) =>
          requestAttempts(endpoint, index + 2).then(async (response) => {
            if (!response.ok) throw new Error(`Unable to load attempt-history page ${index + 2}`);
            return extractPage(await response.json());
          })
        )
      );
      for (const pageResult of remainingPages) {
        if (!pageResult.rows) throw new Error('Invalid paginated attempt-history response.');
        rawAttempts.push(...pageResult.rows);
      }
    }
  } catch (err) {
    console.error('Error fetching student attempts from backend:', err);
    return NextResponse.json(
      { success: false, message: 'Student exam history is temporarily unavailable. Please try again.' },
      { status: 502 }
    );
  }

  // 2. Normalize ALL attempts (not just Real Exams)
  const allAttempts: AttemptRow[] = rawAttempts.map((a) => normalizeAttempt(a));

  // 3. Compute unified overview across all attempt types
  const overview = computeAttemptOverview(allAttempts);

  // 4. Apply filters
  let filtered = allAttempts;

  if (search) {
    filtered = filtered.filter(
      (a) =>
        a.exam_title.toLowerCase().includes(search) ||
        a.category.toLowerCase().includes(search)
    );
  }

  if (typeFilter && typeFilter !== 'all') {
    filtered = filtered.filter((a) => a.attempt_type === typeFilter);
  }

  if (categoryFilter) {
    filtered = filtered.filter(
      (a) => a.category && a.category.toLowerCase().includes(categoryFilter)
    );
  }

  if (statusFilter && statusFilter !== 'all') {
    if (statusFilter === 'passed') {
      filtered = filtered.filter((a) => a.result === 'Passed');
    } else if (statusFilter === 'failed') {
      filtered = filtered.filter((a) => a.result === 'Failed');
    } else if (statusFilter === 'expired') {
      filtered = filtered.filter((a) => a.status === 'expired');
    } else if (statusFilter === 'in_progress') {
      filtered = filtered.filter((a) => a.status === 'in_progress' || a.status === 'started');
    } else {
      filtered = filtered.filter((a) => a.status === statusFilter);
    }
  }

  if (departmentFilter) {
    filtered = filtered.filter(
      (a) => a.department && a.department.toLowerCase().includes(departmentFilter)
    );
  }

  if (startDate) {
    filtered = filtered.filter((a) => a.start_time >= startDate);
  }

  if (endDate) {
    // Include the full end date (add 1 day to be inclusive)
    const end = new Date(endDate);
    end.setDate(end.getDate() + 1);
    filtered = filtered.filter((a) => a.start_time < end.toISOString().split('T')[0]);
  }

  // 5. Sort by start_time descending (newest first)
  filtered.sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());

  // 6. Pagination
  const total = filtered.length;
  const totalPages = Math.ceil(total / perPage) || 1;
  const startIdx = (page - 1) * perPage;
  const paginatedData = filtered.slice(startIdx, startIdx + perPage);

  return NextResponse.json({
    success: true,
    data: {
      overview,
      history: paginatedData,
      pagination: {
        current_page: page,
        per_page: perPage,
        total,
        total_pages: totalPages,
      },
    },
  });
}
