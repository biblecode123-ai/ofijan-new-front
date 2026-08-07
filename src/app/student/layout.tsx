"use client";

import { useAuth } from "@shared/contexts/AuthContext";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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
  const loginHref = pathname ? `/login?redirect=${encodeURIComponent(pathname + (typeof window !== 'undefined' ? window.location.search : ''))}` : "/login";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isLoading && !isLoggedIn) {
      try {
        const hasToken = typeof window !== "undefined" && localStorage.getItem("token");
        if (!hasToken) {
          router.replace(loginHref);
        }
      } catch (error) {
        // Auth check failed - redirect to login
        router.replace(loginHref);
      }
    }
  }, [mounted, isLoading, isLoggedIn, router, loginHref]);

  const showLoading = !mounted || isLoading;

  if (showLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
