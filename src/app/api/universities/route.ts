import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@shared/lib/config';
import { FALLBACK_UNIVERSITIES } from '@shared/lib/universitiesFallback';

const BASE_URL = API_BASE_URL;

/** Normalize the backend response to include institution_type. */
function normalizeUniversities(json: unknown): { id: number | string; name_en: string; institution_type?: string }[] {
  if (Array.isArray(json)) return json as { id: number | string; name_en: string; institution_type?: string }[];
  
  // Robustly extract the data array
  const obj = json as any;
  if (Array.isArray(obj?.data)) return obj.data as { id: number | string; name_en: string; institution_type?: string }[];
  if (Array.isArray(obj?.data?.data)) return obj.data.data as { id: number | string; name_en: string; institution_type?: string }[];
  if (Array.isArray(obj?.universities)) return obj.universities as { id: number | string; name_en: string; institution_type?: string }[];
  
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
