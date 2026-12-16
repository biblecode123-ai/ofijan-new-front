import { buildPageMetadata } from "@shared/lib/seo";
import PrivacyPage from "@shared/pages/PrivacyPage";
import { Metadata } from "next";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: "How Ofijan collects, uses and protects your personal data when you use the platform.",
  path: "/privacy",
});

export default function Privacy() {
  return <PrivacyPage />;
}