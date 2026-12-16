import { buildPageMetadata } from "@shared/lib/seo";
import TermsPage from "@shared/pages/TermsPage";
import { Metadata } from "next";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms of Service",
  description: "The terms and conditions for using the Ofijan exam preparation platform.",
  path: "/terms",
});

export default function Terms() {
  return <TermsPage />;
}