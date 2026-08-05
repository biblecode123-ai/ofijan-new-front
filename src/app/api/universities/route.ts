import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@shared/lib/config';

const BASE_URL = API_BASE_URL;

/**
 * Lightweight university list proxy.
 *
 * The backend v1 /universities endpoint returns ~82KB of nested data per
 * request (campuses, reviews, weather, travel routes…) that the frontend only
 * uses as dropdown labels. There is no lighter backend variant
 * (/universities/list-all and /universities/options both 500, per_page is
 * ignored), so this proxy fetches the full payload once server-side and strips
 * every university down to { id, name } — the browser receives only a few KB.
 */
export async function GET() {
  try {
    let response: Response | null = null;
    try {
      // Revalidate hourly: the 82KB backend payload is re-fetched at most once
      // per hour server-side, so repeated page loads reuse the stripped list.
      // (Names change rarely — an hour-old dropdown is fine.)
      response = await fetch(`${BASE_URL}/v1/universities`, {
        headers: {
          'Content-Type': 'application/json',
        },
        next: { revalidate: 3600 },
      });
    } catch {
      /* network error */
    }

    if (!response || !response.ok) {
      return NextResponse.json(
        { data: [] },
        { status: response?.status || 502 },
      );
    }

    const data = await response.json();
    const raw = Array.isArray(data) ? data : (data.data || []);

    const universities = (Array.isArray(raw) ? raw : [])
      .map((u: any) => ({
        id: u.id ?? u.name_en ?? u.name,
        name: u.name_en || u.name_am || u.name || '',
      }))
      .filter((u) => u.name);

    return NextResponse.json({ data: universities });
  } catch (error) {
    console.error('Error fetching universities:', error);
    return NextResponse.json({ data: [] }, { status: 500 });
  }
}
