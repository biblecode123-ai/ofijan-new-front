import { NextResponse } from 'next/server';

const BASE_URL = 'https://ofijan.barakaagroplc.com/api';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  try {
    // Use the dept-list endpoint first (simpler, no auth needed)
    const endpoint = id ? `/dept-list` : '/dept-list';
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });

    if (res.ok) {
      const data = await res.json();
      // Wrap in data property for consistency
      return NextResponse.json({ data });
    }

    // Fallback to departments/public endpoint
    const publicEndpoint = id ? `/departments/public/${id}` : '/departments/public';
    const publicRes = await fetch(`${BASE_URL}${publicEndpoint}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });

    if (publicRes.ok) {
      const data = await publicRes.json();
      return NextResponse.json(data);
    }

    // Fallback to regular departments endpoint
    const fallbackEndpoint = id ? `/departments/${id}` : '/departments';
    const fallback = await fetch(`${BASE_URL}${fallbackEndpoint}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });

    if (fallback.ok) {
      const data = await fallback.json();
      return NextResponse.json(data);
    }

    return NextResponse.json({ data: [] });
  } catch (error) {
    console.error('Departments API error:', error);
    return NextResponse.json({ data: [] });
  }
}
