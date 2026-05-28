"use client";

import { useAuth } from "@shared/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function StudentProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading, isLoggedIn } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isLoading && !isLoggedIn) {
      try {
        const hasToken = typeof window !== "undefined" && localStorage.getItem("token");
        if (!hasToken) {
          router.replace("/login");
        }
      } catch (error) {
        console.error('Auth check error:', error);
        router.replace("/login");
      }
    }
  }, [mounted, isLoading, isLoggedIn, router]);

  const showLoading = !mounted || isLoading || (!isLoggedIn && typeof window !== "undefined" && localStorage.getItem("token"));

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
