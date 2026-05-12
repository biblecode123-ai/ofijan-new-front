"use client";

import { usePathname } from "next/navigation";

import Footer from "./Footer";
import Navbar from "./Navbar";

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStudentRoute = pathname.startsWith("/student");

  return (
    <>
      {!isStudentRoute && <Navbar />}
      <div className="grow">{children}</div>
      {!isStudentRoute && <Footer />}
    </>
  );
}

