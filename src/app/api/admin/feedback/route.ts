import { NextRequest, NextResponse } from 'next/server';
import { fromBackendTestimonial, sanitizeString } from '@shared/lib/feedbackService';
import { BACKEND_URL } from '@shared/lib/config';

/**
 * Admin moderation of student reviews.
 *
 * Thin proxy to the Laravel admin routes (auth:sanctum + role:admin):
 *   GET  /api/v1/admin/feedbacks            list (pending and approved)
 *   GET  /api/v1/admin/feedback/statistics  counts
 *   PUT  /api/v1/admin/feedbacks/{id}       approve, reject, feature, rename
 *
 * The backend checks the token and the admin role on every call. This route
 * used to accept any Authorization header and moderate an in-memory list
 * that the homepage never read.
 */

export const dynamic = 'force-dynamic';

const TIMEOUT_MS = 15_000;

function bearer(req: NextRequest): string | null {
  const header = req.headers.get('authorization');
  return header && /^Bearer\s+\S+/.test(header) ? header : null;
}

async function backend(path: string, auth: string, init?: RequestInit): Promise<Response> {
  return fetch(`${BACKEND_URL}/api/v1${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: auth,
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

function denied(status: number) {
  return NextResponse.json(
    { success: false, message: status === 401 ? 'Please log in as an admin.' : 'Admin access required.' },
    { status }
  );
}

export async function GET(req: NextRequest) {
  const auth = bearer(req);
  if (!auth) return denied(401);

  try {
    const [listRes, statsRes] = await Promise.all([
      backend('/admin/feedbacks?per_page=50', auth),
      backend('/admin/feedback/statistics', auth),
    ]);
    if (listRes.status === 401 || listRes.status === 403) return denied(listRes.status);
    if (!listRes.ok) throw new Error(`list ${listRes.status}`);

    const list = (await listRes.json()) as { data?: Record<string, unknown>[] };
    const items = (Array.isArray(list.data) ? list.data : []).map(fromBackendTestimonial);

    const stats = statsRes.ok
      ? (((await statsRes.json()) as { data?: Record<string, number> }).data ?? {})
      : {};

    return NextResponse.json({
      success: true,
      data: items,
      stats: {
        total: stats.total ?? items.length,
        pending: stats.pending ?? items.filter((i) => !i.is_approved).length,
        approved: stats.approved ?? items.filter((i) => i.is_approved).length,
        featured: stats.featured ?? items.filter((i) => i.is_featured).length,
        averageRating: Number(stats.average_rating ?? 0).toFixed(1),
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Could not load reviews from the backend.' },
      { status: 502 }
    );
  }
}

const ACTION_BODY: Record<string, Record<string, boolean>> = {
  approve: { is_approved: true },
  reject: { is_approved: false, is_featured: false },
  feature: { is_approved: true, is_featured: true },
  unfeature: { is_featured: false },
};

export async function PATCH(req: NextRequest) {
  const auth = bearer(req);
  if (!auth) return denied(401);

  let body: { id?: unknown; action?: unknown; display_name?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid payload.' }, { status: 400 });
  }

  const id = String(body.id ?? '');
  const action = String(body.action ?? '');
  if (!/^\d+$/.test(id) || !ACTION_BODY[action]) {
    return NextResponse.json(
      { success: false, message: 'A numeric id and a valid action are required.' },
      { status: 400 }
    );
  }

  const payload: Record<string, unknown> = { ...ACTION_BODY[action] };
  if (typeof body.display_name === 'string' && body.display_name.trim()) {
    payload.student_name = sanitizeString(body.display_name, 50);
  }

  try {
    const res = await backend(`/admin/feedbacks/${id}`, auth, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (res.status === 401 || res.status === 403) return denied(res.status);
    if (res.status === 404) {
      return NextResponse.json({ success: false, message: 'Review not found.' }, { status: 404 });
    }
    if (!res.ok) throw new Error(`update ${res.status}`);
    const json = (await res.json()) as { data?: Record<string, unknown> };
    return NextResponse.json({
      success: true,
      message: `Review ${action === 'reject' ? 'unpublished' : `${action}d`}.`,
      data: json.data ? fromBackendTestimonial(json.data) : null,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'The backend could not update this review.' },
      { status: 502 }
    );
  }
}
