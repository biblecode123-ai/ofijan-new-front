import { NextResponse, type NextRequest } from 'next/server';

// Only these subdomains should trigger tenant-specific routing.
// All other hostnames (e.g. vercel.app preview URLs) fall through to the main site.
const KNOWN_SUBDOMAINS = ['grade6', 'grade8', 'grade12', 'coc', 'exit', 'model', 'quiz', 'mock'];

export function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const host = request.headers.get('host') || '';

  // 1. Skip if it's an internal Next.js request or an API request
  if (
    url.pathname.startsWith('/_next') ||
    url.pathname.startsWith('/api') ||
    url.pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 2. Extract potential subdomain from host
  const parts = host.split('.');
  let subdomain = '';

  if (parts.length > 2) {
    // e.g. grade6.ofijan.com → subdomain = 'grade6'
    subdomain = parts[0];
  } else if (host.includes('localhost') && parts.length > 1 && parts[0] !== 'localhost') {
    // e.g. grade6.localhost:3000 → subdomain = 'grade6'
    subdomain = parts[0];
  }

  // 3. Only rewrite for known Ofijan subdomains.
  //    Unknown prefixes (e.g. 'ofijan-front' from ofijan-front.vercel.app,
  //    or 'www') must fall through to the main site to avoid 404s.
  if (!subdomain || subdomain === 'www' || !KNOWN_SUBDOMAINS.includes(subdomain)) {
    return NextResponse.next();
  }

  // 4. Rewrite /some-path → /apps/[subdomain]/some-path
  const newPath = `/apps/${subdomain}${url.pathname}`;
  const response = NextResponse.rewrite(new URL(newPath, request.url));

  // 5. Forward subdomain as a header for the backend to consume
  response.headers.set('X-Source', subdomain);

  return response;
}

// See "Matching Paths" below to learn more
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
