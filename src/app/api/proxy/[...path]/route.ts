import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@shared/lib/config';

const BASE_URL = API_BASE_URL;

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const params = await context.params;
  const path = params.path.join('/');
  const searchParams = new URL(request.url).searchParams.toString();
  const url = `${BASE_URL}/${path}${searchParams ? `?${searchParams}` : ''}`;

  const headers = new Headers();
  const authHeader = request.headers.get('authorization');
  if (authHeader) headers.set('Authorization', authHeader);
  headers.set('Accept', 'application/json');

  try {
    const res = await fetch(url, { headers });
    const data = await res.text();
    return new NextResponse(data, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/json' }
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const params = await context.params;
  const path = params.path.join('/');
  const url = `${BASE_URL}/${path}`;
  
  const headers = new Headers();
  headers.set('Content-Type', 'application/json');
  headers.set('Accept', 'application/json');
  
  const authHeader = request.headers.get('authorization');
  if (authHeader) headers.set('Authorization', authHeader);

  try {
    const body = await request.text();
    const res = await fetch(url, { method: 'POST', body, headers });
    const data = await res.text();
    return new NextResponse(data, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/json' }
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const params = await context.params;
  const path = params.path.join('/');
  const url = `${BASE_URL}/${path}`;
  
  const headers = new Headers();
  headers.set('Content-Type', 'application/json');
  headers.set('Accept', 'application/json');
  
  const authHeader = request.headers.get('authorization');
  if (authHeader) headers.set('Authorization', authHeader);

  try {
    const body = await request.text();
    const res = await fetch(url, { method: 'PUT', body, headers });
    const data = await res.text();
    return new NextResponse(data, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/json' }
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
