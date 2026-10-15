import PrivacyPage from "@shared/pages/PrivacyPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Ofijan",
  description: "Learn how Ofijan protects your personal data and privacy while using our platform.",
};

export default function Privacy() {
  return <PrivacyPage />;
}