"use client";

import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { shellProvidesChrome } from "../lib/shellChrome";

/** True when the component must draw its own Navbar/Footer (the /student area). */
export function useOwnChrome(): boolean {
  const pathname = usePathname();
  // StudentLayout owns the chrome for every /student route. Components used
  // inside it must not render a second navbar or footer.
  if (pathname?.startsWith("/student")) return false;
  return !shellProvidesChrome(pathname);
}

/**
 * Navbar plus the 4rem offset it needs — rendered only where SiteShell does
 * not already provide one, so shared pages never show two navbars.
 */
export function ShellAwareNavbar() {
  const ownChrome = useOwnChrome();
  if (!ownChrome) return null;
  return (
    <>
      <Navbar />
      <div className="h-16 shrink-0" aria-hidden="true" />
    </>
  );
}

/** Footer, rendered only where SiteShell does not already provide one. */
export function ShellAwareFooter() {
  return useOwnChrome() ? <Footer /> : null;
}
