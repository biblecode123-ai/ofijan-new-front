"use client";

import { usePathname } from "next/navigation";

import { AuthProvider, useAuth } from "../contexts/AuthContext";
import Footer from "./Footer";
import Navbar from "./Navbar";

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoggedIn, user } = useAuth();

  const isStudentRoute = pathname.startsWith("/student");

  // Derive userRole from the auth context
  const userRole = user?.role as "student" | "admin" | "encoder" | undefined;

  return (
    <>
      {!isStudentRoute && (
        <Navbar isLoggedIn={isLoggedIn} userRole={userRole} />
      )}
      <div className="grow">{children}</div>
      {!isStudentRoute && <Footer />}
    </>
  );
}

export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ShellInner>{children}</ShellInner>
    </AuthProvider>
  );
}
