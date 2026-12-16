import type { Metadata } from "next";
import { noIndexMetadata } from "@shared/lib/seo";
import TemplatesClient from "./TemplatesClient";

export const metadata: Metadata = noIndexMetadata("Templates");

export default function Page() {
  return <TemplatesClient />;
}
