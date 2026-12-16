import type { Metadata } from "next";
import { noIndexMetadata } from "@shared/lib/seo";
import SearchClient from "./SearchClient";

export const metadata: Metadata = noIndexMetadata("Search Exams");

export default function Page() {
  return <SearchClient />;
}
