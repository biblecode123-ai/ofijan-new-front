import { NextResponse } from 'next/server';

const BASE_URL = 'https://ofijan.barakaagroplc.com/api';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  try {
    const endpoint = id ? `/departments/${id}` : '/departments';
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      // Try alternative: public endpoint
      const altEndpoint = id ? `/departments/${id}` : '/departments/public';
      const alt = await fetch(`${BASE_URL}${altEndpoint}`, {
        headers: { Accept: 'application/json' },
      });
      if (alt.ok) {
        const data = await alt.json();
        return NextResponse.json(data);
      }
      return NextResponse.json({ data: [] });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ data: [] });
  }
}
