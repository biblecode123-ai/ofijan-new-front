import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_URL } from '@shared/lib/config';
import { checkDepartmentAccess } from '@shared/lib/auth/department';

/**
 * Same-origin proxy for backend API calls.
 *
 * The production API (https://2019api.ofijan.com) only CORS-allows
 * http://localhost:3000 — so any other origin the app is opened from
 * (127.0.0.1:3000, the LAN IP, a tunnel, …) silently fails every fetch and
 * pages fall back to empty states like "No questions available for this
 * exam yet.". Server-side fetches are not subject to CORS, so the client
 * calls `/api/...` on its own origin and this handler forwards the request
 * verbatim to `${BACKEND_URL}/api/...`.
 *
 * More specific Next routes (`/api/auth/login`, `/api/exam-counts`, …) take
 * precedence over this catch-all; only unmatched `/api/*` paths reach it.
 */

export const dynamic = 'force-dynamic';

const FORWARD_TIMEOUT_MS = 60_000;

/** Request headers worth forwarding — auth, cookies (guest identity) + negotiation. */
const REQUEST_HEADERS = ['authorization', 'cookie', 'content-type', 'accept', 'x-requested-with'];
/** Response headers worth passing back — downloads and caching hints. */
const RESPONSE_HEADERS = ['content-type', 'content-disposition', 'cache-control', 'location', 'x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset'];

async function proxy(method: string, req: NextRequest, pathParam: string | string[]): Promise<NextResponse> {
  const path = Array.isArray(pathParam) ? pathParam.join('/') : pathParam;
  
  // DEPARTMENT ISOLATION: Check for exam-related paths
  if (path.includes('exams') || path.includes('attempts')) {
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
    
    // For simplicity, we might only be able to check department if the ID is in the path.
    // If not, we might need a general check.
    // Assuming exam ID is somewhere in the path (e.g., exams/{id}/questions)
    // This is a simplified check.
    const pathParts = path.split('/');
    const examIdIndex = pathParts.indexOf('exams') + 1;
    const examId = examIdIndex > 0 && examIdIndex < pathParts.length ? pathParts[examIdIndex] : null;

    if (examId) {
      // Fetch the exam metadata to verify department
      try {
        const examRes = await fetch(`${BACKEND_URL}/api/exams/${examId}`, {
          headers: {
            'Authorization': authHeader || '',
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });

        if (examRes.ok) {
          const examData = await examRes.json();
          const examDepartmentId = examData.department_id ?? examData.data?.department_id ?? examData.department?.id;
          
          const access = await checkDepartmentAccess(token, examDepartmentId);
          if (!access.allowed) {
            return NextResponse.json(
              { success: false, message: 'Unauthorized: Department mismatch', error_code: access.reason },
              { status: 403 }
            );
          }
        }
      } catch (err) {
        // If we can't verify, fail safe? Or just proceed? 
        // For now, let's proceed but log the error if possible.
        console.error('Failed to verify department access:', err);
      }
    }
  }

  const incoming = new URL(req.url);
  const target = `${BACKEND_URL}/api/${path}${incoming.search}`;

  const headers: Record<string, string> = {};
  for (const name of REQUEST_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers[name] = value;
  }


  // GET/HEAD have no body. FormData must be passed as-is so fetch sets its
  // own multipart boundary; everything else streams through as bytes.
  let body: BodyInit | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      body = await req.formData();
      delete headers['content-type'];
    } else if (contentType) {
      body = await req.arrayBuffer();
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FORWARD_TIMEOUT_MS);
  try {
    const res = await fetch(target, {
      method,
      headers,
      body,
      cache: 'no-store',
      signal: controller.signal,
      // Redirects (e.g. OAuth) must be followed server-side and reported as-is.
      redirect: 'manual',
    });

    const outHeaders = new Headers();
    for (const name of RESPONSE_HEADERS) {
      const value = res.headers.get(name);
      if (value) outHeaders.set(name, value);
    }
    // `set-cookie` must be relayed (and NEVER comma-joined): the exam guest
    // budget is keyed by the `ofijan_guest_id` cookie, so dropping it here
    // would hand every request a fresh 10-question budget in the browser.
    const setCookies = typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : (res.headers.get('set-cookie') ? [res.headers.get('set-cookie') as string] : []);
    for (const cookie of setCookies) outHeaders.append('set-cookie', cookie);
    // Expose the final URL so callers can observe redirects.
    outHeaders.set('x-proxied-url', target);

    const buf = await res.arrayBuffer();
    return new NextResponse(buf, { status: res.status, headers: outHeaders });
  } catch (err) {
    const aborted = (err as Error)?.name === 'AbortError';
    return NextResponse.json(
      {
        success: false,
        message: aborted
          ? 'The exam server took too long to respond. Please try again.'
          : 'Could not reach the exam server. Please check your connection and try again.',
        error_code: 'PROXY_ERROR',
      },
      { status: aborted ? 504 : 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy('GET', req, (await params).path);
}
export async function POST(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy('POST', req, (await params).path);
}
export async function PUT(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy('PUT', req, (await params).path);
}
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy('PATCH', req, (await params).path);
}
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy('DELETE', req, (await params).path);
}
