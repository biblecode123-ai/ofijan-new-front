import { NextRequest, NextResponse } from 'next/server';
import { API_BASE_URL_WITH_VERSION } from '@shared/lib/config';

/**
 * Same-origin proxy for the backend's Google authorize-URL endpoint.
 *
 * The frontend used to call `{backend}/auth/google` directly from the
 * browser, which only works from origins the backend's CORS whitelist
 * happens to include (ofijan.com / localhost:3000). From any other local
 * origin the fetch dies with net::ERR_FAILED and Google sign-in silently
 * does nothing. Server-side there is no CORS, so this route works from
 * every origin and mirrors how `/api/auth/login` already proxies.
 *
 * Callers fetch it with `Accept: application/json` and expect the backend
 * payload shape (`{ data: { url } }`). A plain navigation (HTML Accept)
 * keeps the old redirect behaviour.
 */
export async function GET(request: NextRequest) {
  const accept = request.headers.get('accept') || '';

  let backendStatus = 502;
  let backendBody: unknown = null;
  try {
    const res = await fetch(`${API_BASE_URL_WITH_VERSION}/auth/google`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    backendStatus = res.status;
    backendBody = await res.json().catch(() => null);
  } catch {
    backendStatus = 502;
    backendBody = null;
  }

  const url = (backendBody as { data?: { url?: string } } | null)?.data?.url;
  const message =
    (backendBody as { message?: string } | null)?.message ||
    'Failed to initialize Google login.';

  if (!url) {
    if (accept.includes('application/json')) {
      return NextResponse.json(
        { success: false, message },
        { status: backendStatus >= 400 ? backendStatus : 502 }
      );
    }
    return NextResponse.json({ success: false, message }, { status: 502 });
  }

  if (accept.includes('application/json')) {
    return NextResponse.json({ success: true, data: { url } });
  }

  return NextResponse.redirect(url);
}
