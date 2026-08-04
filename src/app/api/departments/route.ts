import { NextRequest, NextResponse } from 'next/server';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://ofijan.barakaagroplc.com/api';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      // Fetch specific department - try public endpoint first
      let response: Response | null = null;
      try {
        response = await fetch(`${BASE_URL}/departments/${id}`, {
          headers: {
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });
      } catch { /* network error */ }

      // If public endpoint fails, try with dept-list endpoint
      if (!response || !response.ok) {
        try {
          const listResponse = await fetch(`${BASE_URL}/dept-list`, {
            headers: {
              'Content-Type': 'application/json',
            },
            cache: 'no-store',
          });

          if (listResponse.ok) {
            const listData = await listResponse.json();
            const departments = listData.data || listData;
            const department = Array.isArray(departments)
              ? departments.find((d: any) => String(d.id) === String(id))
              : null;

            if (department) {
              return NextResponse.json({ data: department });
            }
          }
        } catch { /* fall through */ }

        return NextResponse.json({ data: null }, { status: 404 });
      }

      const data = await response.json();
      return NextResponse.json({ data: data.data || data });
    } else {
      // Fetch all departments
      let response: Response | null = null;
      try {
        response = await fetch(`${BASE_URL}/dept-list`, {
          headers: {
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });
      } catch { /* network error */ }

      if (!response || !response.ok) {
        return NextResponse.json({ data: [] }, { status: response?.status || 502 });
      }

      const data = await response.json();
      return NextResponse.json({ data: data.data || data });
    }
  } catch (error) {
    console.error('Error fetching departments:', error);
    return NextResponse.json({ data: [] }, { status: 500 });
  }
}
