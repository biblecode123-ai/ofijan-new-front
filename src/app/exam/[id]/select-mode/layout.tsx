import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";

/**
 * The mode picker is a step inside an exam, not a page of its own: keep it
 * out of search results and point search engines at the exam page. Google
 * was indexing ~200 of these as copies of /exam/{id}.
 */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return buildPageMetadata({
    title: "Choose how to take this exam",
    description: "Pick study mode or a timed test for this Ofijan practice exam.",
    path: `/exam/${encodeURIComponent(id)}`,
    noIndex: true,
  });
}

export default function SelectModeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
