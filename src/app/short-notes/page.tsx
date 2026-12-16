import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import ShortNotesClient from "./ShortNotesClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Short Notes for Exit Exam Revision",
  description: "Revision short notes for Ethiopian exit exam courses, organised by course, chapter and topic.",
  path: "/short-notes",
});

export default function Page() {
  return <ShortNotesClient />;
}
