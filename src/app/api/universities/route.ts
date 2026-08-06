import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@shared/lib/config';

const BASE_URL = API_BASE_URL;

/**
 * University list proxy.
 * Fetches from /v1/universities server-side and returns the full response.
 * Always returns 200 with { data: [] } on backend failure (never leaks 500s to the client).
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

    if (!response || !response.ok) {
      return NextResponse.json({ data: [] });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ data: [] });
  }
}
