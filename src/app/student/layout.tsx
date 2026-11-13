"use client";

import { useAuth } from "@shared/contexts/AuthContext";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Public branches under /student — reachable while logged out.
 * The navbar advertises these to guests (publicNavItems), and their data
 * layers serve public proxies with fallbacks, so they must NOT be gated.
 * Everything else under /student stays auth-protected.
 */
const PUBLIC_SEGMENTS = ["/student/universities"];

function isPublicPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return PUBLIC_SEGMENTS.some(
    (seg) => pathname === seg || pathname.startsWith(`${seg}/`)
  );
}

export default function StudentProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading, isLoggedIn } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  // Preserve query params (e.g. ?with=123 on /student/messages) so the user
  // lands back on the exact thread after logging in.
  const homeHref = "/";
  const publicPath = isPublicPath(pathname);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!publicPath && mounted && !isLoading && !isLoggedIn) {
      router.replace(homeHref);
    }
  }, [publicPath, mounted, isLoading, isLoggedIn, router]);

  const showLoading = !publicPath && (!mounted || isLoading);

  if (showLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!publicPath && !isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
