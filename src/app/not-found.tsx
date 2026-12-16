import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page doesn't exist on Ofijan. Find Exit Exam and NGAT practice from here.",
  robots: { index: false, follow: true },
};

const LINKS = [
  { href: "/exams/exit-exam", label: "Exit exam practice by department" },
  { href: "/exams/gat", label: "NGAT (GAT) practice questions" },
  { href: "/blueprint", label: "Exit exam blueprints" },
  { href: "/contact", label: "Contact support" },
];

/**
 * A real 404. This used to redirect to the home page, which hid broken links
 * from students and showed Google "soft 404" pages with the home title.
 */
export default function NotFound() {
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full text-center">
        <p className="text-sm font-semibold text-[#594fb6]">404</p>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">We couldn&apos;t find that page</h1>
        <p className="mt-3 text-gray-600">
          The link may be old or mistyped. These pages are a good place to start:
        </p>
        <ul className="mt-6 grid gap-2 text-left">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block rounded-xl border border-gray-200 bg-white px-4 py-3 font-medium text-gray-800 hover:border-[#594fb6] hover:text-[#594fb6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#594fb6]"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/"
          className="mt-8 inline-block rounded-xl bg-[#594fb6] px-6 py-2.5 font-bold text-white hover:bg-[#4a409d]"
        >
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
