import { NextResponse } from 'next/server';

const BASE_URL = 'https://ofijan.barakaagroplc.com/api';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  try {
    if (id) {
      // Try specific department endpoint first
      const specificRes = await fetch(`${BASE_URL}/departments/${id}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      });

      if (specificRes.ok) {
        const data = await specificRes.json();
        return NextResponse.json(data);
      }

      // Fallback: fetch all and filter by ID
      const listRes = await fetch(`${BASE_URL}/dept-list`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      });

      if (listRes.ok) {
        const allDepts = await listRes.json();
        const dept = Array.isArray(allDepts) ? allDepts.find((d: any) => String(d.id) === id) : null;
        if (dept) {
          return NextResponse.json({ data: dept });
        }
      }

      return NextResponse.json({ data: null });
    }

    // No ID — return list of all departments
    const listRes = await fetch(`${BASE_URL}/dept-list`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });

    if (listRes.ok) {
      const data = await listRes.json();
      return NextResponse.json({ data });
    }

    const fallbackRes = await fetch(`${BASE_URL}/departments`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });

    if (fallbackRes.ok) {
      const data = await fallbackRes.json();
      return NextResponse.json(data);
    }

    return NextResponse.json({ data: [] });
  } catch (error) {
    console.error('Departments API error:', error);
    return NextResponse.json({ data: [] });
  }
}
