import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@shared/lib/config';

const BASE_URL = API_BASE_URL;

/**
 * Fallback list of Ethiopian universities with institution_type.
 * Used ONLY when the live /v1/universities endpoint fails.
 */
const FALLBACK_UNIVERSITIES = [
  { id: 1, name_en: 'Addis Ababa University', institution_type: 'Public' },
  { id: 2, name_en: 'Jimma University', institution_type: 'Public' },
  { id: 3, name_en: 'Adama Science and Technology University', institution_type: 'Public' },
  { id: 4, name_en: 'Gondar University', institution_type: 'Public' },
  { id: 5, name_en: 'Hawassa University', institution_type: 'Public' },
  { id: 6, name_en: 'Bahir Dar University', institution_type: 'Public' },
  { id: 7, name_en: 'Mekelle University', institution_type: 'Public' },
  { id: 8, name_en: 'Haramaya University', institution_type: 'Public' },
  { id: 9, name_en: 'Wollo University', institution_type: 'Public' },
  { id: 10, name_en: 'Arba Minch University', institution_type: 'Public' },
  { id: 11, name_en: 'Arsi University', institution_type: 'Public' },
  { id: 12, name_en: 'Dilla University', institution_type: 'Public' },
  { id: 13, name_en: 'Debre Markos University', institution_type: 'Public' },
  { id: 14, name_en: 'Woldiya University', institution_type: 'Public' },
  { id: 15, name_en: 'Debre Berhan University', institution_type: 'Public' },
  { id: 16, name_en: 'Dire Dawa University', institution_type: 'Public' },
  { id: 17, name_en: 'Debark University', institution_type: 'Public' },
  { id: 18, name_en: 'Mekdela Amba University', institution_type: 'Public' },
  { id: 19, name_en: 'Ambo University', institution_type: 'Public' },
  { id: 20, name_en: 'Kebridehar University', institution_type: 'Public' },
  { id: 21, name_en: 'Oda Bultum University', institution_type: 'Public' },
  { id: 22, name_en: 'Salale University', institution_type: 'Public' },
  { id: 23, name_en: 'Dembi Dolo University', institution_type: 'Public' },
  { id: 24, name_en: 'Raya University', institution_type: 'Public' },
  { id: 25, name_en: 'Wollega University', institution_type: 'Public' },
  { id: 26, name_en: 'Mettu University', institution_type: 'Public' },
  { id: 27, name_en: 'Axum University', institution_type: 'Public' },
  { id: 28, name_en: 'Adigrat University', institution_type: 'Public' },
  { id: 29, name_en: 'Mizan-Tepi University', institution_type: 'Public' },
  { id: 30, name_en: 'Wolaita Sodo University', institution_type: 'Public' },
  { id: 31, name_en: 'Bonga University', institution_type: 'Public' },
  { id: 32, name_en: 'Werabe University', institution_type: 'Public' },
  { id: 33, name_en: 'Jinka University', institution_type: 'Public' },
  { id: 34, name_en: 'Gambella University', institution_type: 'Public' },
  { id: 35, name_en: 'Enjibara University', institution_type: 'Public' },
  { id: 36, name_en: 'Debre Tabor University', institution_type: 'Public' },
  { id: 37, name_en: 'Samara University', institution_type: 'Public' },
  { id: 38, name_en: 'Bule Hora University', institution_type: 'Public' },
  { id: 39, name_en: 'Asosa University', institution_type: 'Public' },
  { id: 40, name_en: 'Jijiga University', institution_type: 'Public' },
  { id: 41, name_en: 'Welkite University', institution_type: 'Public' },
  { id: 42, name_en: 'Kotebe Metropolitan University', institution_type: 'Public' },
  { id: 43, name_en: 'Wachamo University', institution_type: 'Public' },
  { id: 44, name_en: 'Madda Walabu University', institution_type: 'Public' },
  { id: 45, name_en: 'Addis Ababa Science & Technology University', institution_type: 'Public' },
  { id: 46, name_en: 'St. Mary\'s University', institution_type: 'Private' },
  { id: 47, name_en: 'Unity University', institution_type: 'Private' },
  { id: 48, name_en: 'Bishoftu College', institution_type: 'Private' },
  { id: 49, name_en: 'Asheshi University', institution_type: 'Private' },
  { id: 50, name_en: 'New Generation University', institution_type: 'Private' },
];

/** Normalize the backend response to include institution_type. */
function normalizeUniversities(json: unknown): { id: number | string; name_en: string; institution_type?: string }[] {
  if (Array.isArray(json)) return json as { id: number | string; name_en: string; institution_type?: string }[];
  const data = (json as { data?: unknown })?.data;
  if (Array.isArray(data)) return data as { id: number | string; name_en: string; institution_type?: string }[];
  return [];
}

/**
 * University list proxy.
 * Fetches from /v1/universities server-side. Falls back to the seeded
 * university list when the backend errors or returns empty.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const qs = searchParams.toString();
    const url = `${BASE_URL}/v1/universities${qs ? `?${qs}` : ''}`;

    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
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
