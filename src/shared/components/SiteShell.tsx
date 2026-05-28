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
        <Navbar isLoggedIn={isLoggedIn} userRole={userRole} />
      )}
      <div className={!isStudentRoute ? "pt-16" : ""}>
        <AdBanner position="top" />
        <div className="grow">{children}</div>
        <AdBanner position="in-content" className="mb-0" />
        {!isStudentRoute && <Footer />}
      </div>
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
