import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@shared/lib/config';

const BASE_URL = API_BASE_URL;

/**
 * Fallback list of Ethiopian universities, mirroring the ofijan-backend
 * UniversitySeeder (ids 1..45 in seed order). Used ONLY when the live
 * /v1/universities endpoint fails (e.g. production DB error) or returns an
 * empty list, so the profile page's university dropdown never renders empty.
 *
 * The ids match the backend seeder's auto-increment inserts, so a chosen
 * university_id still passes the PUT /profile `exists:universities,id` rule
 * once the backend endpoint is healthy.
 */
const FALLBACK_UNIVERSITIES = [
  { id: 1, name_en: 'Addis Ababa University' },
  { id: 2, name_en: 'Jimma University' },
  { id: 3, name_en: 'Adama Science and Technology University' },
  { id: 4, name_en: 'Gondar University' },
  { id: 5, name_en: 'Hawassa University' },
  { id: 6, name_en: 'Bahir Dar University' },
  { id: 7, name_en: 'Mekelle University' },
  { id: 8, name_en: 'Haramaya University' },
  { id: 9, name_en: 'Wollo University' },
  { id: 10, name_en: 'Arba Minch University' },
  { id: 11, name_en: 'Arsi University' },
  { id: 12, name_en: 'Dilla University' },
  { id: 13, name_en: 'Debre Markos University' },
  { id: 14, name_en: 'Woldiya University' },
  { id: 15, name_en: 'Debre Berhan University' },
  { id: 16, name_en: 'Dire Dawa University' },
  { id: 17, name_en: 'Debark University' },
  { id: 18, name_en: 'Mekdela Amba University' },
  { id: 19, name_en: 'Ambo University' },
  { id: 20, name_en: 'Kebridehar University' },
  { id: 21, name_en: 'Oda Bultum University' },
  { id: 22, name_en: 'Salale University' },
  { id: 23, name_en: 'Dembi Dolo University' },
  { id: 24, name_en: 'Raya University' },
  { id: 25, name_en: 'Wollega University' },
  { id: 26, name_en: 'Mettu University' },
  { id: 27, name_en: 'Axum University' },
  { id: 28, name_en: 'Adigrat University' },
  { id: 29, name_en: 'Mizan-Tepi University' },
  { id: 30, name_en: 'Wolaita Sodo University' },
  { id: 31, name_en: 'Bonga University' },
  { id: 32, name_en: 'Werabe University' },
  { id: 33, name_en: 'Jinka University' },
  { id: 34, name_en: 'Gambella University' },
  { id: 35, name_en: 'Enjibara University' },
  { id: 36, name_en: 'Debre Tabor University' },
  { id: 37, name_en: 'Samara University' },
  { id: 38, name_en: 'Bule Hora University' },
  { id: 39, name_en: 'Asosa University' },
  { id: 40, name_en: 'Jijiga University' },
  { id: 41, name_en: 'Welkite University' },
  { id: 42, name_en: 'Kotebe Metropolitan University' },
  { id: 43, name_en: 'Wachamo University' },
  { id: 44, name_en: 'Madda Walabu University' },
  { id: 45, name_en: 'Addis Ababa Science & Technology University' },
];

/** Normalize the backend response to a plain { id, name } list. */
function normalizeUniversities(json: unknown): { id: number | string; name_en: string }[] {
  if (Array.isArray(json)) return json as { id: number | string; name_en: string }[];
  const data = (json as { data?: unknown })?.data;
  if (Array.isArray(data)) return data as { id: number | string; name_en: string }[];
  return [];
}

/**
 * University list proxy.
 * Fetches from /v1/universities server-side. Falls back to the seeded
 * university list when the backend errors or returns empty, so the profile
 * dropdown always has real options (never leaks 500s to the client).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const qs = searchParams.toString();
    const url = `${BASE_URL}/v1/universities${qs ? `?${qs}` : ''}`;

    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 3600 },
    }).catch(() => null);

    if (response && response.ok) {
      const json = await response.json();
      const list = normalizeUniversities(json);
      if (list.length > 0) {
        return NextResponse.json({ data: list });
      }
    }
  } catch {
    /* fall through to fallback list */
  }

  return NextResponse.json({ data: FALLBACK_UNIVERSITIES, fallback: true });
}
