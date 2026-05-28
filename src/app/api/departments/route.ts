import { NextResponse } from 'next/server';

const BASE_URL = 'https://ofijan.barakaagroplc.com/api';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  try {
    // Use the public endpoint first (returns array format)
    const endpoint = id ? `/departments/public/${id}` : '/departments/public';
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      headers: { Accept: 'application/json' },
    });

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }

    // Fallback to regular departments endpoint
    const fallbackEndpoint = id ? `/departments/${id}` : '/departments';
    const fallback = await fetch(`${BASE_URL}${fallbackEndpoint}`, {
      headers: { Accept: 'application/json' },
    });

    if (fallback.ok) {
      const data = await fallback.json();
      return NextResponse.json(data);
    }

    return NextResponse.json({ data: [] });
  } catch {
    return NextResponse.json({ data: [] });
  }
}
