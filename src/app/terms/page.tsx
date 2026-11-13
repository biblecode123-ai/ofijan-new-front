import TermsPage from "@shared/pages/TermsPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | Ofijan",
  description: "Read the terms and conditions for using the Ofijan educational platform.",
};

export default function Terms() {
  return <TermsPage />;
}