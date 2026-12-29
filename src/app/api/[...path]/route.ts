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

/**
 * Request headers worth forwarding — auth, cookies (guest identity),
 * negotiation, and the anonymous ad viewer id (sponsorship ads frequency caps).
 */
const REQUEST_HEADERS = ['authorization', 'cookie', 'content-type', 'accept', 'x-requested-with', 'x-ad-viewer'];
/** Response headers worth passing back — downloads and caching hints. */
const RESPONSE_HEADERS = ['content-type', 'content-disposition', 'cache-control', 'location', 'x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset'];

/**
 * The visitor's IP as the edge reported it: the first x-forwarded-for hop,
 * else x-real-ip, else cf-connecting-ip. Only a syntactically plausible IP is
 * passed on.
 */
function clientIp(h: Headers): string | null {
  const candidates = [
    h.get('x-forwarded-for')?.split(',')[0],
    h.get('x-real-ip'),
    h.get('cf-connecting-ip'),
  ];
  for (const raw of candidates) {
    const ip = raw?.trim();
    if (ip && ip.length <= 45 && /^[0-9a-fA-F:.]+$/.test(ip)) return ip;
  }
  return null;
}

async function proxy(method: string, req: NextRequest, pathParam: string | string[]): Promise<NextResponse> {
  const path = Array.isArray(pathParam) ? pathParam.join('/') : pathParam;
  
  // DEPARTMENT ISOLATION: Check for specific exam paths with numeric exam ID (e.g., exams/123/questions)
  const pathParts = path.split('/');
  const examIndex = pathParts.indexOf('exams');
  if (examIndex !== -1 && examIndex + 1 < pathParts.length) {
    const examId = pathParts[examIndex + 1];
    // ONLY check if examId is a pure numeric ID (skip non-numeric routes like exams/public, exams/counts, etc.)
    if (/^\d+$/.test(examId)) {
      const authHeader = req.headers.get('authorization');
      const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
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
        console.error('Failed to verify department access:', err);
      }
    }
  }

  const incoming = new URL(req.url);
  const target = `${BACKEND_URL}/api/${path}${incoming.search}`;

  const headers: Record<string, string> = {};
  // The app stores its session in an HttpOnly cookie. Browser JavaScript
  // cannot read that cookie, so translate it to the Bearer auth expected by
  // the Laravel API at this trusted same-origin proxy boundary.
  const sessionToken = req.cookies.get('ofijan_token')?.value;
  const incomingAuthorization = req.headers.get('authorization');
  if (incomingAuthorization) {
    headers['authorization'] = incomingAuthorization;
  } else if (sessionToken) {
    headers['authorization'] = `Bearer ${sessionToken}`;
  }
  for (const name of REQUEST_HEADERS) {
    if (name === 'authorization' && headers['authorization']) continue;
    const value = req.headers.get(name);
    if (value) headers[name] = value;
  }
  // Without this every visitor reaches the backend from this server's IP, so
  // per-visitor rate limits (ad events, sign-in throttles) would be shared.
  const visitorIp = clientIp(req.headers);
  if (visitorIp) headers['x-forwarded-for'] = visitorIp;

  // GET/HEAD have no body. Buffer payload for reliable multipart/form-data delivery
  let body: BodyInit | null | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    const reqBuf = await req.arrayBuffer();
    if (reqBuf.byteLength > 0) {
      body = Buffer.from(reqBuf);
      headers['content-length'] = reqBuf.byteLength.toString();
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
      ...(body ? { duplex: 'half' } : {}),
    } as RequestInit);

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

    if (!res.ok) {
      try {
        const errorText = new TextDecoder().decode(buf);
        console.error(`Proxy request non-2xx: ${method} ${target} - ${res.status} ${res.statusText}. Response: ${errorText.substring(0, 500)}`);
      } catch {
        console.error(`Proxy request non-2xx: ${method} ${target} - ${res.status} ${res.statusText}`);
      }
    }

    return new NextResponse(buf, { status: res.status, headers: outHeaders });
  } catch (err) {
    const aborted = (err as Error)?.name === 'AbortError';
    console.error(`Proxy request caught exception: ${method} ${target}. Aborted: ${aborted}`, err);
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
