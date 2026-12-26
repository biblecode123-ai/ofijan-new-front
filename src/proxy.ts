import { NextRequest, NextResponse } from "next/server";

const INDEXABLE_HOSTS = new Set(["ofijan.com", "www.ofijan.com"]);

/**
 * Keep every preview, test and alternate deployment hostname out of search.
 * The production domain remains indexable. This also covers production
 * deployments viewed through their *.vercel.app alias.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const hostname = request.nextUrl.hostname.toLowerCase();

  if (!INDEXABLE_HOSTS.has(hostname)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|llms.txt|manifest.json).*)"],
};
