"use client";

import { usePathname } from "next/navigation";

import { AuthProvider, useAuth } from "../contexts/AuthContext";
import Footer from "./Footer";
import Navbar from "./Navbar";
import AdBanner from "./AdBanner";
import AdPopup from "./AdPopup";

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isLoggedIn, user } = useAuth();

  const isStudentRoute = pathname.startsWith("/student");

  const userRole = user?.role as "student" | "admin" | "encoder" | undefined;

  return (
    <>
      {!isStudentRoute && (
        <>
          <AdBanner position="top" />
          <Navbar isLoggedIn={isLoggedIn} userRole={userRole} />
        </>
      )}
      <div className="grow">{children}</div>
      {!isStudentRoute && (
        <>
          <AdBanner position="in-content" className="mb-0" />
          <Footer />
        </>
      )}
      <AdPopup />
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
