import type { Metadata } from "next";
import { noIndexMetadata } from "@shared/lib/seo";
import TutorialPackagePage from "@/shared/pages/TutorialPackagePage";

export const metadata: Metadata = noIndexMetadata("Tutorial Package", "Your department-focused Ofijan Tutorial Package.");

export default function Page() {
  return <TutorialPackagePage />;
}
