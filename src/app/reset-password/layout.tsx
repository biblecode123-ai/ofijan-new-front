import type { Metadata } from "next";

// Per-user or one-time pages: keep them out of search results.
export const metadata: Metadata = {
  robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
};

export default function NoIndexLayout({ children }: { children: React.ReactNode }) {
  return children;
}
