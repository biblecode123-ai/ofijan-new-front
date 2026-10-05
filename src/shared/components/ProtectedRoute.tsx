"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Optional – restrict to specific roles (e.g. "student", "admin") */
  allowedRoles?: string[];
  /** Where to redirect when not authenticated (default: "/login") */
  redirectTo?: string;
}

/**
 * Client-side route guard.
 *
 * Wraps any page that requires authentication.
 * While the auth state is loading it shows a spinner;
 * once resolved it either renders children or redirects.
 */
export default function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo = "/login",
}: ProtectedRouteProps) {
  const { user, isLoading, isLoggedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return; // still bootstrapping

    if (!isLoggedIn) {
      router.replace(redirectTo);
      return;
    }

    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
      // Authenticated but wrong role → send home
      router.replace("/");
    }
  }, [isLoading, isLoggedIn, user, allowedRoles, redirectTo, router]);

  // ── Loading state ──────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-3 border-white/20 border-t-[#594fb6] rounded-full animate-spin" />
          <p className="text-gray-400 text-sm font-medium animate-pulse">
            Loading…
          </p>
        </div>
      </div>
    );
  }

  // ── Not authenticated ──────────────────────────────────────────────────
  if (!isLoggedIn) {
    return null; // will redirect in the useEffect
  }

  // ── Wrong role ─────────────────────────────────────────────────────────
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return null;
  }

  // ── Authorised ─────────────────────────────────────────────────────────
  return <>{children}</>;
}
