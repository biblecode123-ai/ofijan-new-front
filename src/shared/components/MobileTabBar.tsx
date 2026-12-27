"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, FileText, House, UserRound, type LucideIcon } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { isNavLinkActive } from "../lib/navLinks";

/**
 * The four main places, always within reach of a thumb on phones. Styles in
 * globals.css reserve its height so it never covers page content.
 */
export default function MobileTabBar() {
  const pathname = usePathname();
  const { isLoggedIn } = useAuth();
  // Signed-out students sign in first, then land where they were going.
  const account = (path: string) => (isLoggedIn ? path : `/login?redirect=${encodeURIComponent(path)}`);

  const tabs: { label: string; href: string; icon: LucideIcon; active: boolean }[] = [
    { label: "Home", href: "/", icon: House, active: pathname === "/" },
    {
      label: "Exams",
      href: "/exams/exit-exam",
      icon: FileText,
      active: isNavLinkActive(pathname, "/exams"),
    },
    { label: "Progress", href: account("/student/performance"), icon: ChartColumn, active: false },
    { label: "Profile", href: account("/student/profile"), icon: UserRound, active: false },
  ];

  return (
    <nav
      aria-label="Main tabs"
      data-mobile-tab-bar
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul className="grid h-16 grid-cols-4">
        {tabs.map(({ label, href, icon: Icon, active }) => (
          <li key={label}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-full flex-col items-center justify-center gap-0.5 text-sm focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-gold ${
                active ? "font-bold text-primary-dark" : "text-ink-soft"
              }`}
            >
              <Icon aria-hidden="true" className="h-6 w-6" strokeWidth={active ? 2.5 : 2} />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
